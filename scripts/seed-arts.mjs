#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";
import readline from "node:readline/promises";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = path.join(root, "db", "seeds", "arts.manifest.json");
const sourceDirectory = path.join(root, "docs", "arts");
const MAX_BYTES = 15 * 1024 * 1024;
const supportedMime = new Set(["image/jpeg", "image/png", "image/webp"]);

async function loadEnvFile(filePath) {
  try {
    const contents = await readFile(filePath, "utf8");
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!match || Object.hasOwn(process.env, match[1])) continue;
      let value = match[2];
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
      process.env[match[1]] = value;
    }
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
}

function dimensionsJpeg(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const frameMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  let offset = 2;
  while (offset + 4 < bytes.length) {
    if (bytes[offset] !== 0xff) { offset += 1; continue; }
    while (bytes[offset] === 0xff) offset += 1;
    const marker = bytes[offset++];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) continue;
    if (offset + 2 > bytes.length) return null;
    const size = bytes.readUInt16BE(offset);
    if (size < 2 || offset + size > bytes.length) return null;
    if (frameMarkers.has(marker)) return size >= 7 ? { width: bytes.readUInt16BE(offset + 5), height: bytes.readUInt16BE(offset + 3) } : null;
    offset += size;
  }
  return null;
}

function inspectImage(bytes) {
  if (bytes.length < 16 || bytes.length > MAX_BYTES) throw new Error("IMAGE_SIZE_INVALID");
  const jpeg = dimensionsJpeg(bytes);
  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  let dimensions = jpeg;
  let mimeType = jpeg ? "image/jpeg" : "";
  if (!dimensions && bytes.length >= 24 && bytes.subarray(0, 8).equals(pngSignature)) {
    mimeType = "image/png";
    dimensions = { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (!dimensions && bytes.length >= 25 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
    mimeType = "image/webp";
    const chunk = bytes.toString("ascii", 12, 16);
    if (chunk === "VP8X" && bytes.length >= 30) dimensions = { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3) };
    else if (chunk === "VP8 " && bytes.length >= 30 && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
      dimensions = { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
    } else if (chunk === "VP8L" && bytes[20] === 0x2f) {
      const b1 = bytes[21], b2 = bytes[22], b3 = bytes[23], b4 = bytes[24];
      dimensions = { width: 1 + (((b2 & 0x3f) << 8) | b1), height: 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6)) };
    }
  }
  if (!dimensions || !supportedMime.has(mimeType)) throw new Error("IMAGE_SIGNATURE_INVALID");
  if (!Number.isInteger(dimensions.width) || !Number.isInteger(dimensions.height) || dimensions.width < 1 || dimensions.height < 1
    || dimensions.width > 20_000 || dimensions.height > 20_000 || dimensions.width * dimensions.height > 120_000_000) {
    throw new Error("IMAGE_DIMENSIONS_INVALID");
  }
  return { mimeType, byteSize: bytes.length, ...dimensions, sha256: createHash("sha256").update(bytes).digest("hex") };
}

function safeError(error) {
  const code = typeof error?.code === "string" ? error.code : "SEED_FAILED";
  const safeCodes = new Set(["MANIFEST_INVALID", "IMAGE_SIZE_INVALID", "IMAGE_SIGNATURE_INVALID", "IMAGE_DIMENSIONS_INVALID", "SCHEMA_NOT_READY", "DATABASE_NOT_CONFIGURED", "STORAGE_UPLOAD_FAILED", "PROJECT_SLUG_CONFLICT", "SEED_SOURCE_CONFLICT"]);
  return safeCodes.has(code) ? code : "SEED_OPERATION_FAILED";
}

function invalidManifest() {
  throw Object.assign(new Error("The artwork manifest is invalid."), { code: "MANIFEST_INVALID" });
}

