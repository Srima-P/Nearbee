from fastapi import APIRouter, HTTPException

from db import query

router = APIRouter(prefix="/api", tags=["public"])

NOW = "(now() AT TIME ZONE 'Asia/Kolkata')"
DOW = f"(extract(isodow FROM {NOW})::int - 1)"
TIME_NOW = f"CAST({NOW} AS time)"
OPEN_NOW = f"""EXISTS (SELECT 1 FROM hours h WHERE h.business_id = b.id AND (
    (h.day = {DOW} AND {TIME_NOW} >= h.opens AND ({TIME_NOW} < h.closes OR h.closes <= h.opens))
    OR (h.day = ({DOW} + 6) % 7 AND h.closes <= h.opens AND {TIME_NOW} < h.closes)))"""
DISTANCE = """6371 * acos(least(1, cos(radians(CAST(:lat AS float))) * cos(radians(b.latitude))
    * cos(radians(b.longitude) - radians(CAST(:lng AS float)))
    + sin(radians(CAST(:lat AS float))) * sin(radians(b.latitude))))"""
SORTS = {
    "relevance": "featured DESC, priority DESC, rating DESC NULLS LAST, name",
    "rating": "rating DESC NULLS LAST, name",
    "distance": "distance_km ASC NULLS LAST, name",
}


@router.get("/meta")
def meta():
    return {
        "districts": query("SELECT id, name FROM districts ORDER BY name"),
        "cities": query("SELECT id, district_id, name FROM cities ORDER BY name"),
        "localities": query("SELECT id, city_id, name FROM localities ORDER BY name"),
        "categories": query("SELECT id, name FROM categories ORDER BY name"),
    }


@router.get("/businesses")
def search(
    q: str = "", service: str = "", district: int | None = None, city: int | None = None,
    category: int | None = None, min_rating: float | None = None, open_now: bool = False,
    sort: str = "relevance", lat: float | None = None, lng: float | None = None,
    limit: int = 30, offset: int = 0,
):
    if sort not in SORTS:
        raise HTTPException(422, "Unknown sort option")
    return query(
        f"""SELECT * FROM (
            SELECT b.id, b.name, b.description, b.phone, b.latitude, b.longitude,
                c.name AS category, b.category_id, ci.name AS city, ci.id AS city_id,
                d.name AS district, d.id AS district_id,
                (f.business_id IS NOT NULL) AS featured, f.badge, COALESCE(f.priority, 0) AS priority,
                (SELECT round(avg(rating), 1)::float FROM reviews r
                    WHERE r.business_id = b.id AND NOT r.is_hidden) AS rating,
                (SELECT url FROM images i WHERE i.business_id = b.id
                    ORDER BY is_cover DESC, id LIMIT 1) AS image,
                {OPEN_NOW} AS open_now,
                {DISTANCE} AS distance_km
            FROM businesses b
            JOIN categories c ON c.id = b.category_id
            JOIN cities ci ON ci.id = b.city_id
            JOIN districts d ON d.id = ci.district_id
            LEFT JOIN featured_listings f ON f.business_id = b.id
                AND (f.ends_at IS NULL OR f.ends_at > now())
            WHERE b.status = 'verified'
              AND (CAST(:like AS text) IS NULL OR b.name ILIKE :like OR b.description ILIKE :like
                   OR c.name ILIKE :like
                   OR EXISTS (SELECT 1 FROM services s WHERE s.business_id = b.id AND s.name ILIKE :like))
              AND (CAST(:svc AS text) IS NULL OR EXISTS (SELECT 1 FROM services s
                   WHERE s.business_id = b.id AND s.name ILIKE :svc))
              AND (CAST(:district AS int) IS NULL OR d.id = :district)
              AND (CAST(:city AS int) IS NULL OR ci.id = :city)
              AND (CAST(:category AS int) IS NULL OR c.id = :category)
        ) x
        WHERE (CAST(:min_rating AS float) IS NULL OR rating >= :min_rating)
          AND (NOT CAST(:open_now AS boolean) OR open_now)
        ORDER BY {SORTS[sort]} LIMIT :limit OFFSET :offset""",
        like=f"%{q}%" if q else None, svc=f"%{service}%" if service else None,
        district=district, city=city, category=category, min_rating=min_rating,
        open_now=open_now, lat=lat, lng=lng, limit=min(limit, 50), offset=max(offset, 0),
    )


@router.get("/businesses/{bid}")
def business_detail(bid: int):
    rows = query(
        f"""UPDATE businesses b SET view_count = view_count + 1 WHERE b.id = :id AND b.status = 'verified'
            RETURNING b.id, b.name, b.description, b.phone, b.email, b.website, b.address, b.pincode,
                b.latitude, b.longitude, b.social_links, b.category_id, b.city_id,
                {OPEN_NOW} AS open_now""",
        id=bid,
    )
    if not rows:
        raise HTTPException(404, "Business not found")
    b = rows[0]
    b.update(query(
        """SELECT c.name AS category, ci.name AS city, d.name AS district FROM businesses b
           JOIN categories c ON c.id = b.category_id JOIN cities ci ON ci.id = b.city_id
           JOIN districts d ON d.id = ci.district_id WHERE b.id = :id""", id=bid)[0])
    b["hours"] = query("SELECT day, opens, closes FROM hours WHERE business_id = :id ORDER BY day", id=bid)
    b["services"] = [s["name"] for s in query("SELECT name FROM services WHERE business_id = :id ORDER BY name", id=bid)]
    b["images"] = query("SELECT id, url, is_cover FROM images WHERE business_id = :id ORDER BY is_cover DESC, id", id=bid)
    b["reviews"] = query(
        """SELECT r.id, r.rating, r.body, r.created_at, u.full_name AS author, rr.body AS reply
           FROM reviews r JOIN users u ON u.id = r.user_id
           LEFT JOIN review_replies rr ON rr.review_id = r.id
           WHERE r.business_id = :id AND NOT r.is_hidden ORDER BY r.created_at DESC""", id=bid)
    b["rating"] = round(sum(r["rating"] for r in b["reviews"]) / len(b["reviews"]), 1) if b["reviews"] else None
    return b


@router.post("/businesses/{bid}/interaction", status_code=204)
def count_interaction(bid: int):
    query("UPDATE businesses SET interaction_count = interaction_count + 1 WHERE id = :id AND status = 'verified'", id=bid)