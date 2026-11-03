-- Add the admin-managed certificates library (certificate / degree / award gallery).
-- Records reference existing media assets in the private bucket; the public gallery
-- is served through server-side APIs only. Forward-only; do not edit applied migrations.
BEGIN;

CREATE TABLE public.portfolio_certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label VARCHAR(180) NOT NULL CHECK (length(trim(label)) > 0 AND length(label) <= 180),
  certificate_type TEXT NOT NULL CHECK (certificate_type IN ('certificate', 'degree', 'award')),
  image_asset_id UUID NOT NULL REFERENCES public.media_assets(id) ON DELETE RESTRICT,
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT portfolio_certificates_published_state_check
    CHECK ((status = 'published') = (published_at IS NOT NULL))
);

CREATE INDEX portfolio_certificates_image_asset_idx
  ON public.portfolio_certificates (image_asset_id);

CREATE INDEX portfolio_certificates_public_list_idx
  ON public.portfolio_certificates (sort_order, id)
  WHERE status = 'published' AND published_at IS NOT NULL;

ALTER TABLE public.portfolio_certificates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.portfolio_certificates FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.portfolio_certificates TO service_role;

COMMENT ON TABLE public.portfolio_certificates IS 'Certificate, degree and award gallery managed through the authenticated admin API; public rendering reads published rows via server code.';
COMMENT ON COLUMN public.portfolio_certificates.label IS 'Internal short name used by admins to find the record; never exposed publicly.';
COMMENT ON COLUMN public.portfolio_certificates.certificate_type IS 'Admin-facing category: certificate, degree or award.';
COMMENT ON COLUMN public.portfolio_certificates.image_asset_id IS 'Completed media asset shown by the public gallery; RESTRICT prevents accidental media deletion.';
COMMENT ON COLUMN public.portfolio_certificates.status IS 'Lifecycle state: draft, published or archived; published rows must carry published_at.';
COMMENT ON COLUMN public.portfolio_certificates.published_at IS 'Set server-side when publishing, cleared when unpublishing or archiving; never accepted from clients.';

COMMIT;
