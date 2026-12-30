-- For a NEW, empty database only
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE contacts (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  telegram_chat_id BIGINT NOT NULL
);

CREATE TABLE trips (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  destination TEXT NOT NULL,
  expected_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','safe','overdue','alerted')),
  is_sos BOOLEAN NOT NULL DEFAULT false,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  accuracy DOUBLE PRECISION,
  location_updated_at TIMESTAMPTZ
);

CREATE TABLE alerts (
  id SERIAL PRIMARY KEY,
  trip_id INT NOT NULL REFERENCES trips(id),
  contact_id INT NOT NULL REFERENCES contacts(id),
  attempts INT NOT NULL DEFAULT 0,
  sent_at TIMESTAMPTZ,
  safe_sent_at TIMESTAMPTZ,
  live_message_id BIGINT,
  live_pushed_at TIMESTAMPTZ,
  live_stopped BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (trip_id, contact_id)
);
