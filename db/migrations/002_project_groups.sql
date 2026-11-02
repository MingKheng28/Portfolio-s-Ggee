-- Organize portfolio items into folder-like groups and distinguish projects from products.
-- Existing project rows remain valid: group_id is nullable and item_type defaults to 'project'.
BEGIN;

CREATE TABLE project_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(120) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name VARCHAR(160) NOT NULL CHECK (length(trim(name)) > 0),
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE projects
  ADD COLUMN group_id UUID,
  ADD COLUMN item_type VARCHAR(12) NOT NULL DEFAULT 'project',
  ADD CONSTRAINT projects_group_id_fk
    FOREIGN KEY (group_id) REFERENCES project_groups(id) ON DELETE SET NULL,
  ADD CONSTRAINT projects_item_type_check
    CHECK (item_type IN ('project', 'product'));

CREATE INDEX project_groups_public_order_idx
  ON project_groups (sort_order, id)
  WHERE is_public;

CREATE INDEX projects_public_group_order_idx
  ON projects (group_id, featured DESC, sort_order, published_at DESC, id)
  WHERE status = 'published';

ALTER TABLE project_groups ENABLE ROW LEVEL SECURITY;

COMMIT;

-- Manual rollback, if this migration must be reverted:
-- BEGIN;
-- DROP INDEX projects_public_group_order_idx;
-- DROP INDEX project_groups_public_order_idx;
-- ALTER TABLE projects
--   DROP CONSTRAINT projects_group_id_fk,
--   DROP CONSTRAINT projects_item_type_check,
--   DROP COLUMN group_id,
--   DROP COLUMN item_type;
-- DROP TABLE project_groups;
-- COMMIT;
