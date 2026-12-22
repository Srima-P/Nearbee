import json
import os
import uuid
from datetime import time

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from auth import current_user, require_role
from db import engine, query

router = APIRouter(prefix="/api/owner", tags=["owner"], dependencies=[Depends(require_role("owner"))])

MAX_BYTES = 3 * 1024 * 1024
SIGNATURES = {".jpg": b"\xff\xd8\xff", ".png": b"\x89PNG", ".webp": b"RIFF", ".pdf": b"%PDF"}
IMAGE_TYPES, DOC_TYPES = {".jpg", ".png", ".webp"}, {".jpg", ".png", ".pdf"}
FIELDS = ["name", "category_id", "city_id", "locality_id", "description", "phone", "email",
          "website", "address", "pincode", "latitude", "longitude"]


class Hour(BaseModel):
    day: int = Field(ge=0, le=6)  # 0 = Monday
    opens: time
    closes: time


class BusinessIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    category_id: int
    city_id: int
    locality_id: int | None = None
    description: str | None = Field(None, max_length=2000)
    phone: str | None = Field(None, pattern=r"^[6-9]\d{9}$")
    email: EmailStr | None = None
    website: str | None = Field(None, pattern=r"^https?://", max_length=200)
    address: str = Field(min_length=5, max_length=300)
    pincode: str | None = Field(None, pattern=r"^6\d{5}$")
    latitude: float | None = Field(None, ge=8, le=14)
    longitude: float | None = Field(None, ge=76, le=81)
    social_links: dict[str, str] = {}
    hours: list[Hour] = []
    services: list[str] = []


class ReplyIn(BaseModel):
    body: str = Field(min_length=1, max_length=1000)


def save_upload(file: UploadFile, allowed: set, folder: str) -> str:
    ext = os.path.splitext(file.filename or "")[1].lower()
    ext = ".jpg" if ext == ".jpeg" else ext
    data = file.file.read(MAX_BYTES + 1)
    if ext not in allowed or len(data) > MAX_BYTES or not data.startswith(SIGNATURES[ext]):
        raise HTTPException(422, "Invalid file. Use JPG, PNG or WEBP (PDF for documents), up to 3 MB")
    os.makedirs(folder, exist_ok=True)
    name = f"{uuid.uuid4().hex}{ext}"
    with open(os.path.join(folder, name), "wb") as f:
        f.write(data)
    return f"{folder}/{name}"


def own(bid: int, user: dict):
    if not query("SELECT 1 FROM businesses WHERE id = :id AND owner_id = :u", id=bid, u=user["id"]):
        raise HTTPException(404, "Business not found")


def save_children(conn, bid: int, d: BusinessIn):
    conn.execute(text("DELETE FROM hours WHERE business_id = :b"), {"b": bid})
    conn.execute(text("DELETE FROM services WHERE business_id = :b"), {"b": bid})
    hours = [{"b": bid, "d": h.day, "o": h.opens, "c": h.closes} for h in {h.day: h for h in d.hours}.values()]
    if hours:
        conn.execute(text("INSERT INTO hours (business_id, day, opens, closes) VALUES (:b, :d, :o, :c)"), hours)
    names = [{"b": bid, "n": n} for n in {s.strip() for s in d.services if s.strip()}]
    if names:
        conn.execute(text("INSERT INTO services (business_id, name) VALUES (:b, :n)"), names)


def values(d: BusinessIn) -> dict:
    v = {f: getattr(d, f) for f in FIELDS}
    v["social"] = json.dumps(d.social_links)
    return v


@router.post("/businesses", status_code=201)
def create_business(d: BusinessIn, user=Depends(current_user)):
    cols, params = ",".join(FIELDS), ",".join(":" + f for f in FIELDS)
    try:
        with engine.begin() as conn:
            bid = conn.execute(
                text(f"INSERT INTO businesses (owner_id, {cols}, social_links) "
                     f"VALUES (:owner, {params}, CAST(:social AS jsonb)) RETURNING id"),
                {**values(d), "owner": user["id"]}).scalar_one()
            save_children(conn, bid, d)
    except IntegrityError:
        raise HTTPException(422, "Invalid category or location")
    return {"id": bid, "status": "pending"}


