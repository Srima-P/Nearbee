from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from auth import current_user, require_role
from db import engine, query

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_role("admin"))])


class SuspendIn(BaseModel):
    suspended: bool


class DecisionIn(BaseModel):
    approve: bool


class CategoryIn(BaseModel):
    name: str = Field(min_length=2, max_length=60)


class ModerateIn(BaseModel):
    action: Literal["hide", "dismiss", "delete"]


class FeaturedIn(BaseModel):
    badge: str = Field("Featured", max_length=30)
    priority: int = 0
    ends_at: datetime | None = None


@router.get("/stats")
def stats():
    totals = query(
        """SELECT (SELECT count(*) FROM users) AS users,
                  (SELECT count(*) FROM businesses) AS businesses,
                  (SELECT count(*) FROM verification_requests WHERE status = 'pending') AS pending_verifications,
                  (SELECT count(*) FROM reviews) AS reviews""")[0]
    totals["by_category"] = query("SELECT c.name, count(b.id) AS total FROM categories c "
                                  "LEFT JOIN businesses b ON b.category_id = c.id GROUP BY c.id ORDER BY total DESC")
    return totals


@router.get("/users")
def users(role: str | None = None):
    return query("SELECT id, full_name, email, phone, role, is_verified, is_suspended, created_at FROM users "
                 "WHERE (CAST(:role AS text) IS NULL OR role = :role) ORDER BY id DESC", role=role)


@router.post("/users/{uid}/suspend")
def suspend(uid: int, d: SuspendIn):
    if not query("UPDATE users SET is_suspended = :s WHERE id = :id AND role <> 'admin' RETURNING id", s=d.suspended, id=uid):
        raise HTTPException(404, "User not found or cannot be suspended")
    return {"message": "Updated"}


@router.get("/businesses")
def all_businesses(status: str | None = None):
    return query("SELECT b.id, b.name, b.status, b.owner_id, ci.name AS city FROM businesses b "
                 "JOIN cities ci ON ci.id = b.city_id WHERE (CAST(:s AS text) IS NULL OR b.status = :s) "
                 "ORDER BY b.id DESC", s=status)


@router.delete("/businesses/{bid}", status_code=204)
def remove_business(bid: int):
    if not query("DELETE FROM businesses WHERE id = :id RETURNING id", id=bid):
        raise HTTPException(404, "Business not found")


@router.get("/verifications")
def verifications(status: str = "pending"):
    return query("SELECT v.id, v.business_id, b.name AS business, u.full_name AS requester, u.email, "
                 "v.document_url, v.status, v.created_at FROM verification_requests v "
                 "JOIN businesses b ON b.id = v.business_id JOIN users u ON u.id = v.user_id "
                 "WHERE v.status = :s ORDER BY v.created_at", s=status)


@router.post("/verifications/{vid}/decision")
def decide(vid: int, d: DecisionIn):
    req = query("SELECT business_id, user_id FROM verification_requests WHERE id = :id AND status = 'pending'", id=vid)
    if not req:
        raise HTTPException(404, "Pending request not found")
    r, status = req[0], "verified" if d.approve else "rejected"
    with engine.begin() as conn:
        conn.execute(text("UPDATE verification_requests SET status = :s WHERE id = :id"), {"s": status, "id": vid})
        conn.execute(text(
            "UPDATE businesses SET status = CASE WHEN CAST(:ok AS boolean) THEN 'verified' "
            "WHEN owner_id = :u THEN 'rejected' ELSE status END, "
            "owner_id = CASE WHEN CAST(:ok AS boolean) THEN :u ELSE owner_id END WHERE id = :b"),
            {"ok": d.approve, "u": r["user_id"], "b": r["business_id"]})
        conn.execute(text("INSERT INTO notifications (user_id, message) VALUES (:u, :m)"),
                     {"u": r["user_id"], "m": f"Your verification request was {status}"})
    return {"message": f"Request {status}"}


@router.post("/categories", status_code=201)
def create_category(d: CategoryIn):
    try:
        return query("INSERT INTO categories (name) VALUES (:n) RETURNING id, name", n=d.name.strip())[0]
    except IntegrityError:
        raise HTTPException(409, "Category already exists")


@router.put("/categories/{cid}")
def update_category(cid: int, d: CategoryIn):
    try:
        rows = query("UPDATE categories SET name = :n WHERE id = :id RETURNING id, name", n=d.name.strip(), id=cid)
    except IntegrityError:
        raise HTTPException(409, "Category already exists")
    if not rows:
        raise HTTPException(404, "Category not found")
    return rows[0]


@router.delete("/categories/{cid}", status_code=204)
def delete_category(cid: int):
    try:
        query("DELETE FROM categories WHERE id = :id", id=cid)
    except IntegrityError:
        raise HTTPException(409, "This category is used by businesses")


@router.get("/reported-reviews")
def reported_reviews():
    return query("SELECT r.id, r.rating, r.body, r.is_hidden, b.name AS business, count(rp.user_id) AS reports, "
                 "string_agg(rp.reason, ' | ') AS reasons FROM review_reports rp "
                 "JOIN reviews r ON r.id = rp.review_id JOIN businesses b ON b.id = r.business_id "
                 "GROUP BY r.id, b.name ORDER BY reports DESC")


@router.post("/reviews/{rid}/moderate")
def moderate(rid: int, d: ModerateIn):
    sql = {"hide": "UPDATE reviews SET is_hidden = TRUE WHERE id = :id RETURNING id",
           "dismiss": "DELETE FROM review_reports WHERE review_id = :id RETURNING review_id",
           "delete": "DELETE FROM reviews WHERE id = :id RETURNING id"}[d.action]
    if not query(sql, id=rid):
        raise HTTPException(404, "Nothing to do for this review")
    return {"message": "Done"}


@router.put("/featured/{bid}")
def set_featured(bid: int, d: FeaturedIn):
    try:
        query("INSERT INTO featured_listings (business_id, badge, priority, ends_at) VALUES (:b, :g, :p, :e) "
              "ON CONFLICT (business_id) DO UPDATE SET badge = :g, priority = :p, ends_at = :e",
              b=bid, g=d.badge, p=d.priority, e=d.ends_at)
    except IntegrityError:
        raise HTTPException(404, "Business not found")
    return {"message": "Featured"}


@router.delete("/featured/{bid}", status_code=204)
def unfeature(bid: int):
    query("DELETE FROM featured_listings WHERE business_id = :b", b=bid)