function validateManifest(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)
    || manifest.version !== 1 || manifest.sourceDirectory !== "docs/arts"
    || !Array.isArray(manifest.groups) || !manifest.groups.length
    || !Array.isArray(manifest.items) || !manifest.items.length) invalidManifest();
  if (manifest.policy?.itemType !== "product" || manifest.policy?.status !== "draft"
    || manifest.policy?.featured !== false || manifest.policy?.publishedAt !== null
    || manifest.policy?.rightsStatus !== "unverified" || manifest.policy?.englishTranslation !== null) invalidManifest();

  const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const groupSlugs = new Set();
  for (const group of manifest.groups) {
    if (!group || typeof group !== "object" || typeof group.slug !== "string"
      || !slugPattern.test(group.slug) || group.slug.length > 120
      || groupSlugs.has(group.slug) || !Number.isInteger(group.sortOrder)
      || group.sortOrder < 0 || group.sortOrder > 1_000_000
      || typeof group.translations?.vi?.name !== "string" || !group.translations.vi.name.trim()
      || group.translations.vi.name.length > 160
      || typeof group.translations.vi.description !== "string" || group.translations.vi.description.length > 3000
      || group.translations.en !== null) invalidManifest();
    groupSlugs.add(group.slug);
  }

  const sourcePaths = new Set();
  const sourceKeys = new Set();
  const projectSlugs = new Set();
  for (const item of manifest.items) {
    if (!item || typeof item !== "object" || typeof item.sourcePath !== "string"
      || path.basename(item.sourcePath) !== item.sourcePath || /[\\/]/.test(item.sourcePath)
      || sourcePaths.has(item.sourcePath) || item.sourceKey !== `docs/arts/${item.sourcePath}`
      || sourceKeys.has(item.sourceKey) || typeof item.projectSlug !== "string"
      || !slugPattern.test(item.projectSlug) || item.projectSlug.length > 120 || projectSlugs.has(item.projectSlug)
      || item.itemType !== "product" || !groupSlugs.has(item.groupSlug)
      || !/^[a-f0-9]{64}$/.test(item.sha256)
      || !supportedMime.has(item.expected?.mimeType)
      || !Number.isInteger(item.expected?.byteSize) || item.expected.byteSize < 1 || item.expected.byteSize > MAX_BYTES
      || !Number.isInteger(item.expected?.width) || item.expected.width < 1 || item.expected.width > 20_000
      || !Number.isInteger(item.expected?.height) || item.expected.height < 1 || item.expected.height > 20_000
      || item.expected.width * item.expected.height > 120_000_000
      || typeof item.translations?.vi?.title !== "string" || !item.translations.vi.title.trim() || item.translations.vi.title.length > 200
      || typeof item.translations.vi.summary !== "string" || !item.translations.vi.summary.trim() || item.translations.vi.summary.length > 5000
      || item.translations.en !== null || typeof item.altText !== "string" || !item.altText.trim() || item.altText.length > 300
      || !Array.isArray(item.reviewFlags) || !item.reviewFlags.includes("rights-unverified")
      || !item.artwork || typeof item.artwork !== "object" || Array.isArray(item.artwork)) invalidManifest();

    const orientation = item.expected.width === item.expected.height ? "square"
      : item.expected.width > item.expected.height ? "landscape" : "portrait";
    if (item.artwork.orientation !== orientation) invalidManifest();
    for (const key of ["medium", "technique", "support", "widthCm", "heightCm", "seriesName", "createdYear"]) {
      if (!Object.hasOwn(item.artwork, key) || item.artwork[key] !== null) invalidManifest();
    }
    sourcePaths.add(item.sourcePath);
    sourceKeys.add(item.sourceKey);
    projectSlugs.add(item.projectSlug);
  }
}

function projectRefFromUrl(value) {
  try {
    const url = new URL(value);
    if (["localhost", "127.0.0.1"].includes(url.hostname)) return "local";
    return url.hostname.split(".")[0];
  } catch { return null; }
}

