-- PostgreSQL 14+. Run once on an empty database as the schema owner.
-- Public Data API roles receive no policies; all access goes through the server.
BEGIN;

CREATE TABLE portfolio_profile (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  full_name VARCHAR(160) NOT NULL CHECK (length(trim(full_name)) > 0),
  display_name VARCHAR(160) NOT NULL CHECK (length(trim(display_name)) > 0),
  headline VARCHAR(240) NOT NULL DEFAULT '',
  intro TEXT NOT NULL DEFAULT '',
  biography TEXT NOT NULL DEFAULT '',
  email VARCHAR(320) NOT NULL,
  location VARCHAR(160),
  availability VARCHAR(160),
  portrait_asset_id UUID,
  resume_asset_id UUID,
  seo_title VARCHAR(160),
  seo_description VARCHAR(320),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT profile_email_format CHECK (email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
);

CREATE TABLE site_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  hero_eyebrow VARCHAR(160) NOT NULL DEFAULT 'A personal portfolio',
  hero_title VARCHAR(160) NOT NULL DEFAULT 'Thoughtful',
  hero_emphasis VARCHAR(160) NOT NULL DEFAULT 'by design.',
  hero_image_asset_id UUID,
  work_intro TEXT NOT NULL DEFAULT '',
  services_intro TEXT NOT NULL DEFAULT '',
  contact_intro TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_key TEXT NOT NULL UNIQUE,
  mime_type VARCHAR(100) NOT NULL CHECK (mime_type LIKE 'image/%' OR mime_type = 'application/pdf'),
  byte_size BIGINT NOT NULL CHECK (byte_size > 0),
  width INTEGER CHECK (width > 0),
  height INTEGER CHECK (height > 0),
  alt_text VARCHAR(300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((width IS NULL AND height IS NULL) OR (width IS NOT NULL AND height IS NOT NULL))
);

ALTER TABLE portfolio_profile
  ADD CONSTRAINT profile_portrait_fk FOREIGN KEY (portrait_asset_id) REFERENCES media_assets(id) ON DELETE SET NULL,
  ADD CONSTRAINT profile_resume_fk FOREIGN KEY (resume_asset_id) REFERENCES media_assets(id) ON DELETE SET NULL;
ALTER TABLE site_settings
  ADD CONSTRAINT settings_hero_image_fk FOREIGN KEY (hero_image_asset_id) REFERENCES media_assets(id) ON DELETE SET NULL;

CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(120) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title VARCHAR(200) NOT NULL CHECK (length(trim(title)) > 0),
  subtitle VARCHAR(240),
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  challenge TEXT NOT NULL DEFAULT '',
  approach TEXT NOT NULL DEFAULT '',
  outcome TEXT NOT NULL DEFAULT '',
  client_name VARCHAR(160),
  role VARCHAR(160),
  year SMALLINT CHECK (year BETWEEN 1990 AND 2100),
  project_url TEXT CHECK (project_url IS NULL OR project_url ~* '^https://'),
  repository_url TEXT CHECK (repository_url IS NULL OR repository_url ~* '^https://'),
  cover_asset_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  seo_title VARCHAR(160),
  seo_description VARCHAR(320),
  status VARCHAR(12) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  featured BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE TABLE project_media (
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES media_assets(id) ON DELETE RESTRICT,
  caption VARCHAR(300),
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (project_id, asset_id)
);

CREATE TABLE skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE CHECK (length(trim(name)) > 0),
  category VARCHAR(100),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_public BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE project_skills (
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE RESTRICT,
  PRIMARY KEY (project_id, skill_id)
);

CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(160) NOT NULL CHECK (length(trim(title)) > 0),
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_public BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE process_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(160) NOT NULL CHECK (length(trim(title)) > 0),
  detail TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_public BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE experiences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization VARCHAR(180) NOT NULL CHECK (length(trim(organization)) > 0),
  role VARCHAR(180) NOT NULL CHECK (length(trim(role)) > 0),
  description TEXT NOT NULL DEFAULT '',
  started_on DATE NOT NULL,
  ended_on DATE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_public BOOLEAN NOT NULL DEFAULT true,
  CHECK (ended_on IS NULL OR ended_on >= started_on)
);

CREATE TABLE social_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label VARCHAR(100) NOT NULL,
  url TEXT NOT NULL CHECK (url ~* '^https://'),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_public BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question VARCHAR(300) NOT NULL CHECK (length(trim(question)) > 0),
  answer TEXT NOT NULL CHECK (length(trim(answer)) > 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_public BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name VARCHAR(160) NOT NULL CHECK (length(trim(sender_name)) > 0),
  sender_email VARCHAR(320) NOT NULL CHECK (sender_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  subject VARCHAR(200),
  message TEXT NOT NULL CHECK (length(trim(message)) BETWEEN 10 AND 10000),
  status VARCHAR(12) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ
);

CREATE INDEX projects_public_order_idx ON projects (featured DESC, sort_order, published_at DESC)
  WHERE status = 'published';
CREATE INDEX project_media_order_idx ON project_media (project_id, sort_order);
CREATE INDEX contact_messages_inbox_idx ON contact_messages (status, created_at DESC);
CREATE INDEX experiences_public_order_idx ON experiences (sort_order, started_on DESC) WHERE is_public;

-- An exposed anonymous PostgREST/Data API role has no access by default.
ALTER TABLE portfolio_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE process_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

COMMIT;
