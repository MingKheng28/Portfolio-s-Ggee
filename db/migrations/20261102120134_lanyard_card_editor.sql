-- Store the single public portfolio badge card as structured content.
BEGIN;

CREATE TABLE portfolio_lanyard (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  institution_name VARCHAR(120) NOT NULL DEFAULT 'VAN LANG UNIVERSITY' CHECK (length(institution_name) <= 120),
  card_label VARCHAR(80) NOT NULL DEFAULT 'STUDENT CARD' CHECK (length(card_label) <= 80),
  holder_name VARCHAR(120) NOT NULL DEFAULT '' CHECK (length(holder_name) <= 120),
  faculty_name VARCHAR(120) NOT NULL DEFAULT '' CHECK (length(faculty_name) <= 120),
  program_name VARCHAR(120) NOT NULL DEFAULT '' CHECK (length(program_name) <= 120),
  student_code VARCHAR(40) NOT NULL DEFAULT '' CHECK (length(student_code) <= 40),
  academic_year VARCHAR(30) NOT NULL DEFAULT '' CHECK (length(academic_year) <= 30),
  portrait_asset_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  logo_asset_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX portfolio_lanyard_portrait_asset_idx
  ON portfolio_lanyard (portrait_asset_id) WHERE portrait_asset_id IS NOT NULL;
CREATE INDEX portfolio_lanyard_logo_asset_idx
  ON portfolio_lanyard (logo_asset_id) WHERE logo_asset_id IS NOT NULL;

ALTER TABLE portfolio_lanyard ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE portfolio_lanyard FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE portfolio_lanyard TO service_role;

INSERT INTO portfolio_lanyard (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

COMMENT ON TABLE portfolio_lanyard IS 'Single public portfolio lanyard card, edited through the authenticated admin API.';

COMMIT;
