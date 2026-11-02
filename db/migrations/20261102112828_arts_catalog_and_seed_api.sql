-- Add structured artwork metadata, localized content, protected upload intents,
-- idempotent import provenance, and transaction-safe portfolio operations.
-- This is forward-only. Do not rewrite the already-applied 001/002 migrations.
BEGIN;

ALTER TABLE media_assets
  ADD COLUMN sha256 CHAR(64) CHECK (sha256 IS NULL OR sha256 ~ '^[0-9a-f]{64}$');

CREATE TABLE project_translations (
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  locale VARCHAR(2) NOT NULL CHECK (locale IN ('vi', 'en')),
  title VARCHAR(200) NOT NULL CHECK (length(trim(title)) > 0),
  subtitle VARCHAR(240),
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  challenge TEXT NOT NULL DEFAULT '',
  approach TEXT NOT NULL DEFAULT '',
  outcome TEXT NOT NULL DEFAULT '',
  seo_title VARCHAR(160),
  seo_description VARCHAR(320),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, locale)
);

CREATE TABLE project_group_translations (
  group_id UUID NOT NULL REFERENCES project_groups(id) ON DELETE CASCADE,
  locale VARCHAR(2) NOT NULL CHECK (locale IN ('vi', 'en')),
  name VARCHAR(160) NOT NULL CHECK (length(trim(name)) > 0),
  description TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, locale)
);

CREATE TABLE media_asset_translations (
  asset_id UUID NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE,
  locale VARCHAR(2) NOT NULL CHECK (locale IN ('vi', 'en')),
  alt_text VARCHAR(300) NOT NULL CHECK (length(trim(alt_text)) > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (asset_id, locale)
);

CREATE TABLE project_media_translations (
  project_id UUID NOT NULL,
  asset_id UUID NOT NULL,
  locale VARCHAR(2) NOT NULL CHECK (locale IN ('vi', 'en')),
  caption VARCHAR(300),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, asset_id, locale),
  FOREIGN KEY (project_id, asset_id)
    REFERENCES project_media(project_id, asset_id) ON DELETE CASCADE
);

-- Preserve the existing Vietnamese content as the initial source of truth.
INSERT INTO project_translations (
  project_id, locale, title, subtitle, summary, description,
  challenge, approach, outcome, seo_title, seo_description, updated_at
)
SELECT id, 'vi', title, subtitle, summary, description,
       challenge, approach, outcome, seo_title, seo_description, updated_at
FROM projects
ON CONFLICT (project_id, locale) DO NOTHING;

INSERT INTO project_group_translations (group_id, locale, name, description, updated_at)
SELECT id, 'vi', name, description, updated_at
FROM project_groups
ON CONFLICT (group_id, locale) DO NOTHING;

INSERT INTO media_asset_translations (asset_id, locale, alt_text)
SELECT id, 'vi', alt_text
FROM media_assets
WHERE NULLIF(trim(alt_text), '') IS NOT NULL
ON CONFLICT (asset_id, locale) DO NOTHING;

INSERT INTO project_media_translations (project_id, asset_id, locale, caption)
SELECT project_id, asset_id, 'vi', caption
FROM project_media
ON CONFLICT (project_id, asset_id, locale) DO NOTHING;

CREATE TABLE project_artwork_details (
  project_id UUID PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
  medium VARCHAR(160),
  technique VARCHAR(200),
  support VARCHAR(160),
  width_cm NUMERIC(8, 2) CHECK (width_cm IS NULL OR width_cm > 0),
  height_cm NUMERIC(8, 2) CHECK (height_cm IS NULL OR height_cm > 0),
  series_name VARCHAR(200),
  created_year SMALLINT CHECK (created_year IS NULL OR created_year BETWEEN 1000 AND 2100),
  orientation VARCHAR(12) CHECK (orientation IS NULL OR orientation IN ('portrait', 'landscape', 'square')),
  rights_status VARCHAR(16) NOT NULL DEFAULT 'unverified'
    CHECK (rights_status IN ('unverified', 'approved')),
  rights_note TEXT,
  rights_approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  rights_approved_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((rights_status = 'unverified' AND rights_approved_at IS NULL)
      OR (rights_status = 'approved' AND rights_approved_at IS NOT NULL))
);