@router.get("/businesses")
def my_businesses(user=Depends(current_user)):
    return query(
        """SELECT b.id, b.name, b.status, b.view_count, b.interaction_count,
            (SELECT count(*) FROM reviews r WHERE r.business_id = b.id AND NOT r.is_hidden) AS review_count,
            (SELECT round(avg(rating), 1)::float FROM reviews r
                WHERE r.business_id = b.id AND NOT r.is_hidden) AS rating
           FROM businesses b WHERE b.owner_id = :u ORDER BY b.id DESC""", u=user["id"])


@router.put("/businesses/{bid}")
def update_business(bid: int, d: BusinessIn, user=Depends(current_user)):
    own(bid, user)
    sets = ",".join(f"{f} = :{f}" for f in FIELDS)
    try:
        with engine.begin() as conn:
            conn.execute(text(f"UPDATE businesses SET {sets}, social_links = CAST(:social AS jsonb) WHERE id = :id"),
                         {**values(d), "id": bid})
            save_children(conn, bid, d)
    except IntegrityError:
        raise HTTPException(422, "Invalid category or location")
    return {"message": "Business updated"}


@router.get("/businesses/{bid}/reviews")
def business_reviews(bid: int, user=Depends(current_user)):
    own(bid, user)
    return query(
        """SELECT r.id, r.rating, r.body, r.created_at, u.full_name AS author, rr.body AS reply
           FROM reviews r JOIN users u ON u.id = r.user_id
           LEFT JOIN review_replies rr ON rr.review_id = r.id
           WHERE r.business_id = :id AND NOT r.is_hidden ORDER BY r.created_at DESC""", id=bid)


@router.post("/reviews/{rid}/reply")
def reply_to_review(rid: int, d: ReplyIn, user=Depends(current_user)):
    ok = query("SELECT 1 FROM reviews r JOIN businesses b ON b.id = r.business_id "
               "WHERE r.id = :r AND b.owner_id = :u", r=rid, u=user["id"])
    if not ok:
        raise HTTPException(404, "Review not found")
    query("INSERT INTO review_replies (review_id, user_id, body) VALUES (:r, :u, :b) "
          "ON CONFLICT (review_id) DO UPDATE SET body = :b", r=rid, u=user["id"], b=d.body)
    return {"message": "Reply saved"}


@router.post("/businesses/{bid}/images", status_code=201)
def upload_image(bid: int, file: UploadFile = File(...), user=Depends(current_user)):
    own(bid, user)
    if query("SELECT count(*) AS n FROM images WHERE business_id = :b", b=bid)[0]["n"] >= 8:
        raise HTTPException(422, "A business can have up to 8 photos")
    url = "/" + save_upload(file, IMAGE_TYPES, "uploads")
    row = query("INSERT INTO images (business_id, url, is_cover) VALUES (:b, :u, "
                "NOT EXISTS (SELECT 1 FROM images WHERE business_id = :b)) RETURNING id, url, is_cover", b=bid, u=url)
    return row[0]


@router.delete("/images/{iid}", status_code=204)
def delete_image(iid: int, user=Depends(current_user)):
    rows = query("DELETE FROM images i USING businesses b WHERE i.id = :i AND b.id = i.business_id "
                 "AND b.owner_id = :u RETURNING i.url", i=iid, u=user["id"])
    if not rows:
        raise HTTPException(404, "Image not found")
    try:
        os.remove(rows[0]["url"].lstrip("/"))
    except FileNotFoundError:
        pass


def submit_request(bid: int, user: dict, file: UploadFile | None):
    if query("SELECT 1 FROM verification_requests WHERE business_id = :b AND user_id = :u AND status = 'pending'",
             b=bid, u=user["id"]):
        raise HTTPException(409, "A request is already pending")
    doc = save_upload(file, DOC_TYPES, "private") if file else None
    query("INSERT INTO verification_requests (business_id, user_id, document_url) VALUES (:b, :u, :d)",
          b=bid, u=user["id"], d=doc)
    return {"message": "Request submitted. An administrator will review it"}


@router.post("/businesses/{bid}/verification", status_code=201)
def request_verification(bid: int, file: UploadFile | None = File(None), user=Depends(current_user)):
    own(bid, user)
    return submit_request(bid, user, file)


@router.post("/claim/{bid}", status_code=201)
def claim_business(bid: int, file: UploadFile | None = File(None), user=Depends(current_user)):
    if not query("SELECT 1 FROM businesses WHERE id = :id AND owner_id IS NULL", id=bid):
        raise HTTPException(404, "This listing is not available to claim")
    return submit_request(bid, user, file)