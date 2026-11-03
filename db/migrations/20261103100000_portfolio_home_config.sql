-- Admin-managed Home story flow configuration: section order/visibility and the
-- public header navigation. Rows are seeded to match the Home page order that is
-- currently hard-coded in src/app/page.tsx. Forward-only; do not edit applied migrations.
BEGIN;

CREATE TABLE public.portfolio_home_sections (
  section_key TEXT PRIMARY KEY CHECK (
    section_key IN (
      'hero', 'about', 'projects', 'capabilities', 'services', 'process',
      'experience', 'certificates', 'faq', 'visual-interlude', 'contact'
    )
  ),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Default order mirrors the Home assembly before this migration existed.
-- hero stays first and contact stays last; the application clamps both on render.
INSERT INTO public.portfolio_home_sections (section_key, sort_order, is_enabled) VALUES
  ('hero', 0, TRUE),
  ('about', 1, TRUE),
  ('projects', 2, TRUE),
  ('capabilities', 3, TRUE),
  ('services', 4, TRUE),
  ('process', 5, TRUE),
  ('experience', 6, TRUE),
  ('certificates', 7, TRUE),
  ('faq', 8, TRUE),
  ('visual-interlude', 9, TRUE),
  ('contact', 10, TRUE);

CREATE TABLE public.portfolio_navigation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nav_key TEXT NOT NULL UNIQUE CHECK (nav_key ~ '^[a-z0-9-]{1,40}$'),
  label VARCHAR(60) NOT NULL CHECK (length(trim(label)) > 0 AND length(label) <= 60),
  target_type TEXT NOT NULL CHECK (target_type IN ('section', 'route')),
  target_value TEXT NOT NULL CHECK (length(target_value) > 0 AND length(target_value) <= 120),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seeded to the current hard-coded menu: Home, About, Work (project archive), Contact.
-- Section targets use the stable Home section key; the app maps it to the anchor id.
INSERT INTO public.portfolio_navigation_items (nav_key, label, target_type, target_value, sort_order, is_enabled) VALUES
  ('home', 'Home', 'section', 'hero', 0, TRUE),
  ('about', 'About', 'section', 'about', 1, TRUE),
  ('work', 'Work', 'route', '/projects', 2, TRUE),
  ('contact', 'Contact', 'section', 'contact', 3, TRUE);

ALTER TABLE public.portfolio_home_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_navigation_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.portfolio_home_sections FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.portfolio_navigation_items FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.portfolio_home_sections TO service_role;
GRANT ALL ON TABLE public.portfolio_navigation_items TO service_role;

COMMENT ON TABLE public.portfolio_home_sections IS 'Order and visibility of the Home story sections; keys are an application allowlist, the database only picks order and visibility.';
COMMENT ON TABLE public.portfolio_navigation_items IS 'Public header navigation managed through the authenticated admin API; targets are validated against an application allowlist before write.';
COMMENT ON COLUMN public.portfolio_navigation_items.target_type IS 'section anchors to the Home page; route points at an allowlisted internal path.';
COMMENT ON COLUMN public.portfolio_navigation_items.target_value IS 'Home section key (for example hero/about/contact) or allowlisted internal route.';

COMMIT;
