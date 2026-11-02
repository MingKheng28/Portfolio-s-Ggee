import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateProjectWrite, mergeProjectPatch } from "../src/features/projects/server/project-validation.ts";
import { validateGroupWrite, mergeGroupPatch } from "../src/features/projects/server/group-validation.ts";
import { inspectImageBytes } from "../src/features/projects/server/image-validation.ts";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function validProduct() {
  return {
    slug: "draft-artwork",
    itemType: "product",
    groupId: null,
    clientName: null,
    role: null,
    year: null,
    projectUrl: null,
    repositoryUrl: null,
    coverAssetId: null,
    featured: false,
    sortOrder: 0,
    translations: {
      vi: { title: "Tác phẩm chưa đặt tên", subtitle: null, summary: "Bản nháp đang chờ biên tập.", description: "", challenge: "", approach: "", outcome: "", seoTitle: null, seoDescription: null },
      en: null
    },
    artwork: { medium: null, technique: null, support: null, widthCm: null, heightCm: null, seriesName: null, createdYear: null, orientation: "portrait", rightsNote: null },
    skills: []
  };
}

test("project write validator accepts a draft artwork without inventing physical metadata", () => {
  const result = validateProjectWrite(validProduct());
  assert.equal(result.fields, null);
  assert.equal(result.value.itemType, "product");
  assert.equal(result.value.artwork.widthCm, null);
  assert.equal(result.value.artwork.rightsNote, null);
});

test("project write validator rejects client-controlled publication and rights fields", () => {
  const payload = validProduct();
  payload.status = "published";
  payload.artwork.rightsStatus = "approved";
  const result = validateProjectWrite(payload);
  assert.ok(result.fields.status);
  assert.ok(result.fields["artwork.rightsStatus"]);
});

test("partial artwork edits preserve omitted artwork fields and translations", () => {
  const current = validProduct();
  current.artwork.medium = "Tempera";
  current.translations.vi.summary = "Nội dung cần giữ lại";
  const patch = { artwork: { seriesName: "Vườn" }, translations: { vi: { title: "Tên mới" } } };
  const validation = validateProjectWrite(patch, { partial: true });
  assert.equal(validation.fields, null);
  const merged = mergeProjectPatch(current, validation.value);
  assert.equal(merged.artwork.medium, "Tempera");
  assert.equal(merged.artwork.seriesName, "Vườn");
  assert.equal(merged.translations.vi.summary, "Nội dung cần giữ lại");
  assert.equal(merged.translations.vi.title, "Tên mới");
});

test("group validator rejects an invalid locale and keeps omitted translations on patch", () => {
  const invalid = validateGroupWrite({ slug: "landscapes", sortOrder: 0, isPublic: true, translations: { fr: { name: "Paysage" } } });
  assert.ok(invalid.fields["translations.fr"]);

  const current = { slug: "landscapes", sortOrder: 2, isPublic: true, translations: { vi: { name: "Phong cảnh", description: "Mô tả" }, en: { name: "Landscape", description: "Description" } } };
  const patch = validateGroupWrite({ translations: { vi: { name: "Phong cảnh mới" } } }, true);
  assert.equal(patch.fields, null);
  const merged = mergeGroupPatch(current, patch.value);
  assert.equal(merged.translations.vi.description, "Mô tả");
  assert.equal(merged.translations.en.name, "Landscape");
});

test("every source artwork matches the checked-in manifest signature, dimensions and checksum", async () => {
  const manifest = JSON.parse(await readFile(path.join(projectRoot, "db/seeds/arts.manifest.json"), "utf8"));
  const sourceDirectory = path.join(projectRoot, "docs/arts");
  const files = (await readdir(sourceDirectory)).filter((name) => /\.(jpe?g|png|webp)$/i.test(name)).sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  assert.equal(files.length, manifest.items.length);
  assert.deepEqual(new Set(files), new Set(manifest.items.map((item) => item.sourcePath)));

  for (const item of manifest.items) {
    const bytes = await readFile(path.join(sourceDirectory, item.sourcePath));
    const inspected = inspectImageBytes(bytes);
    assert.equal(inspected.sha256, item.sha256, item.sourcePath);
    assert.equal(inspected.mimeType, item.expected.mimeType, item.sourcePath);
    assert.equal(inspected.byteSize, item.expected.byteSize, item.sourcePath);
    assert.equal(inspected.width, item.expected.width, item.sourcePath);
    assert.equal(inspected.height, item.expected.height, item.sourcePath);
    assert.equal(item.itemType, "product");
    assert.equal(item.reviewFlags.includes("rights-unverified"), true);
    assert.ok(item.translations.vi.title);
    assert.ok(item.altText);
  }
});

test("image validator rejects short data and unsupported image signatures", () => {
  assert.throws(() => inspectImageBytes(Buffer.from("not an image")), /IMAGE_SIZE_INVALID/);
  assert.throws(() => inspectImageBytes(Buffer.alloc(32, 0)), /IMAGE_SIGNATURE_INVALID/);
});