function args() {
  const values = new Set(process.argv.slice(2));
  const targetValue = process.argv.slice(2).find((item) => item.startsWith("--confirm-target="));
  return {
    apply: values.has("--apply"),
    yes: values.has("--yes"),
    allowProduction: values.has("--allow-production"),
    confirmProduction: values.has("--confirm-production"),
    confirmTarget: targetValue?.slice("--confirm-target=".length) ?? null
  };
}

async function makeInventory(manifest) {
  const fileNames = (await readdir(sourceDirectory, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.(?:jpe?g|png|webp)$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  const expected = new Map(manifest.items.map((item) => [item.sourcePath, item]));
  const current = new Map();
  const unreadable = [];
  for (const name of fileNames) {
    try {
      const bytes = await readFile(path.join(sourceDirectory, name));
      current.set(name, { bytes, ...inspectImage(bytes) });
    } catch (error) {
      unreadable.push({ file: name, reason: safeError(error) });
    }
  }
  const missing = [...expected.keys()].filter((name) => !current.has(name));
  const newFiles = fileNames.filter((name) => !expected.has(name));
  const duplicateChecksums = new Map();
  for (const [name, image] of current) {
    const items = duplicateChecksums.get(image.sha256) ?? [];
    items.push(name);
    duplicateChecksums.set(image.sha256, items);
  }
  const duplicates = [...duplicateChecksums.entries()].filter(([, names]) => names.length > 1).map(([sha256, names]) => ({ sha256, files: names }));
  const changes = manifest.items.flatMap((item) => {
    const actual = current.get(item.sourcePath);
    if (!actual) return [];
    const differs = actual.sha256 !== item.sha256 || actual.mimeType !== item.expected.mimeType
      || actual.byteSize !== item.expected.byteSize || actual.width !== item.expected.width || actual.height !== item.expected.height;
    return differs ? [{ sourceKey: item.sourceKey, file: item.sourcePath, expectedSha256: item.sha256, actualSha256: actual.sha256, reason: "MANIFEST_CHECKSUM_OR_IMAGE_METADATA_CHANGED" }] : [];
  });
  const badSources = new Set([...missing, ...newFiles, ...unreadable.map((item) => item.file), ...changes.map((item) => item.file), ...duplicates.flatMap((item) => item.files)]);
  const items = manifest.items.map((item) => {
    const actual = current.get(item.sourcePath);
    const manifestError = !item.sourceKey || !item.projectSlug || !item.groupSlug || item.itemType !== "product"
      || !/^[a-f0-9]{64}$/.test(item.sha256) || typeof item.altText !== "string" || !item.translations?.vi?.title;
    return {
      sourceKey: item.sourceKey,
      projectSlug: item.projectSlug,
      groupSlug: item.groupSlug,
      status: manifestError ? "needs_review" : badSources.has(item.sourcePath) ? "needs_review" : "would_create",
      needsReview: manifestError || badSources.has(item.sourcePath) || (item.reviewFlags?.length ?? 0) > 0,
      reviewFlags: item.reviewFlags ?? [],
      actual: actual ? { mimeType: actual.mimeType, byteSize: actual.byteSize, width: actual.width, height: actual.height, sha256: actual.sha256 } : null
    };
  });
  return { fileNames, current, missing, newFiles, unreadable, duplicates, changes, items, badSources };
}

async function supabaseStorage(method, bucket, key, body, mimeType = "application/octet-stream") {
  const base = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "");
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw Object.assign(new Error("SUPABASE_SECRET_KEY is required."), { code: "STORAGE_UPLOAD_FAILED" });
  const pathPart = key.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(new URL(`/storage/v1/object/${encodeURIComponent(bucket)}/${pathPart}`, base), {
    method,
    headers: {
      apikey: serviceKey,
      ...(serviceKey.startsWith("sb_") ? {} : { Authorization: `Bearer ${serviceKey}` }),
      ...(body ? { "Content-Type": mimeType, "x-upsert": "false" } : {})
    },
    body,
    signal: AbortSignal.timeout(30_000)
  });
  return response;
}

async function ensureStorageObject(bucket, key, bytes, sha256, mimeType) {
  const response = await supabaseStorage("POST", bucket, key, bytes, mimeType);
  if (response.ok) return true;
  // Retry after an interrupted prior run only when the deterministic object is byte-identical.
  const existing = await supabaseStorage("GET", bucket, key);
  if (!existing.ok) throw Object.assign(new Error("Storage upload failed."), { code: "STORAGE_UPLOAD_FAILED" });
  const existingBytes = Buffer.from(await existing.arrayBuffer());
  if (createHash("sha256").update(existingBytes).digest("hex") !== sha256) {
    throw Object.assign(new Error("Storage object checksum mismatch."), { code: "SEED_SOURCE_CONFLICT" });
  }
  return false;
}

async function removeStorageObject(bucket, key) {
  await supabaseStorage("DELETE", bucket, key).catch(() => null);
}

function makePool() {
  if (!process.env.DATABASE_URL) throw Object.assign(new Error("DATABASE_URL is missing."), { code: "DATABASE_NOT_CONFIGURED" });
  const connectionUrl = new URL(process.env.DATABASE_URL);
  if (!connectionUrl.searchParams.has("sslmode")) connectionUrl.searchParams.set("sslmode", "require");
  connectionUrl.searchParams.set("uselibpqcompat", "true");
  return new Pool({ connectionString: connectionUrl.toString(), max: 2, connectionTimeoutMillis: 8000, query_timeout: 15000 });
}

async function preflight(pool, manifest, inventory) {
  const client = await pool.connect();
  try {
    const existing = new Map();
    const slugs = new Map();
    for (const item of manifest.items) {
      const { rows } = await client.query("SELECT source_sha256, project_id FROM artwork_seed_sources WHERE source_key = $1 OR source_path = $2 LIMIT 1", [item.sourceKey, item.sourcePath]);
      if (rows[0]) existing.set(item.sourceKey, rows[0]);
      else {
        const project = await client.query("SELECT id FROM projects WHERE slug = $1 LIMIT 1", [item.projectSlug]);
        if (project.rows[0]) slugs.set(item.projectSlug, project.rows[0].id);
      }
    }
    const groups = await client.query("SELECT slug FROM project_groups WHERE slug = ANY($1::text[])", [manifest.groups.map((group) => group.slug)]);
    const groupSlugs = new Set(groups.rows.map((row) => row.slug));
    const projectPlan = manifest.items.map((item) => {
      if (inventory.badSources.has(item.sourcePath)) return { sourceKey: item.sourceKey, slug: item.projectSlug, groupSlug: item.groupSlug, action: "needs_review", reason: "SOURCE_REQUIRES_REVIEW" };
      const row = existing.get(item.sourceKey);
      if (row) return row.source_sha256 === item.sha256
        ? { sourceKey: item.sourceKey, slug: item.projectSlug, groupSlug: item.groupSlug, action: "skip_existing" }
        : { sourceKey: item.sourceKey, slug: item.projectSlug, groupSlug: item.groupSlug, action: "needs_review", reason: "EXISTING_SOURCE_CHECKSUM_CHANGED" };
      if (slugs.has(item.projectSlug)) return { sourceKey: item.sourceKey, slug: item.projectSlug, groupSlug: item.groupSlug, action: "needs_review", reason: "PROJECT_SLUG_ALREADY_USED" };
      return { sourceKey: item.sourceKey, slug: item.projectSlug, groupSlug: item.groupSlug, action: "create_draft" };
    });
    return { projectPlan, groupsToCreate: manifest.groups.filter((group) => !groupSlugs.has(group.slug)).map((group) => group.slug) };
  } finally { client.release(); }
}

async function applySeed(pool, manifest, inventory, bucket) {
  const client = await pool.connect();
  const uploadedHere = [];
  const report = { created: 0, skipped: 0, needs_review: 0, failed: 0, items: [] };
  let activeItem = null;
  const createdItems = [];
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended('portfolio-arts-seed-v1', 0))");
    const groupIds = new Map();
    for (const group of manifest.groups) {
      const inserted = await client.query(`
        INSERT INTO project_groups (slug, name, description, sort_order, is_public)
        VALUES ($1, $2, $3, $4, true) ON CONFLICT (slug) DO NOTHING RETURNING id
      `, [group.slug, group.translations.vi.name, group.translations.vi.description, group.sortOrder]);
      const found = inserted.rows[0] ?? (await client.query("SELECT id FROM project_groups WHERE slug = $1", [group.slug])).rows[0];
      if (!found) throw Object.assign(new Error("Group write failed."), { code: "SEED_OPERATION_FAILED" });
      groupIds.set(group.slug, found.id);
      await client.query(`
        INSERT INTO project_group_translations (group_id, locale, name, description)
        VALUES ($1, 'vi', $2, $3) ON CONFLICT (group_id, locale) DO NOTHING
      `, [found.id, group.translations.vi.name, group.translations.vi.description]);
    }

    for (const item of manifest.items) {
      activeItem = item;
      if (inventory.badSources.has(item.sourcePath)) {
        report.needs_review++;
        report.items.push({ sourceKey: item.sourceKey, slug: item.projectSlug, groupSlug: item.groupSlug, status: "needs_review", reason: "SOURCE_REQUIRES_REVIEW" });
        continue;
      }
      try {
        const foundSource = await client.query("SELECT source_sha256, project_id FROM artwork_seed_sources WHERE source_key = $1 OR source_path = $2 FOR UPDATE", [item.sourceKey, item.sourcePath]);
        if (foundSource.rows[0]) {
          if (foundSource.rows[0].source_sha256 === item.sha256) {
            report.skipped++;
            report.items.push({ sourceKey: item.sourceKey, slug: item.projectSlug, groupSlug: item.groupSlug, status: "skipped" });
          } else {
            report.needs_review++;
            report.items.push({ sourceKey: item.sourceKey, slug: item.projectSlug, groupSlug: item.groupSlug, status: "needs_review", reason: "EXISTING_SOURCE_CHECKSUM_CHANGED" });
          }
          continue;
        }
        const occupiedSlug = await client.query("SELECT id FROM projects WHERE slug = $1 LIMIT 1", [item.projectSlug]);
        if (occupiedSlug.rows.length) {
          report.needs_review++;
          report.items.push({ sourceKey: item.sourceKey, slug: item.projectSlug, groupSlug: item.groupSlug, status: "needs_review", reason: "PROJECT_SLUG_ALREADY_USED" });
          continue;
        }

        const image = inventory.current.get(item.sourcePath);
        const storageKey = `arts/${item.projectSlug}/${item.sha256}.jpg`;
        const uploaded = await ensureStorageObject(bucket, storageKey, image.bytes, item.sha256, image.mimeType);
        if (uploaded) uploadedHere.push(storageKey);

        const existingAsset = await client.query("SELECT id, sha256 FROM media_assets WHERE storage_key = $1 LIMIT 1", [storageKey]);
        let assetId = existingAsset.rows[0]?.id;
        if (existingAsset.rows[0] && existingAsset.rows[0].sha256 !== item.sha256) throw Object.assign(new Error("Asset checksum conflict."), { code: "SEED_SOURCE_CONFLICT" });
        if (!assetId) {
          const asset = await client.query(`
            INSERT INTO media_assets (storage_key, mime_type, byte_size, width, height, alt_text, sha256)
            VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id
          `, [storageKey, image.mimeType, image.byteSize, image.width, image.height, item.altText, item.sha256]);
          assetId = asset.rows[0]?.id;
        }
        if (!assetId) throw Object.assign(new Error("Media metadata write failed."), { code: "SEED_OPERATION_FAILED" });
        await client.query("UPDATE media_assets SET alt_text = COALESCE(NULLIF(trim(alt_text), ''), $2) WHERE id = $1", [assetId, item.altText]);
        await client.query(`
          INSERT INTO media_asset_translations (asset_id, locale, alt_text) VALUES ($1, 'vi', $2)
          ON CONFLICT (asset_id, locale) DO NOTHING
        `, [assetId, item.altText]);

        const project = await client.query(`
          INSERT INTO projects (slug, title, summary, status, featured, sort_order, published_at, group_id, item_type, cover_asset_id)
          VALUES ($1, $2, $3, 'draft', false, $4, NULL, $5, 'product', $6) RETURNING id
        `, [item.projectSlug, item.translations.vi.title, item.translations.vi.summary, manifest.groups.find((group) => group.slug === item.groupSlug).sortOrder * 100 + report.created, groupIds.get(item.groupSlug), assetId]);
        const projectId = project.rows[0]?.id;
        if (!projectId) throw Object.assign(new Error("Project write failed."), { code: "SEED_OPERATION_FAILED" });
        await client.query(`
          INSERT INTO project_translations (project_id, locale, title, summary) VALUES ($1, 'vi', $2, $3)
          ON CONFLICT (project_id, locale) DO NOTHING
        `, [projectId, item.translations.vi.title, item.translations.vi.summary]);
        await client.query(`
          INSERT INTO project_artwork_details (project_id, medium, technique, support, width_cm, height_cm, series_name, created_year, orientation, rights_status)
          VALUES ($1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, $2, 'unverified')
        `, [projectId, item.artwork.orientation]);
        await client.query("INSERT INTO project_media (project_id, asset_id, caption, sort_order) VALUES ($1, $2, NULL, 0)", [projectId, assetId]);
        await client.query("INSERT INTO project_media_translations (project_id, asset_id, locale, caption) VALUES ($1, $2, 'vi', NULL)", [projectId, assetId]);
        await client.query(`
          INSERT INTO artwork_seed_sources (source_key, source_path, source_sha256, storage_key, project_id, asset_id, imported_at)
          VALUES ($1, $2, $3, $4, $5, $6, now())
        `, [item.sourceKey, item.sourcePath, item.sha256, storageKey, projectId, assetId]);
        report.created++;
        createdItems.push({ sourceKey: item.sourceKey, slug: item.projectSlug, groupSlug: item.groupSlug });
        const hasReview = (item.reviewFlags?.length ?? 0) > 0;
        if (hasReview) report.needs_review++;
        report.items.push({ sourceKey: item.sourceKey, slug: item.projectSlug, groupSlug: item.groupSlug, status: hasReview ? "created_draft_needs_review" : "created_draft", reviewFlags: item.reviewFlags ?? [] });
      } catch (error) {
        throw error;
      }
    }
    await client.query("COMMIT");
    return report;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    for (const key of uploadedHere) await removeStorageObject(bucket, key);
    report.failed = 1;
    report.items = [
      { status: "failed", sourceKey: activeItem?.sourceKey ?? null, slug: activeItem?.projectSlug ?? null, reason: safeError(error), transactionRolledBack: true },
      ...createdItems.map((item) => ({ ...item, status: "rolled_back" }))
    ];
    report.created = 0;
    report.skipped = 0;
    report.needs_review = 0;
    report.aborted = createdItems.length;
    report.storageCleanupAttempts = uploadedHere.length;
    return report;
  } finally { client.release(); }
}

