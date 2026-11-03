import test from "node:test";
import assert from "node:assert/strict";
import { validateCertificateWrite, mergeCertificatePatch, validateExpectedUpdatedAt } from "../src/features/certificates/server/certificate-validation.ts";

const ASSET_ID = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

function validCertificate() {
  return {
    label: "  Chứng chỉ tiếng Nhật N2  ",
    certificateType: "certificate",
    imageAssetId: ASSET_ID,
    sortOrder: 3
  };
}

test("certificate write validator accepts a valid payload and trims the label", () => {
  const result = validateCertificateWrite(validCertificate());
  assert.equal(result.fields, null);
  assert.equal(result.value.label, "Chứng chỉ tiếng Nhật N2");
  assert.equal(result.value.certificateType, "certificate");
  assert.equal(result.value.imageAssetId, ASSET_ID);
  assert.equal(result.value.sortOrder, 3);
});

test("certificate write validator rejects client-controlled lifecycle and audit fields", () => {
  for (const key of ["status", "publishedAt", "id", "updatedAt", "createdAt", "storageKey"]) {
    const payload = { ...validCertificate(), [key]: "x" };
    const result = validateCertificateWrite(payload);
    assert.ok(result.fields?.[key], `expected rejection for ${key}`);
  }
});

test("certificate write validator rejects unknown fields", () => {
  const result = validateCertificateWrite({ ...validCertificate(), issuer: "Trường không có thật" });
  assert.ok(result.fields?.issuer);
});

test("certificate write validator rejects type outside the whitelist", () => {
  const result = validateCertificateWrite({ ...validCertificate(), certificateType: "diploma" });
  assert.ok(result.fields?.certificateType);
});

test("certificate write validator rejects invalid uuid, empty and overlong labels, bad sort order", () => {
  const badUuid = validateCertificateWrite({ ...validCertificate(), imageAssetId: "not-a-uuid" });
  assert.ok(badUuid.fields?.imageAssetId);

  const emptyLabel = validateCertificateWrite({ ...validCertificate(), label: "   " });
  assert.ok(emptyLabel.fields?.label);

  const longLabel = validateCertificateWrite({ ...validCertificate(), label: "a".repeat(181) });
  assert.ok(longLabel.fields?.label);

  for (const sortOrder of [-1, 1.5, 1_000_001, "ba"]) {
    const result = validateCertificateWrite({ ...validCertificate(), sortOrder });
    assert.ok(result.fields?.sortOrder, `expected rejection for sortOrder ${String(sortOrder)}`);
  }

  const upperBound = validateCertificateWrite({ ...validCertificate(), sortOrder: 1_000_000 });
  assert.equal(upperBound.fields, null);
});

test("partial patch keeps omitted fields untouched after merge", () => {
  const current = validCertificate();
  current.label = "Nhãn cũ";
  current.sortOrder = 7;
  const patch = { sortOrder: 9 };
  const validation = validateCertificateWrite(patch, { partial: true });
  assert.equal(validation.fields, null);
  const merged = mergeCertificatePatch(current, validation.value);
  assert.equal(merged.label, "Nhãn cũ");
  assert.equal(merged.sortOrder, 9);
  assert.equal(merged.imageAssetId, ASSET_ID);
});

test("expectedUpdatedAt only accepts parseable timestamps", () => {
  assert.equal(validateExpectedUpdatedAt("2026-11-03T01:00:00.000Z"), true);
  assert.equal(validateExpectedUpdatedAt("not-a-date"), false);
  assert.equal(validateExpectedUpdatedAt(42), false);
  assert.equal(validateExpectedUpdatedAt(undefined), false);
});