CREATE TABLE artwork_seed_sources (
  source_key VARCHAR(180) PRIMARY KEY CHECK (length(trim(source_key)) > 0),
  source_path TEXT NOT NULL UNIQUE,
  source_sha256 CHAR(64) NOT NULL CHECK (source_sha256 ~ '^[0-9a-f]{64}$'),
  storage_key TEXT NOT NULL UNIQUE,
  project_id UUID UNIQUE REFERENCES projects(id) ON DELETE SET NULL,
  asset_id UUID UNIQUE REFERENCES media_assets(id) ON DELETE SET NULL,
  imported_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE media_upload_intents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  bucket_id VARCHAR(100) NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  original_filename VARCHAR(255) NOT NULL,
  expected_mime_type VARCHAR(100) NOT NULL
    CHECK (expected_mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  expected_byte_size BIGINT NOT NULL CHECK (expected_byte_size BETWEEN 1 AND 15728640),
  alt_text VARCHAR(300) NOT NULL CHECK (length(trim(alt_text)) > 0),
  expires_at TIMESTAMPTZ NOT NULL,
  completed_asset_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX project_translations_locale_idx ON project_translations (locale, project_id);
CREATE INDEX project_group_translations_locale_idx ON project_group_translations (locale, group_id);
CREATE INDEX project_artwork_rights_idx ON project_artwork_details (rights_status, project_id);
CREATE INDEX artwork_seed_sources_checksum_idx ON artwork_seed_sources (source_sha256);
CREATE INDEX media_upload_intents_expiry_idx ON media_upload_intents (expires_at);

ALTER TABLE project_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_group_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_asset_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_media_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_artwork_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE artwork_seed_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_upload_intents ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON project_translations, project_group_translations,
  media_asset_translations, project_media_translations, project_artwork_details,
  artwork_seed_sources, media_upload_intents FROM PUBLIC, anon, authenticated;
GRANT ALL ON project_translations, project_group_translations,
  media_asset_translations, project_media_translations, project_artwork_details,
  artwork_seed_sources, media_upload_intents TO service_role;

-- The server streams only assets referenced by published items. Keep Storage
-- private; direct public object URLs would bypass publication checks.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portfolio-private',
  'portfolio-private',
  false,
  15728640,
  ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE OR REPLACE FUNCTION public.portfolio_public_project_groups(
  p_locale TEXT DEFAULT 'vi',
  p_item_type TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  WITH counted AS (
    SELECT
      g.id,
      g.slug,
      COALESCE(gt_requested.name, gt_vi.name, g.name) AS localized_name,
      COALESCE(gt_requested.description, gt_vi.description, g.description) AS localized_description,
      g.sort_order,
      COUNT(p.id)::INTEGER AS published_count,
      (p_locale = 'en' AND gt_requested.group_id IS NULL) AS fallback_used
    FROM project_groups AS g
    LEFT JOIN project_group_translations AS gt_requested
      ON gt_requested.group_id = g.id AND gt_requested.locale = p_locale
    LEFT JOIN project_group_translations AS gt_vi
      ON gt_vi.group_id = g.id AND gt_vi.locale = 'vi'
    LEFT JOIN projects AS p
      ON p.group_id = g.id
      AND p.status = 'published'
      AND p.published_at IS NOT NULL
      AND (p_item_type IS NULL OR p.item_type = p_item_type)
    WHERE g.is_public
    GROUP BY g.id, gt_requested.group_id, gt_requested.name, gt_requested.description,
             gt_vi.name, gt_vi.description
  )
  SELECT jsonb_build_object(
    'locale', CASE WHEN p_locale IN ('vi', 'en') THEN p_locale ELSE 'vi' END,
    'data', COALESCE(
      jsonb_agg(jsonb_build_object(
        'slug', slug,
        'name', localized_name,
        'description', localized_description,
        'publishedCount', published_count,
        'contentLocale', CASE WHEN fallback_used THEN 'vi' ELSE p_locale END,
        'fallbackUsed', fallback_used
      ) ORDER BY sort_order, id) FILTER (WHERE published_count > 0),
      '[]'::jsonb
    )
  )
  FROM counted
  WHERE published_count > 0;
$$;

CREATE OR REPLACE FUNCTION public.portfolio_public_projects(
  p_locale TEXT DEFAULT 'vi',
  p_item_type TEXT DEFAULT NULL,
  p_group_slug TEXT DEFAULT NULL,
  p_query TEXT DEFAULT NULL,
  p_featured BOOLEAN DEFAULT NULL,
  p_limit INTEGER DEFAULT 12,
  p_after JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  WITH params AS (
    SELECT
      CASE WHEN p_locale IN ('vi', 'en') THEN p_locale ELSE 'vi' END AS locale,
      LEAST(GREATEST(COALESCE(p_limit, 12), 1), 48) AS page_size,
      NULLIF(trim(p_query), '') AS query_text
  ), localized AS (
    SELECT
      p.id, p.slug, p.item_type, p.year, p.featured, p.sort_order, p.published_at,
      COALESCE(pt_requested.title, pt_vi.title, p.title) AS title,
      COALESCE(pt_requested.subtitle, pt_vi.subtitle, p.subtitle) AS subtitle,
      COALESCE(pt_requested.summary, pt_vi.summary, p.summary) AS summary,
      g.id AS group_id,
      g.slug AS group_slug,
      COALESCE(gt_requested.name, gt_vi.name, g.name) AS group_name,
      COALESCE(gt_requested.description, gt_vi.description, g.description) AS group_description,
      m.id AS cover_asset_id,
      m.width AS cover_width,
      m.height AS cover_height,
      COALESCE(mat_requested.alt_text, mat_vi.alt_text, m.alt_text, '') AS cover_alt,
      (params.locale = 'en' AND pt_requested.project_id IS NULL) AS project_fallback,
      (params.locale = 'en' AND g.id IS NOT NULL AND gt_requested.group_id IS NULL) AS group_fallback,
      (params.locale = 'en' AND m.id IS NOT NULL AND mat_requested.asset_id IS NULL) AS media_fallback,
      ad.medium, ad.technique, ad.support, ad.width_cm, ad.height_cm,
      ad.series_name, ad.created_year, ad.orientation,
      params.locale
    FROM projects AS p
    CROSS JOIN params
    LEFT JOIN project_translations AS pt_requested
      ON pt_requested.project_id = p.id AND pt_requested.locale = params.locale
    LEFT JOIN project_translations AS pt_vi
      ON pt_vi.project_id = p.id AND pt_vi.locale = 'vi'
    LEFT JOIN project_groups AS g ON g.id = p.group_id
    LEFT JOIN project_group_translations AS gt_requested
      ON gt_requested.group_id = g.id AND gt_requested.locale = params.locale
    LEFT JOIN project_group_translations AS gt_vi
      ON gt_vi.group_id = g.id AND gt_vi.locale = 'vi'
    LEFT JOIN media_assets AS m ON m.id = p.cover_asset_id
    LEFT JOIN media_asset_translations AS mat_requested
      ON mat_requested.asset_id = m.id AND mat_requested.locale = params.locale
    LEFT JOIN media_asset_translations AS mat_vi
      ON mat_vi.asset_id = m.id AND mat_vi.locale = 'vi'
    LEFT JOIN project_artwork_details AS ad ON ad.project_id = p.id
    WHERE p.status = 'published'
      AND p.published_at IS NOT NULL
      AND g.is_public IS DISTINCT FROM false
      AND (p_item_type IS NULL OR p.item_type = p_item_type)
      AND (p_group_slug IS NULL OR g.slug = p_group_slug)
      AND (p_featured IS NULL OR p.featured = p_featured)
  ), matching AS (
    SELECT localized.*,
      jsonb_build_object(
        'slug', slug,
        'title', title,
        'subtitle', subtitle,
        'summary', summary,
        'itemType', item_type,
        'group', CASE WHEN group_id IS NULL THEN NULL ELSE jsonb_build_object(
          'slug', group_slug,
          'name', group_name,
          'description', group_description
        ) END,
        'year', year,
        'featured', featured,
        'cover', CASE WHEN cover_asset_id IS NULL THEN NULL ELSE jsonb_build_object(
          'url', '/api/v1/media/' || cover_asset_id::TEXT,
          'alt', cover_alt,
          'width', cover_width,
          'height', cover_height
        ) END,
        'artwork', CASE WHEN item_type <> 'product' THEN NULL ELSE jsonb_build_object(
          'medium', medium,
          'technique', technique,
          'support', support,
          'widthCm', width_cm,
          'heightCm', height_cm,
          'seriesName', series_name,
          'createdYear', created_year,
          'orientation', orientation
        ) END,
        'locale', localized.locale,
        'contentLocale', CASE WHEN project_fallback OR group_fallback OR media_fallback THEN 'vi' ELSE localized.locale END,
        'fallbackUsed', project_fallback OR group_fallback OR media_fallback
      ) AS item
    FROM localized
    CROSS JOIN params
    WHERE params.query_text IS NULL OR position(
      lower(params.query_text) IN lower(concat_ws(' ', title, subtitle, summary, group_name,
        medium, technique, support, series_name))
    ) > 0
  ), paged AS (
    SELECT matching.*,
      row_number() OVER (ORDER BY featured DESC, sort_order ASC, published_at DESC, id ASC) AS row_num
    FROM matching
    WHERE p_after IS NULL
      OR featured < (p_after->>'featured')::BOOLEAN
      OR (featured = (p_after->>'featured')::BOOLEAN
        AND sort_order > (p_after->>'sortOrder')::INTEGER)
      OR (featured = (p_after->>'featured')::BOOLEAN
        AND sort_order = (p_after->>'sortOrder')::INTEGER
        AND published_at < (p_after->>'publishedAt')::TIMESTAMPTZ)
      OR (featured = (p_after->>'featured')::BOOLEAN
        AND sort_order = (p_after->>'sortOrder')::INTEGER
        AND published_at = (p_after->>'publishedAt')::TIMESTAMPTZ
        AND id > (p_after->>'id')::UUID)
  ), page AS (
    SELECT * FROM paged CROSS JOIN params WHERE row_num <= page_size + 1
  )
  SELECT jsonb_build_object(
    'data', COALESCE((SELECT jsonb_agg(page.item ORDER BY page.row_num) FROM page WHERE page.row_num <= params.page_size), '[]'::jsonb),
    'total', (SELECT COUNT(*) FROM matching),
    'hasMore', COALESCE((SELECT COUNT(*) > params.page_size FROM page), false),
    'next', (SELECT jsonb_build_object(
      'featured', featured,
      'sortOrder', sort_order,
      'publishedAt', published_at,
      'id', id
    ) FROM page WHERE page.row_num = params.page_size)
  )
  FROM params;
$$;

CREATE OR REPLACE FUNCTION public.portfolio_public_project_detail(
  p_slug TEXT,
  p_locale TEXT DEFAULT 'vi'
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  WITH params AS (
    SELECT CASE WHEN p_locale IN ('vi', 'en') THEN p_locale ELSE 'vi' END AS locale
  ), selected AS (
    SELECT p.*,
      COALESCE(pt_requested.title, pt_vi.title, p.title) AS localized_title,
      COALESCE(pt_requested.subtitle, pt_vi.subtitle, p.subtitle) AS localized_subtitle,
      COALESCE(pt_requested.summary, pt_vi.summary, p.summary) AS localized_summary,
      COALESCE(pt_requested.description, pt_vi.description, p.description) AS localized_description,
      COALESCE(pt_requested.challenge, pt_vi.challenge, p.challenge) AS localized_challenge,
      COALESCE(pt_requested.approach, pt_vi.approach, p.approach) AS localized_approach,
      COALESCE(pt_requested.outcome, pt_vi.outcome, p.outcome) AS localized_outcome,
      COALESCE(pt_requested.seo_title, pt_vi.seo_title, p.seo_title) AS localized_seo_title,
      COALESCE(pt_requested.seo_description, pt_vi.seo_description, p.seo_description) AS localized_seo_description,
      CASE WHEN params.locale = 'en' AND pt_requested.project_id IS NULL THEN 'vi' ELSE params.locale END AS content_locale,
      (params.locale = 'en' AND pt_requested.project_id IS NULL) AS project_fallback,
      g.slug AS group_slug,
      COALESCE(gt_requested.name, gt_vi.name, g.name) AS group_name,
      COALESCE(gt_requested.description, gt_vi.description, g.description) AS group_description,
      (params.locale = 'en' AND g.id IS NOT NULL AND gt_requested.group_id IS NULL) AS group_fallback,
      m.width AS cover_width, m.height AS cover_height,
      COALESCE(mat_requested.alt_text, mat_vi.alt_text, m.alt_text, '') AS cover_alt,
      (params.locale = 'en' AND m.id IS NOT NULL AND mat_requested.asset_id IS NULL) AS cover_fallback,
      ad.medium, ad.technique, ad.support, ad.width_cm, ad.height_cm,
      ad.series_name, ad.created_year, ad.orientation,
      params.locale
    FROM projects AS p
    CROSS JOIN params
    LEFT JOIN project_translations AS pt_requested
      ON pt_requested.project_id = p.id AND pt_requested.locale = params.locale
    LEFT JOIN project_translations AS pt_vi
      ON pt_vi.project_id = p.id AND pt_vi.locale = 'vi'
    LEFT JOIN project_groups AS g ON g.id = p.group_id
    LEFT JOIN project_group_translations AS gt_requested
      ON gt_requested.group_id = g.id AND gt_requested.locale = params.locale
    LEFT JOIN project_group_translations AS gt_vi
      ON gt_vi.group_id = g.id AND gt_vi.locale = 'vi'
    LEFT JOIN media_assets AS m ON m.id = p.cover_asset_id
    LEFT JOIN media_asset_translations AS mat_requested
      ON mat_requested.asset_id = m.id AND mat_requested.locale = params.locale
    LEFT JOIN media_asset_translations AS mat_vi
      ON mat_vi.asset_id = m.id AND mat_vi.locale = 'vi'
    LEFT JOIN project_artwork_details AS ad ON ad.project_id = p.id
    WHERE p.slug = p_slug AND p.status = 'published' AND p.published_at IS NOT NULL
      AND g.is_public IS DISTINCT FROM false
  )
  SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM selected) THEN NULL ELSE
    (SELECT jsonb_build_object(
      'slug', s.slug,
      'title', s.localized_title,
      'subtitle', s.localized_subtitle,
      'summary', s.localized_summary,
      'description', s.localized_description,
      'itemType', s.item_type,
      'group', CASE WHEN s.group_id IS NULL THEN NULL ELSE jsonb_build_object(
        'slug', s.group_slug, 'name', s.group_name, 'description', s.group_description
      ) END,
      'year', s.year,
      'role', s.role,
      'challenge', s.localized_challenge,
      'approach', s.localized_approach,
      'outcome', s.localized_outcome,
      'projectUrl', s.project_url,
      'repositoryUrl', s.repository_url,
      'seoTitle', s.localized_seo_title,
      'seoDescription', s.localized_seo_description,
      'featured', s.featured,
      'cover', CASE WHEN s.cover_asset_id IS NULL THEN NULL ELSE jsonb_build_object(
        'url', '/api/v1/media/' || s.cover_asset_id::TEXT,
        'alt', s.cover_alt,
        'width', s.cover_width,
        'height', s.cover_height,
        'fallbackUsed', s.cover_fallback
      ) END,
      'media', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'url', '/api/v1/media/' || ma.id::TEXT,
          'alt', COALESCE(mat_r.alt_text, mat_vi.alt_text, ma.alt_text, ''),
          'caption', COALESCE(pmt_r.caption, pmt_vi.caption, pm.caption),
          'width', ma.width,
          'height', ma.height,
          'sortOrder', pm.sort_order,
          'fallbackUsed', (s.locale = 'en' AND (mat_r.asset_id IS NULL OR pmt_r.project_id IS NULL))
        ) ORDER BY pm.sort_order, pm.asset_id)
        FROM project_media AS pm
        JOIN media_assets AS ma ON ma.id = pm.asset_id
        LEFT JOIN media_asset_translations AS mat_r
          ON mat_r.asset_id = ma.id AND mat_r.locale = s.locale
        LEFT JOIN media_asset_translations AS mat_vi
          ON mat_vi.asset_id = ma.id AND mat_vi.locale = 'vi'
        LEFT JOIN project_media_translations AS pmt_r
          ON pmt_r.project_id = pm.project_id AND pmt_r.asset_id = pm.asset_id AND pmt_r.locale = s.locale
        LEFT JOIN project_media_translations AS pmt_vi
          ON pmt_vi.project_id = pm.project_id AND pmt_vi.asset_id = pm.asset_id AND pmt_vi.locale = 'vi'
        WHERE pm.project_id = s.id
      ), '[]'::jsonb),
      'skills', COALESCE((
        SELECT jsonb_agg(sk.name ORDER BY sk.sort_order, sk.name)
        FROM project_skills AS ps JOIN skills AS sk ON sk.id = ps.skill_id
        WHERE ps.project_id = s.id AND sk.is_public
      ), '[]'::jsonb),
      'artwork', CASE WHEN s.item_type <> 'product' THEN NULL ELSE jsonb_build_object(
        'medium', s.medium,
        'technique', s.technique,
        'support', s.support,
        'widthCm', s.width_cm,
        'heightCm', s.height_cm,
        'seriesName', s.series_name,
        'createdYear', s.created_year,
        'orientation', s.orientation
      ) END,
      'locale', s.locale,
      'contentLocale', CASE WHEN s.project_fallback OR s.group_fallback OR s.cover_fallback
        OR (s.locale = 'en' AND EXISTS (
          SELECT 1 FROM project_media AS pm
          LEFT JOIN media_asset_translations AS mat
            ON mat.asset_id = pm.asset_id AND mat.locale = 'en'
          LEFT JOIN project_media_translations AS pmt
            ON pmt.project_id = pm.project_id AND pmt.asset_id = pm.asset_id AND pmt.locale = 'en'
          WHERE pm.project_id = s.id AND (mat.asset_id IS NULL OR pmt.project_id IS NULL)
        )) THEN 'vi' ELSE s.locale END,
      'fallbackUsed', s.project_fallback OR s.group_fallback OR s.cover_fallback
        OR (s.locale = 'en' AND EXISTS (
          SELECT 1 FROM project_media AS pm
          LEFT JOIN media_asset_translations AS mat
            ON mat.asset_id = pm.asset_id AND mat.locale = 'en'
          LEFT JOIN project_media_translations AS pmt
            ON pmt.project_id = pm.project_id AND pmt.asset_id = pm.asset_id AND pmt.locale = 'en'
          WHERE pm.project_id = s.id AND (mat.asset_id IS NULL OR pmt.project_id IS NULL)
        ))
    ) FROM selected AS s)
  END;