async function main() {
  await loadEnvFile(path.join(root, ".env"));
  await loadEnvFile(path.join(root, ".env.local"));
  const options = args();
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  validateManifest(manifest);
  const inventory = await makeInventory(manifest);
  const hasInventoryIssues = inventory.missing.length > 0 || inventory.newFiles.length > 0 || inventory.unreadable.length > 0 || inventory.duplicates.length > 0 || inventory.changes.length > 0;
  const integrity = {
    scannedFiles: inventory.fileNames.length,
    manifestItems: manifest.items.length,
    groups: manifest.groups.length,
    newFiles: inventory.newFiles,
    missingFiles: inventory.missing,
    unreadableFiles: inventory.unreadable,
    duplicateChecksums: inventory.duplicates,
    manifestChanges: inventory.changes
  };
  if (!options.apply) {
    const wouldCreate = inventory.items.filter((item) => item.status === "would_create").length;
    const needsReview = inventory.items.filter((item) => item.needsReview).length + inventory.newFiles.length + inventory.missing.length + inventory.unreadable.length + inventory.duplicates.length;
    process.stdout.write(`${JSON.stringify({ mode: "dry-run", target: "not contacted", integrity, counts: { created: 0, skipped: 0, wouldCreate, needs_review: needsReview, failed: 0 }, items: inventory.items }, null, 2)}\n`);
    if (hasInventoryIssues) process.exitCode = 2;
    return;
  }

  const target = process.env.PORTFOLIO_DATA_ENV;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const projectRef = projectRefFromUrl(supabaseUrl);
  const production = target === "production" || process.env.VERCEL_ENV === "production";
  const allowedRef = process.env.ARTS_SEED_ALLOWED_PROJECT_REF;
  if (!target || !["local", "staging", "production"].includes(target) || !projectRef) throw new Error("Set PORTFOLIO_DATA_ENV and a valid Supabase URL before --apply.");
  if (production) {
    if (!options.allowProduction || !options.confirmProduction || process.env.ALLOW_PRODUCTION_ARTS_SEED !== "I_UNDERSTAND") throw new Error("Production seed blocked. Separate production opt-in and confirmation are required.");
  } else if (target === "local" && projectRef === "local") {
    if (allowedRef !== "local") throw new Error("Set ARTS_SEED_ALLOWED_PROJECT_REF=local to allow the local Supabase target.");
  } else if (!allowedRef || allowedRef !== projectRef) {
    throw new Error("ARTS_SEED_ALLOWED_PROJECT_REF must exactly match the Supabase project ref.");
  }
  if (options.confirmTarget !== projectRef) throw new Error(`Target confirmation mismatch. Expected --confirm-target=${projectRef}.`);
  if (hasInventoryIssues) throw new Error("Source inventory differs from the reviewed manifest. Resolve the report before applying.");
  const bucket = "portfolio-private";
  const pool = makePool();
  try {
    const plan = await preflight(pool, manifest, inventory);
    const summary = {
      mode: "apply-preview", target: { environment: target, projectRef, bucket },
      groupsToCreate: plan.groupsToCreate,
      projects: plan.projectPlan,
      expected: {
        createDrafts: plan.projectPlan.filter((item) => item.action === "create_draft").length,
        skipExisting: plan.projectPlan.filter((item) => item.action === "skip_existing").length,
        needsReview: plan.projectPlan.filter((item) => item.action === "needs_review").length,
        rightsStatus: "unverified", publishCount: 0
      }
    };
    process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
    if (plan.projectPlan.some((item) => item.action === "needs_review")) throw new Error("Apply stopped: resolve existing record conflicts first.");
    if (!options.yes) {
      if (!process.stdin.isTTY) throw new Error("Non-interactive apply requires --yes together with exact --confirm-target.");
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      const answer = await rl.question(`Type YES to seed ${projectRef} with ${plan.groupsToCreate.length} new groups and ${summary.expected.createDrafts} draft products: `);
      rl.close();
      if (answer.trim() !== "YES") throw new Error("Apply cancelled.");
    }
    const result = await applySeed(pool, manifest, inventory, bucket);
    process.stdout.write(`${JSON.stringify({ mode: "apply-result", target: { environment: target, projectRef }, integrity, counts: { ...result, items: undefined, needs_review: result.needs_review }, items: result.items }, null, 2)}\n`);
    if (result.failed) process.exitCode = 1;
  } finally { await pool.end(); }
}

main().catch((error) => {
  const message = error?.message === "Apply cancelled." || error?.message?.startsWith("Target confirmation mismatch")
    ? error.message
    : safeError(error);
  process.stderr.write(`${JSON.stringify({ mode: "stopped", reason: message }, null, 2)}\n`);
  process.exitCode = 1;
});
