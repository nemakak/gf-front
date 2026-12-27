CREATE SCHEMA gf_threads;
CREATE TABLE gf_threads.accounts (
 name text PRIMARY KEY CHECK(name IN ('themommylux','ne_makakk')),
 enabled boolean NOT NULL DEFAULT false, starts date,
 vault text, fingerprint text, renewed timestamptz, checked timestamptz,
 CHECK(NOT enabled OR starts IS NOT NULL)
);
INSERT INTO gf_threads.accounts(name) VALUES ('themommylux'),('ne_makakk');
CREATE TABLE gf_threads.posts (
 account text REFERENCES gf_threads.accounts, n int CHECK(n BETWEEN 1 AND 100),
 body text NOT NULL CHECK(length(btrim(body)) BETWEEN 1 AND 500),
 normalized text GENERATED ALWAYS AS (lower(regexp_replace(body,'[[:space:][:punct:]]+','','g'))) STORED UNIQUE,
 state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','approved','sending','review','sent')),
 revision int NOT NULL DEFAULT 1, remote_id text UNIQUE, claimed timestamptz, sent timestamptz,
 PRIMARY KEY(account,n), CHECK((state='sent')=(remote_id IS NOT NULL))
);
CREATE TABLE gf_threads.events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, at timestamptz DEFAULT now(),
 account text REFERENCES gf_threads.accounts, n int, event text NOT NULL
);
REVOKE ALL ON SCHEMA gf_threads FROM PUBLIC;
