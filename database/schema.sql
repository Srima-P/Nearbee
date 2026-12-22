CREATE TABLE businesses (
    id SERIAL PRIMARY KEY,
    owner_id INT REFERENCES users(id) ON DELETE SET NULL,
    category_id INT NOT NULL REFERENCES categories(id),
    city_id INT NOT NULL REFERENCES cities(id),
    locality_id INT REFERENCES localities(id),
    name TEXT NOT NULL,
    description TEXT, phone TEXT, email TEXT, website TEXT,
    address TEXT NOT NULL,
    pincode CHAR(6) CHECK (pincode ~ '^6[0-9]{5}$'),
    latitude NUMERIC(9,6), longitude NUMERIC(9,6),
    social_links JSONB NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
    view_count INT NOT NULL DEFAULT 0,
    interaction_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE services (
    id SERIAL PRIMARY KEY,
    business_id INT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name TEXT NOT NULL, UNIQUE (business_id, name)
);
CREATE TABLE images (
    id SERIAL PRIMARY KEY,
    business_id INT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    url TEXT NOT NULL, is_cover BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE TABLE hours (
    business_id INT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    day SMALLINT NOT NULL CHECK (day BETWEEN 0 AND 6),
    opens TIME NOT NULL, closes TIME NOT NULL,
    PRIMARY KEY (business_id, day)
);
CREATE TABLE verification_requests (
    id SERIAL PRIMARY KEY,
    business_id INT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(id),
    document_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE reviews (
    id SERIAL PRIMARY KEY,
    business_id INT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    body TEXT, is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (business_id, user_id)
);
CREATE TABLE review_replies (
    review_id INT PRIMARY KEY REFERENCES reviews(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(id), body TEXT NOT NULL
);
CREATE TABLE review_reports (
    review_id INT REFERENCES reviews(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    reason TEXT, PRIMARY KEY (review_id, user_id)
);
CREATE TABLE favourites (
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    business_id INT REFERENCES businesses(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, business_id)
);
CREATE TABLE featured_listings (
    business_id INT PRIMARY KEY REFERENCES businesses(id) ON DELETE CASCADE,
    badge TEXT NOT NULL DEFAULT 'Featured', priority INT NOT NULL DEFAULT 0, ends_at TIMESTAMPTZ
);
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL, is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX ON businesses (city_id);
CREATE INDEX ON businesses (category_id);
CREATE INDEX ON businesses (owner_id);
CREATE INDEX ON reviews (business_id);