import os
from datetime import datetime, timedelta, timezone
from typing import Literal

import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from db import engine

load_dotenv()
JWT_SECRET = os.environ["JWT_SECRET"]
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")
# Off for now: new accounts are verified immediately. Set to "true" once real email sending exists.
REQUIRE_EMAIL_VERIFICATION = os.getenv("REQUIRE_EMAIL_VERIFICATION", "false").lower() == "true"
TOKEN_HOURS = 12

router = APIRouter(prefix="/api/auth", tags=["auth"])
bearer = HTTPBearer()


# ---------- request models ----------
class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    phone: str = Field(pattern=r"^[6-9]\d{9}$")
    password: str = Field(min_length=8, max_length=72)
    confirm_password: str
    role: Literal["customer", "owner"]


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(max_length=72)


class EmailRequest(BaseModel):
    email: EmailStr


class TokenRequest(BaseModel):
    token: str


class ResetRequest(BaseModel):
    token: str
    password: str = Field(min_length=8, max_length=72)


# ---------- helpers ----------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def create_token(user_id: int, role: str) -> str:
    expires = datetime.now(timezone.utc) + timedelta(hours=TOKEN_HOURS)
    payload = {"sub": str(user_id), "role": role, "exp": expires}
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


def create_link_token(user_id: int, purpose: str, minutes: int, **extra) -> str:
    expires = datetime.now(timezone.utc) + timedelta(minutes=minutes)
    payload = {"sub": str(user_id), "purpose": purpose, "exp": expires, **extra}
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


def read_link_token(token: str, purpose: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except Exception:
        raise HTTPException(status_code=400, detail="This link is invalid or has expired")
    if payload.get("purpose") != purpose:
        raise HTTPException(status_code=400, detail="This link is invalid or has expired")
    return payload


def send_email(to: str, subject: str, body: str):
    # Development only: print instead of sending. Replace with a real email service later.
    print(f"\n--- EMAIL to {to} ---\nSubject: {subject}\n{body}\n---------------------\n")


def send_verification(user_id: int, email: str):
    token = create_link_token(user_id, "verify", minutes=24 * 60)
    send_email(email, "Verify your Nearbee account", f"{FRONTEND_URL}/verify?token={token}")


def current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=["HS256"])
        if "purpose" in payload:
            raise ValueError("not an access token")
        user_id = int(payload["sub"])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    with engine.connect() as conn:
        row = conn.execute(
            text(
                "SELECT id, full_name, email, phone, role, is_suspended "
                "FROM users WHERE id = :id"
            ),
            {"id": user_id},
        ).mappings().first()

    if row is None or row["is_suspended"]:
        raise HTTPException(status_code=401, detail="Account unavailable")
    return dict(row)


def require_role(*roles: str):
    def check(user=Depends(current_user)):
        if user["role"] not in roles:
            raise HTTPException(status_code=403, detail="You do not have access to this")
        return user

    return check


# ---------- routes ----------
@router.post("/register", status_code=201)
def register(data: RegisterRequest):
    if data.password != data.confirm_password:
        raise HTTPException(status_code=422, detail="Passwords do not match")

    try:
        with engine.begin() as conn:
            user_id = conn.execute(
                text(
                    "INSERT INTO users (full_name, email, phone, password_hash, role, is_verified) "
                    "VALUES (:name, :email, :phone, :hash, :role, :verified) RETURNING id"
                ),
                {
                    "name": data.full_name,
                    "email": data.email.lower(),
                    "phone": data.phone,
                    "hash": hash_password(data.password),
                    "role": data.role,
                    "verified": not REQUIRE_EMAIL_VERIFICATION,
                },
            ).scalar_one()
    except IntegrityError:
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    if REQUIRE_EMAIL_VERIFICATION:
        send_verification(user_id, data.email.lower())
        return {"message": "Account created. Check your email to verify it"}
    return {"message": "Account created. You can log in now"}


@router.post("/verify")
def verify(data: TokenRequest):
    payload = read_link_token(data.token, "verify")
    with engine.begin() as conn:
        result = conn.execute(
            text("UPDATE users SET is_verified = TRUE WHERE id = :id"),
            {"id": int(payload["sub"])},
        )
    if result.rowcount == 0:
        raise HTTPException(status_code=400, detail="This link is invalid or has expired")
    return {"message": "Email verified. You can log in now"}


@router.post("/login")
def login(data: LoginRequest):
    with engine.connect() as conn:
        user = conn.execute(
            text(
                "SELECT id, full_name, email, role, password_hash, is_verified, is_suspended "
                "FROM users WHERE email = :email"
            ),
            {"email": data.email.lower()},
        ).mappings().first()

    if user is None or not bcrypt.checkpw(data.password.encode(), user["password_hash"].encode()):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    if user["is_suspended"]:
        raise HTTPException(status_code=403, detail="This account is suspended")
    if REQUIRE_EMAIL_VERIFICATION and not user["is_verified"]:
        send_verification(user["id"], user["email"])
        raise HTTPException(status_code=403, detail="Verify your email first. We sent a new link")

    return {
        "token": create_token(user["id"], user["role"]),
        "user": {"name": user["full_name"], "role": user["role"]},
    }


@router.post("/forgot")
def forgot_password(data: EmailRequest):
    with engine.connect() as conn:
        user = conn.execute(
            text("SELECT id, password_hash FROM users WHERE email = :email"),
            {"email": data.email.lower()},
        ).mappings().first()

    if user:
        # The hash fragment makes the link single-use: it stops matching once the password changes
        token = create_link_token(user["id"], "reset", minutes=30, frag=user["password_hash"][-12:])
        send_email(data.email.lower(), "Reset your Nearbee password", f"{FRONTEND_URL}/reset?token={token}")

    return {"message": "If that email is registered, a reset link is on its way"}


@router.post("/reset")
def reset_password(data: ResetRequest):
    payload = read_link_token(data.token, "reset")
    with engine.begin() as conn:
        result = conn.execute(
            text(
                "UPDATE users SET password_hash = :hash "
                "WHERE id = :id AND right(password_hash, 12) = :frag"
            ),
            {
                "hash": hash_password(data.password),
                "id": int(payload["sub"]),
                "frag": payload.get("frag", ""),
            },
        )
    if result.rowcount == 0:
        raise HTTPException(status_code=400, detail="This link was already used")
    return {"message": "Password changed. You can log in now"}


@router.get("/me")
def me(user=Depends(current_user)):
    return user