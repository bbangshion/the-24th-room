BEGIN;
CREATE SCHEMA IF NOT EXISTS wav15;
REVOKE ALL ON SCHEMA wav15 FROM PUBLIC;
SET LOCAL search_path=wav15,pg_catalog;
CREATE TABLE IF NOT EXISTS members(
 id text PRIMARY KEY CHECK(id ~ '^S(0[1-9]|1[0-9]|2[0-4])$'), name text NOT NULL,
 revealed date NOT NULL, source text NOT NULL);
CREATE TABLE IF NOT EXISTS accounts(
 platform text NOT NULL CHECK(platform IN ('instagram','youtube','photo','owned')),
 account_id text NOT NULL, official boolean NOT NULL DEFAULT false,
 PRIMARY KEY(platform,account_id));
CREATE TABLE IF NOT EXISTS sync_checkpoints(
 platform text NOT NULL, account_id text NOT NULL, cursor_value text, run_id uuid NOT NULL,
 pages int NOT NULL DEFAULT 0, scanned int NOT NULL DEFAULT 0, done boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(platform,account_id),
 FOREIGN KEY(platform,account_id) REFERENCES accounts);
CREATE TABLE IF NOT EXISTS cursor_history(
 run_id uuid NOT NULL, cursor_value text NOT NULL, PRIMARY KEY(run_id,cursor_value));
CREATE TABLE IF NOT EXISTS posts(
 id text PRIMARY KEY, platform text NOT NULL, account_id text NOT NULL, post_id text NOT NULL,
 provider_id text, published date, title text NOT NULL, source text NOT NULL, category text NOT NULL,
 official boolean NOT NULL DEFAULT false, expected int CHECK(expected>0), fetched_at timestamptz NOT NULL DEFAULT now(),
 source_type text NOT NULL CHECK(source_type IN ('legacy','graph','playlist','manifest')),
 UNIQUE(platform,post_id), FOREIGN KEY(platform,account_id) REFERENCES accounts);
CREATE INDEX IF NOT EXISTS recent ON posts(platform,published DESC,id);
CREATE TABLE IF NOT EXISTS media_items(
 post text NOT NULL REFERENCES posts ON DELETE CASCADE, sequence_index integer NOT NULL CHECK(sequence_index>=0),
 child_id text, kind text NOT NULL CHECK(kind IN ('IMAGE','VIDEO','EMBED')),
 remote_url text, preview_url text, storage_url text, thumbnail_url text,
 grant_ref text, public_ok boolean NOT NULL DEFAULT false,
 size_bytes bigint CHECK(size_bytes>0), sha256 text, phash bit(64), mime text,
 status text NOT NULL DEFAULT 'reference' CHECK(status IN ('reference','pending','ready','broken','review')),
 checked_at timestamptz, PRIMARY KEY(post,sequence_index),
 CHECK(status<>'ready' OR (storage_url IS NOT NULL AND size_bytes IS NOT NULL AND sha256 IS NOT NULL AND thumbnail_url IS NOT NULL AND grant_ref IS NOT NULL)));
CREATE INDEX IF NOT EXISTS photos_hash ON media_items(phash) WHERE phash IS NOT NULL;
CREATE INDEX IF NOT EXISTS ph0 ON media_items ((substring(phash from 1 for 16))) WHERE phash IS NOT NULL;
CREATE INDEX IF NOT EXISTS ph1 ON media_items ((substring(phash from 17 for 16))) WHERE phash IS NOT NULL;
CREATE INDEX IF NOT EXISTS ph2 ON media_items ((substring(phash from 33 for 16))) WHERE phash IS NOT NULL;
CREATE INDEX IF NOT EXISTS ph3 ON media_items ((substring(phash from 49 for 16))) WHERE phash IS NOT NULL;
CREATE INDEX IF NOT EXISTS sha_match ON media_items(sha256) WHERE sha256 IS NOT NULL;
CREATE INDEX IF NOT EXISTS audit_order ON media_items(checked_at NULLS FIRST,post,sequence_index);
CREATE TABLE IF NOT EXISTS post_members(
 post text REFERENCES posts ON DELETE CASCADE, member text REFERENCES members, evidence text NOT NULL,
 PRIMARY KEY(post,member));
CREATE INDEX IF NOT EXISTS member_posts ON post_members(member,post);
-- An explicit mention in the caption does not establish appearance in any slide.
CREATE TABLE IF NOT EXISTS post_mentions(
 post text REFERENCES posts ON DELETE CASCADE, member text REFERENCES members,
 evidence text NOT NULL, PRIMARY KEY(post,member));
CREATE INDEX IF NOT EXISTS caption_members ON post_mentions(member,post);
CREATE TABLE IF NOT EXISTS item_tags(
 post text, sequence_index integer, facet text CHECK(facet IN ('hair','outfit','era')), label text NOT NULL,
 evidence text NOT NULL, PRIMARY KEY(post,sequence_index,facet,label),
 FOREIGN KEY(post,sequence_index) REFERENCES media_items ON DELETE CASCADE);
CREATE INDEX IF NOT EXISTS styles ON item_tags(facet,label,post);
CREATE TABLE IF NOT EXISTS stages(
 id text PRIMARY KEY, day date NOT NULL, program text NOT NULL, song text NOT NULL, edition text NOT NULL,
 UNIQUE(day,program,song,edition));
CREATE TABLE IF NOT EXISTS stage_cuts(
 post text PRIMARY KEY REFERENCES posts ON DELETE CASCADE, stage text NOT NULL REFERENCES stages,
 angle text NOT NULL, offset_ms integer, fps numeric CHECK(fps>0));