$$;

CREATE OR REPLACE FUNCTION public.portfolio_admin_save_project(
  p_project JSONB,
  p_project_id UUID DEFAULT NULL,
  p_expected_updated_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_id UUID;
  v_current projects%ROWTYPE;
  v_vi JSONB := COALESCE(p_project->'translations'->'vi', '{}'::jsonb);
  v_en JSONB := p_project->'translations'->'en';
  v_artwork JSONB := COALESCE(p_project->'artwork', '{}'::jsonb);
  v_skill JSONB;
  v_updated_at TIMESTAMPTZ;
BEGIN
  IF jsonb_typeof(p_project) <> 'object' OR jsonb_typeof(p_project->'translations') <> 'object' THEN
    RAISE EXCEPTION 'INVALID_PROJECT_PAYLOAD' USING ERRCODE = '22023';
  END IF;
  IF NULLIF(trim(v_vi->>'title'), '') IS NULL THEN
    RAISE EXCEPTION 'TITLE_REQUIRED' USING ERRCODE = '23514';
  END IF;

  IF p_project_id IS NULL THEN
    INSERT INTO projects (
      slug, title, subtitle, summary, description, challenge, approach, outcome,
      client_name, role, year, project_url, repository_url, cover_asset_id,
      seo_title, seo_description, status, featured, sort_order, published_at,
      group_id, item_type
    ) VALUES (
      p_project->>'slug', v_vi->>'title', v_vi->>'subtitle', COALESCE(v_vi->>'summary', ''),
      COALESCE(v_vi->>'description', ''), COALESCE(v_vi->>'challenge', ''),
      COALESCE(v_vi->>'approach', ''), COALESCE(v_vi->>'outcome', ''),
      p_project->>'clientName', p_project->>'role', NULLIF(p_project->>'year', '')::SMALLINT,
      p_project->>'projectUrl', p_project->>'repositoryUrl', NULLIF(p_project->>'coverAssetId', '')::UUID,
      v_vi->>'seoTitle', v_vi->>'seoDescription', 'draft',
      COALESCE((p_project->>'featured')::BOOLEAN, false), COALESCE((p_project->>'sortOrder')::INTEGER, 0), NULL,
      NULLIF(p_project->>'groupId', '')::UUID, COALESCE(p_project->>'itemType', 'project')
    ) RETURNING id, updated_at INTO v_id, v_updated_at;
  ELSE
    SELECT * INTO v_current FROM projects WHERE id = p_project_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'PROJECT_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
    IF p_expected_updated_at IS NULL OR v_current.updated_at IS DISTINCT FROM p_expected_updated_at THEN
      RAISE EXCEPTION 'STALE_WRITE' USING ERRCODE = '40001';
    END IF;

    UPDATE projects SET
      slug = p_project->>'slug', title = v_vi->>'title', subtitle = v_vi->>'subtitle',
      summary = COALESCE(v_vi->>'summary', ''), description = COALESCE(v_vi->>'description', ''),
      challenge = COALESCE(v_vi->>'challenge', ''), approach = COALESCE(v_vi->>'approach', ''),
      outcome = COALESCE(v_vi->>'outcome', ''), client_name = p_project->>'clientName',
      role = p_project->>'role', year = NULLIF(p_project->>'year', '')::SMALLINT,
      project_url = p_project->>'projectUrl', repository_url = p_project->>'repositoryUrl',
      cover_asset_id = NULLIF(p_project->>'coverAssetId', '')::UUID,
      seo_title = v_vi->>'seoTitle', seo_description = v_vi->>'seoDescription',
      featured = COALESCE((p_project->>'featured')::BOOLEAN, false),
      sort_order = COALESCE((p_project->>'sortOrder')::INTEGER, 0),
      group_id = NULLIF(p_project->>'groupId', '')::UUID,
      item_type = COALESCE(p_project->>'itemType', 'project'),
      updated_at = now()
    WHERE id = p_project_id RETURNING id, updated_at INTO v_id, v_updated_at;
  END IF;

  INSERT INTO project_translations (
    project_id, locale, title, subtitle, summary, description, challenge,
    approach, outcome, seo_title, seo_description, updated_at
  ) VALUES (
    v_id, 'vi', v_vi->>'title', v_vi->>'subtitle', COALESCE(v_vi->>'summary', ''),
    COALESCE(v_vi->>'description', ''), COALESCE(v_vi->>'challenge', ''),
    COALESCE(v_vi->>'approach', ''), COALESCE(v_vi->>'outcome', ''),
    v_vi->>'seoTitle', v_vi->>'seoDescription', now()
  ) ON CONFLICT (project_id, locale) DO UPDATE SET
    title = EXCLUDED.title, subtitle = EXCLUDED.subtitle, summary = EXCLUDED.summary,
    description = EXCLUDED.description, challenge = EXCLUDED.challenge,
    approach = EXCLUDED.approach, outcome = EXCLUDED.outcome,
    seo_title = EXCLUDED.seo_title, seo_description = EXCLUDED.seo_description,
    updated_at = now();

  IF p_project->'translations' ? 'en' THEN
    IF v_en IS NULL OR v_en = 'null'::jsonb THEN
      DELETE FROM project_translations WHERE project_id = v_id AND locale = 'en';
    ELSE
      INSERT INTO project_translations (
        project_id, locale, title, subtitle, summary, description, challenge,
        approach, outcome, seo_title, seo_description, updated_at
      ) VALUES (
        v_id, 'en', v_en->>'title', v_en->>'subtitle', COALESCE(v_en->>'summary', ''),
        COALESCE(v_en->>'description', ''), COALESCE(v_en->>'challenge', ''),
        COALESCE(v_en->>'approach', ''), COALESCE(v_en->>'outcome', ''),
        v_en->>'seoTitle', v_en->>'seoDescription', now()
      ) ON CONFLICT (project_id, locale) DO UPDATE SET
        title = EXCLUDED.title, subtitle = EXCLUDED.subtitle, summary = EXCLUDED.summary,
        description = EXCLUDED.description, challenge = EXCLUDED.challenge,
        approach = EXCLUDED.approach, outcome = EXCLUDED.outcome,
        seo_title = EXCLUDED.seo_title, seo_description = EXCLUDED.seo_description,
        updated_at = now();
    END IF;
  END IF;

  IF COALESCE(p_project->>'itemType', 'project') = 'product' THEN
    INSERT INTO project_artwork_details (
      project_id, medium, technique, support, width_cm, height_cm,
      series_name, created_year, orientation, rights_note, updated_at
    ) VALUES (
      v_id, v_artwork->>'medium', v_artwork->>'technique', v_artwork->>'support',
      NULLIF(v_artwork->>'widthCm', '')::NUMERIC, NULLIF(v_artwork->>'heightCm', '')::NUMERIC,
      v_artwork->>'seriesName', NULLIF(v_artwork->>'createdYear', '')::SMALLINT,
      v_artwork->>'orientation', v_artwork->>'rightsNote', now()
    ) ON CONFLICT (project_id) DO UPDATE SET
      medium = EXCLUDED.medium, technique = EXCLUDED.technique, support = EXCLUDED.support,
      width_cm = EXCLUDED.width_cm, height_cm = EXCLUDED.height_cm,
      series_name = EXCLUDED.series_name, created_year = EXCLUDED.created_year,
      orientation = EXCLUDED.orientation, rights_note = EXCLUDED.rights_note,
      updated_at = now();
  ELSE
    DELETE FROM project_artwork_details WHERE project_id = v_id;
  END IF;

  DELETE FROM project_skills WHERE project_id = v_id;
  IF jsonb_typeof(p_project->'skills') = 'array' THEN
    FOR v_skill IN SELECT entry.item FROM jsonb_array_elements(p_project->'skills') AS entry(item) LOOP
      INSERT INTO project_skills (project_id, skill_id)
      VALUES (v_id, (v_skill #>> '{}')::UUID);
    END LOOP;
  END IF;

  RETURN jsonb_build_object('id', v_id, 'updatedAt', v_updated_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.portfolio_admin_replace_project_media(
  p_project_id UUID,
  p_items JSONB,
  p_cover_asset_id UUID,
  p_expected_updated_at TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_current projects%ROWTYPE;
  v_item JSONB;
  v_translation JSONB;
  v_locale TEXT;
BEGIN
  IF jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'MEDIA_LIST_INVALID' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_current FROM projects WHERE id = p_project_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PROJECT_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
  IF v_current.updated_at IS DISTINCT FROM p_expected_updated_at THEN
    RAISE EXCEPTION 'STALE_WRITE' USING ERRCODE = '40001';
  END IF;

  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) AS entry(item)
    WHERE NOT EXISTS (SELECT 1 FROM media_assets m WHERE m.id = (entry.item->>'assetId')::UUID)
  ) THEN RAISE EXCEPTION 'MEDIA_NOT_FOUND' USING ERRCODE = '23503'; END IF;
  IF p_cover_asset_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) AS entry(item)
    WHERE (entry.item->>'assetId')::UUID = p_cover_asset_id
  ) THEN RAISE EXCEPTION 'COVER_MUST_BE_IN_GALLERY' USING ERRCODE = '23514'; END IF;

  DELETE FROM project_media WHERE project_id = p_project_id;
  FOR v_item IN SELECT entry.item FROM jsonb_array_elements(p_items) AS entry(item) LOOP
    INSERT INTO project_media (project_id, asset_id, caption, sort_order)
    VALUES (p_project_id, (v_item->>'assetId')::UUID,
      v_item->'translations'->'vi'->>'caption',
      COALESCE((v_item->>'sortOrder')::INTEGER, 0));

    FOR v_locale IN SELECT jsonb_object_keys(COALESCE(v_item->'translations', '{}'::jsonb)) LOOP
      v_translation := v_item->'translations'->v_locale;
      IF v_locale IN ('vi', 'en') AND jsonb_typeof(v_translation) = 'object' THEN
        INSERT INTO project_media_translations (project_id, asset_id, locale, caption, updated_at)
        VALUES (p_project_id, (v_item->>'assetId')::UUID, v_locale,
          v_translation->>'caption', now());
      END IF;
    END LOOP;
  END LOOP;

  UPDATE projects SET cover_asset_id = p_cover_asset_id, updated_at = now()
  WHERE id = p_project_id RETURNING * INTO v_current;
  RETURN jsonb_build_object('id', v_current.id, 'updatedAt', v_current.updated_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.portfolio_admin_save_group(
  p_group JSONB,
  p_group_id UUID DEFAULT NULL,
  p_expected_updated_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_id UUID;
  v_current project_groups%ROWTYPE;
  v_vi JSONB := COALESCE(p_group->'translations'->'vi', '{}'::jsonb);
  v_en JSONB := p_group->'translations'->'en';
BEGIN
  IF jsonb_typeof(p_group) <> 'object' OR NULLIF(trim(v_vi->>'name'), '') IS NULL THEN
    RAISE EXCEPTION 'GROUP_NAME_REQUIRED' USING ERRCODE = '23514';
  END IF;
  IF p_group_id IS NULL THEN
    INSERT INTO project_groups (slug, name, description, sort_order, is_public)
    VALUES (p_group->>'slug', v_vi->>'name', COALESCE(v_vi->>'description', ''),
      COALESCE((p_group->>'sortOrder')::INTEGER, 0), COALESCE((p_group->>'isPublic')::BOOLEAN, true))
    RETURNING id INTO v_id;
  ELSE
    SELECT * INTO v_current FROM project_groups WHERE id = p_group_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'GROUP_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
    IF p_expected_updated_at IS NULL OR v_current.updated_at IS DISTINCT FROM p_expected_updated_at THEN
      RAISE EXCEPTION 'STALE_WRITE' USING ERRCODE = '40001';
    END IF;
    UPDATE project_groups SET slug = p_group->>'slug', name = v_vi->>'name',
      description = COALESCE(v_vi->>'description', ''),
      sort_order = COALESCE((p_group->>'sortOrder')::INTEGER, 0),
      is_public = COALESCE((p_group->>'isPublic')::BOOLEAN, true), updated_at = now()
    WHERE id = p_group_id RETURNING id INTO v_id;
  END IF;

  INSERT INTO project_group_translations (group_id, locale, name, description, updated_at)
  VALUES (v_id, 'vi', v_vi->>'name', COALESCE(v_vi->>'description', ''), now())
  ON CONFLICT (group_id, locale) DO UPDATE SET
    name = EXCLUDED.name, description = EXCLUDED.description, updated_at = now();

  IF p_group->'translations' ? 'en' THEN
    IF v_en IS NULL OR v_en = 'null'::jsonb THEN
      DELETE FROM project_group_translations WHERE group_id = v_id AND locale = 'en';
    ELSE
      INSERT INTO project_group_translations (group_id, locale, name, description, updated_at)
      VALUES (v_id, 'en', v_en->>'name', COALESCE(v_en->>'description', ''), now())
      ON CONFLICT (group_id, locale) DO UPDATE SET
        name = EXCLUDED.name, description = EXCLUDED.description, updated_at = now();
    END IF;
  END IF;
  RETURN jsonb_build_object('id', v_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.portfolio_admin_delete_group(p_group_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM projects WHERE group_id = p_group_id) THEN
    RAISE EXCEPTION 'GROUP_IN_USE' USING ERRCODE = '23503';
  END IF;
  DELETE FROM project_groups WHERE id = p_group_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'GROUP_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.portfolio_admin_approve_artwork_rights(
  p_project_id UUID,
  p_status TEXT,
  p_note TEXT,
  p_admin_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_details project_artwork_details%ROWTYPE;
BEGIN
  IF p_status NOT IN ('approved', 'unverified') THEN
    RAISE EXCEPTION 'RIGHTS_STATUS_INVALID' USING ERRCODE = '22023';
  END IF;
  IF p_status = 'unverified' AND EXISTS (
    SELECT 1 FROM projects WHERE id = p_project_id AND status = 'published'
  ) THEN RAISE EXCEPTION 'UNPUBLISH_BEFORE_REVOKING_RIGHTS' USING ERRCODE = '23514'; END IF;

  UPDATE project_artwork_details SET
    rights_status = p_status,
    rights_note = p_note,
    rights_approved_by = CASE WHEN p_status = 'approved' THEN p_admin_user_id ELSE NULL END,
    rights_approved_at = CASE WHEN p_status = 'approved' THEN now() ELSE NULL END,
    updated_at = now()
  WHERE project_id = p_project_id RETURNING * INTO v_details;
  IF NOT FOUND THEN RAISE EXCEPTION 'ARTWORK_DETAILS_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
  RETURN jsonb_build_object(
    'rightsStatus', v_details.rights_status,
    'rightsNote', v_details.rights_note,
    'rightsApprovedBy', v_details.rights_approved_by,
    'rightsApprovedAt', v_details.rights_approved_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.portfolio_admin_publish_project(p_project_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_project projects%ROWTYPE;
  v_artwork project_artwork_details%ROWTYPE;
BEGIN
  SELECT * INTO v_project FROM projects WHERE id = p_project_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PROJECT_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
  IF NULLIF(trim(v_project.title), '') IS NULL OR NULLIF(trim(v_project.summary), '') IS NULL
    OR v_project.group_id IS NULL OR NOT EXISTS (
      SELECT 1 FROM project_groups WHERE id = v_project.group_id AND is_public
    ) THEN RAISE EXCEPTION 'PROJECT_CONTENT_INCOMPLETE' USING ERRCODE = '23514'; END IF;

  IF v_project.item_type = 'project' THEN
    IF NULLIF(trim(v_project.role), '') IS NULL OR NULLIF(trim(v_project.challenge), '') IS NULL
      OR NULLIF(trim(v_project.approach), '') IS NULL OR NULLIF(trim(v_project.outcome), '') IS NULL THEN
      RAISE EXCEPTION 'CASE_STUDY_INCOMPLETE' USING ERRCODE = '23514';
    END IF;
  ELSE
    SELECT * INTO v_artwork FROM project_artwork_details WHERE project_id = p_project_id;
    IF NOT FOUND OR v_artwork.rights_status <> 'approved' THEN
      RAISE EXCEPTION 'ARTWORK_RIGHTS_NOT_APPROVED' USING ERRCODE = '23514';
    END IF;
    IF v_project.cover_asset_id IS NULL OR NOT EXISTS (
      SELECT 1 FROM media_assets WHERE id = v_project.cover_asset_id
        AND NULLIF(trim(alt_text), '') IS NOT NULL
    ) THEN RAISE EXCEPTION 'ARTWORK_IMAGE_ALT_REQUIRED' USING ERRCODE = '23514'; END IF;
  END IF;

  UPDATE projects SET status = 'published', published_at = COALESCE(published_at, now()), updated_at = now()
  WHERE id = p_project_id RETURNING * INTO v_project;
  RETURN jsonb_build_object('id', v_project.id, 'status', v_project.status, 'publishedAt', v_project.published_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.portfolio_admin_unpublish_project(p_project_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_project projects%ROWTYPE;
BEGIN
  UPDATE projects SET status = 'draft', published_at = NULL, updated_at = now()
  WHERE id = p_project_id RETURNING * INTO v_project;
  IF NOT FOUND THEN RAISE EXCEPTION 'PROJECT_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
  RETURN jsonb_build_object('id', v_project.id, 'status', v_project.status);
END;
$$;

CREATE OR REPLACE FUNCTION public.portfolio_admin_archive_project(p_project_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_project projects%ROWTYPE;
BEGIN
  UPDATE projects SET status = 'archived', published_at = NULL, updated_at = now()
  WHERE id = p_project_id RETURNING * INTO v_project;
  IF NOT FOUND THEN RAISE EXCEPTION 'PROJECT_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
  RETURN jsonb_build_object('id', v_project.id, 'status', v_project.status);
END;
$$;

CREATE OR REPLACE FUNCTION public.portfolio_admin_complete_upload(
  p_upload_id UUID,
  p_mime_type TEXT,
  p_byte_size BIGINT,
  p_width INTEGER,
  p_height INTEGER,
  p_sha256 TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_intent media_upload_intents%ROWTYPE;
  v_asset_id UUID;
BEGIN
  SELECT * INTO v_intent FROM media_upload_intents WHERE id = p_upload_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'UPLOAD_INTENT_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
  IF v_intent.completed_asset_id IS NOT NULL THEN
    RETURN jsonb_build_object('assetId', v_intent.completed_asset_id, 'completed', true);
  END IF;
  IF v_intent.expires_at <= now() THEN RAISE EXCEPTION 'UPLOAD_INTENT_EXPIRED' USING ERRCODE = '22023'; END IF;
  IF p_mime_type <> v_intent.expected_mime_type OR p_byte_size <> v_intent.expected_byte_size
    OR p_byte_size > 15728640 OR p_width <= 0 OR p_height <= 0
    OR p_sha256 !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'UPLOAD_METADATA_MISMATCH' USING ERRCODE = '23514';
  END IF;

  INSERT INTO media_assets (storage_key, mime_type, byte_size, width, height, alt_text, sha256)
  VALUES (v_intent.object_key, p_mime_type, p_byte_size, p_width, p_height, v_intent.alt_text, p_sha256)
  RETURNING id INTO v_asset_id;

  INSERT INTO media_asset_translations (asset_id, locale, alt_text)
  VALUES (v_asset_id, 'vi', v_intent.alt_text);

  UPDATE media_upload_intents SET completed_asset_id = v_asset_id, completed_at = now()
  WHERE id = p_upload_id;
  RETURN jsonb_build_object('assetId', v_asset_id, 'completed', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.portfolio_admin_update_media_alt(
  p_asset_id UUID,
  p_translations JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_vi JSONB := p_translations->'vi';
  v_en JSONB := p_translations->'en';
  v_asset media_assets%ROWTYPE;
BEGIN
  IF jsonb_typeof(p_translations) <> 'object'
    OR NULLIF(trim(v_vi->>'altText'), '') IS NULL
    OR length(v_vi->>'altText') > 300 THEN
    RAISE EXCEPTION 'VI_ALT_TEXT_REQUIRED' USING ERRCODE = '23514';
  END IF;
  IF v_en IS NOT NULL AND v_en <> 'null'::jsonb
    AND (NULLIF(trim(v_en->>'altText'), '') IS NULL OR length(v_en->>'altText') > 300) THEN
    RAISE EXCEPTION 'EN_ALT_TEXT_INVALID' USING ERRCODE = '23514';
  END IF;
  UPDATE media_assets SET alt_text = trim(v_vi->>'altText')
  WHERE id = p_asset_id RETURNING * INTO v_asset;
  IF NOT FOUND THEN RAISE EXCEPTION 'MEDIA_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;

  INSERT INTO media_asset_translations (asset_id, locale, alt_text, updated_at)
  VALUES (p_asset_id, 'vi', trim(v_vi->>'altText'), now())
  ON CONFLICT (asset_id, locale) DO UPDATE SET alt_text = EXCLUDED.alt_text, updated_at = now();
  IF v_en IS NULL OR v_en = 'null'::jsonb THEN
    DELETE FROM media_asset_translations WHERE asset_id = p_asset_id AND locale = 'en';
  ELSE
    INSERT INTO media_asset_translations (asset_id, locale, alt_text, updated_at)
    VALUES (p_asset_id, 'en', trim(v_en->>'altText'), now())
    ON CONFLICT (asset_id, locale) DO UPDATE SET alt_text = EXCLUDED.alt_text, updated_at = now();
  END IF;
  RETURN jsonb_build_object('assetId', v_asset.id, 'translations', p_translations);
END;
$$;

REVOKE ALL ON FUNCTION public.portfolio_public_project_groups(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portfolio_public_projects(TEXT, TEXT, TEXT, TEXT, BOOLEAN, INTEGER, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portfolio_public_project_detail(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portfolio_admin_save_project(JSONB, UUID, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portfolio_admin_replace_project_media(UUID, JSONB, UUID, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portfolio_admin_save_group(JSONB, UUID, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portfolio_admin_delete_group(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portfolio_admin_approve_artwork_rights(UUID, TEXT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portfolio_admin_publish_project(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portfolio_admin_unpublish_project(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portfolio_admin_archive_project(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portfolio_admin_complete_upload(UUID, TEXT, BIGINT, INTEGER, INTEGER, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portfolio_admin_update_media_alt(UUID, JSONB) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.portfolio_public_project_groups(TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.portfolio_public_projects(TEXT, TEXT, TEXT, TEXT, BOOLEAN, INTEGER, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.portfolio_public_project_detail(TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.portfolio_admin_save_project(JSONB, UUID, TIMESTAMPTZ) TO service_role;
GRANT EXECUTE ON FUNCTION public.portfolio_admin_replace_project_media(UUID, JSONB, UUID, TIMESTAMPTZ) TO service_role;
GRANT EXECUTE ON FUNCTION public.portfolio_admin_save_group(JSONB, UUID, TIMESTAMPTZ) TO service_role;
GRANT EXECUTE ON FUNCTION public.portfolio_admin_delete_group(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.portfolio_admin_approve_artwork_rights(UUID, TEXT, TEXT, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.portfolio_admin_publish_project(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.portfolio_admin_unpublish_project(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.portfolio_admin_archive_project(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.portfolio_admin_complete_upload(UUID, TEXT, BIGINT, INTEGER, INTEGER, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.portfolio_admin_update_media_alt(UUID, JSONB) TO service_role;

COMMIT;
