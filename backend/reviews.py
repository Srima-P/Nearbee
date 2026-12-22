from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError

from auth import current_user
from db import query

router = APIRouter(prefix="/api", tags=["reviews"])


class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    body: str | None = Field(None, max_length=1500)


class ReportIn(BaseModel):
    reason: str = Field(min_length=3, max_length=300)


@router.post("/businesses/{bid}/reviews", status_code=201)
def add_review(bid: int, d: ReviewIn, user=Depends(current_user)):
    biz = query("SELECT owner_id FROM businesses WHERE id = :id AND status = 'verified'", id=bid)
    if not biz:
        raise HTTPException(404, "Business not found")
    if biz[0]["owner_id"] == user["id"]:
        raise HTTPException(403, "You cannot review your own business")
    try:
        row = query("INSERT INTO reviews (business_id, user_id, rating, body) VALUES (:b, :u, :r, :t) RETURNING id",
                    b=bid, u=user["id"], r=d.rating, t=d.body)
    except IntegrityError:
        raise HTTPException(409, "You already reviewed this business. Edit your review instead")
    return row[0]


@router.put("/reviews/{rid}")
def edit_review(rid: int, d: ReviewIn, user=Depends(current_user)):
    rows = query("UPDATE reviews SET rating = :r, body = :t WHERE id = :id AND user_id = :u RETURNING id",
                 r=d.rating, t=d.body, id=rid, u=user["id"])
    if not rows:
        raise HTTPException(404, "Review not found")
    return {"message": "Review updated"}


@router.delete("/reviews/{rid}", status_code=204)
def delete_review(rid: int, user=Depends(current_user)):
    if not query("DELETE FROM reviews WHERE id = :id AND user_id = :u RETURNING id", id=rid, u=user["id"]):
        raise HTTPException(404, "Review not found")


@router.post("/reviews/{rid}/report", status_code=201)
def report_review(rid: int, d: ReportIn, user=Depends(current_user)):
    if not query("SELECT 1 FROM reviews WHERE id = :id AND user_id <> :u", id=rid, u=user["id"]):
        raise HTTPException(404, "Review not found")
    query("INSERT INTO review_reports (review_id, user_id, reason) VALUES (:r, :u, :t) ON CONFLICT DO NOTHING",
          r=rid, u=user["id"], t=d.reason)
    return {"message": "Thanks. An administrator will look at this review"}


@router.get("/favourites")
def list_favourites(user=Depends(current_user)):
    return query("SELECT b.id, b.name, b.address FROM favourites f JOIN businesses b ON b.id = f.business_id "
                 "WHERE f.user_id = :u AND b.status = 'verified' ORDER BY b.name", u=user["id"])


@router.post("/favourites/{bid}", status_code=201)
def add_favourite(bid: int, user=Depends(current_user)):
    try:
        query("INSERT INTO favourites (user_id, business_id) VALUES (:u, :b) ON CONFLICT DO NOTHING", u=user["id"], b=bid)
    except IntegrityError:
        raise HTTPException(404, "Business not found")
    return {"message": "Saved"}


@router.delete("/favourites/{bid}", status_code=204)
def remove_favourite(bid: int, user=Depends(current_user)):
    query("DELETE FROM favourites WHERE user_id = :u AND business_id = :b", u=user["id"], b=bid)


@router.get("/notifications")
def notifications(user=Depends(current_user)):
    return query("SELECT id, message, is_read, created_at FROM notifications WHERE user_id = :u "
                 "ORDER BY created_at DESC LIMIT 50", u=user["id"])