CREATE INDEX IF NOT EXISTS stage_lookup ON stage_cuts(stage);
CREATE TABLE IF NOT EXISTS chapters(
 post text REFERENCES posts ON DELETE CASCADE, start_ms int CHECK(start_ms>=0),
 end_ms int CHECK(end_ms>start_ms), lang text, body text NOT NULL, source text NOT NULL,
 PRIMARY KEY(post,start_ms,lang,body) );
CREATE INDEX IF NOT EXISTS cues_fts ON chapters USING gin(to_tsvector('simple',body));
CREATE TABLE IF NOT EXISTS objekts(
 id text PRIMARY KEY, season text NOT NULL, serial text NOT NULL, title text NOT NULL, image text);
CREATE TABLE IF NOT EXISTS objekt_members(
 objekt text REFERENCES objekts ON DELETE CASCADE, member text REFERENCES members, PRIMARY KEY(objekt,member));
CREATE TABLE IF NOT EXISTS events(
 id text PRIMARY KEY, day date NOT NULL, clock time, kind text NOT NULL, title text NOT NULL,
 source text NOT NULL,status text NOT NULL, parent_id text REFERENCES events DEFERRABLE INITIALLY DEFERRED);
ALTER TABLE events ADD COLUMN IF NOT EXISTS detail text NOT NULL DEFAULT '';
ALTER TABLE events ADD COLUMN IF NOT EXISTS local_date boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS event_members(
 event text REFERENCES events ON DELETE CASCADE, member text REFERENCES members, PRIMARY KEY(event,member));
CREATE INDEX IF NOT EXISTS calendar_days ON events(day,kind);
CREATE TABLE IF NOT EXISTS users(id uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS favorites(
 uid uuid REFERENCES users ON DELETE CASCADE,member text REFERENCES members, PRIMARY KEY(uid,member));
CREATE TABLE IF NOT EXISTS holdings(
 uid uuid REFERENCES users ON DELETE CASCADE, objekt text REFERENCES objekts ON DELETE CASCADE, amount int CHECK(amount BETWEEN 1 AND 999),
 PRIMARY KEY(uid,objekt));
CREATE TABLE IF NOT EXISTS user_log(
 uid uuid REFERENCES users ON DELETE CASCADE, event_id uuid, post text REFERENCES posts ON DELETE SET NULL,
 member text REFERENCES members, action text NOT NULL CHECK(action IN ('watch','save','unsave','favorite','unfavorite','dwell','unwatch')),
 occurred_at timestamptz NOT NULL, duration_ms integer NOT NULL DEFAULT 0 CHECK(duration_ms BETWEEN 0 AND 60000),
 PRIMARY KEY(uid,event_id));
CREATE INDEX IF NOT EXISTS replay ON user_log(uid,occurred_at);
CREATE TABLE IF NOT EXISTS user_marks(
 uid uuid REFERENCES users ON DELETE CASCADE, post text REFERENCES posts ON DELETE CASCADE,
 mark text CHECK(mark IN ('watch','save')),marked_at timestamptz NOT NULL,active boolean NOT NULL,
 PRIMARY KEY(uid,post,mark));
CREATE TABLE IF NOT EXISTS jobs(
 post text REFERENCES posts ON DELETE CASCADE, task text CHECK(task IN ('fetch','refresh','inspect','metadata','duplicate')),
 reason text NOT NULL, state text NOT NULL DEFAULT 'queued' CHECK(state IN ('queued','leased','dead','review')),
 attempts int NOT NULL DEFAULT 0, available timestamptz NOT NULL DEFAULT now(), lease uuid, PRIMARY KEY(post,task));
CREATE INDEX IF NOT EXISTS due ON jobs(available) WHERE state IN ('queued','leased');
CREATE TABLE IF NOT EXISTS issues(
 post text REFERENCES posts ON DELETE CASCADE, seq int, code text, detail text NOT NULL,
 detected_at timestamptz NOT NULL DEFAULT now(),resolved_at timestamptz,PRIMARY KEY(post,seq,code));
CREATE OR REPLACE VIEW coverage AS
 SELECT p.platform, count(*) AS posts, sum(a.n) AS items, sum(a.ready) AS backed,
 count(*) FILTER(WHERE p.expected IS NULL OR p.expected<>a.n) AS incomplete,
 count(*) FILTER(WHERE p.published IS NULL) AS undated,
 count(*) FILTER(WHERE NOT EXISTS(SELECT 1 FROM post_members m WHERE m.post=p.id)) AS untagged
 FROM posts p CROSS JOIN LATERAL
 (SELECT count(*) n, count(*) FILTER(WHERE status='ready') ready FROM media_items i WHERE i.post=p.id) a
 GROUP BY p.platform;
CREATE OR REPLACE VIEW monthly AS SELECT uid,date_trunc('month',occurred_at AT TIME ZONE 'Asia/Seoul') AS month,
 count(*) FILTER(WHERE action='watch') AS watches,count(*) FILTER(WHERE action='save') AS bookmarks,
 count(*) FILTER(WHERE action='favorite') AS favorites,sum(duration_ms) FILTER(WHERE action='dwell') AS dwell_ms
 FROM user_log GROUP BY 1,2;
REVOKE ALL ON ALL TABLES IN SCHEMA wav15 FROM PUBLIC;
-- Private schema: API backend connects as owner, never grant browser roles table access.
DO $$ DECLARE n text; BEGIN
 FOREACH n IN ARRAY ARRAY['users','user_log','favorites','holdings','user_marks','sync_checkpoints','cursor_history','media_items','jobs','issues']
 LOOP EXECUTE format('ALTER TABLE wav15.%I ENABLE ROW LEVEL SECURITY',n); END LOOP;
END $$;
COMMIT;
