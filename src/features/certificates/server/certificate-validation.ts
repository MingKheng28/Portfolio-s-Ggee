import type { AdminCertificateWrite, CertificateType } from "@/features/certificates/model";

type ValidationResult<T> = { value: T; fields: null } | { value: null; fields: Record<string, string[]> };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const certificateTypes: ReadonlySet<CertificateType> = new Set(["certificate", "degree", "award"]);
const writeFields = new Set(["label", "certificateType", "imageAssetId", "sortOrder"]);
const serverManagedFields = new Set(["status", "publishedAt", "id", "updatedAt", "createdAt", "storageKey"]);

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function addFieldError(errors: Record<string, string[]>, field: string, message: string) {
  errors[field] ??= [];
  errors[field].push(message);
}

function readRequiredLabel(value: unknown, errors: Record<string, string[]>) {
  if (typeof value !== "string") {
    addFieldError(errors, "label", "Giá trị phải là văn bản.");
    return "";
  }
  const normalized = value.trim();
  if (!normalized) addFieldError(errors, "label", "Trường này không được để trống.");
  else if (normalized.length > 180) addFieldError(errors, "label", "Tối đa 180 ký tự.");
  return normalized;
}

export function validateCertificateWrite(value: unknown, options: { partial: true }): ValidationResult<Partial<AdminCertificateWrite>>;
export function validateCertificateWrite(value: unknown, options?: { partial?: false }): ValidationResult<AdminCertificateWrite>;
export function validateCertificateWrite(value: unknown, options: { partial?: boolean } = {}): ValidationResult<Partial<AdminCertificateWrite>> {
  const errors: Record<string, string[]> = {};
  if (!isObject(value)) return { value: null, fields: { body: ["Nội dung phải là object JSON."] } };

  Object.keys(value).forEach((key) => {
    if (serverManagedFields.has(key)) {
      addFieldError(errors, key, "Trạng thái, audit fields và storage chỉ được quản lý bằng API chuyên biệt.");
    } else if (!writeFields.has(key) && key !== "expectedUpdatedAt") {
      addFieldError(errors, key, "Trường không được hỗ trợ.");
    }
  });

  const partial = options.partial === true;
  const result: Partial<AdminCertificateWrite> = {};
  const requiredOrMissing = (key: keyof AdminCertificateWrite) => !partial || Object.hasOwn(value, key);

  if (requiredOrMissing("label")) result.label = readRequiredLabel(value.label, errors);

  if (requiredOrMissing("certificateType")) {
    if (typeof value.certificateType !== "string" || !certificateTypes.has(value.certificateType as CertificateType)) {
      addFieldError(errors, "certificateType", "Loại chỉ nhận certificate, degree hoặc award.");
    } else {
      result.certificateType = value.certificateType as CertificateType;
    }
  }

  if (requiredOrMissing("imageAssetId")) {
    if (typeof value.imageAssetId !== "string" || !uuidPattern.test(value.imageAssetId)) {
      addFieldError(errors, "imageAssetId", "Chọn một ảnh đã tải lên và xác minh thành công.");
    } else {
      result.imageAssetId = value.imageAssetId;
    }
  }

  if (requiredOrMissing("sortOrder")) {
    const order = value.sortOrder === undefined ? NaN : Number(value.sortOrder);
    if (!Number.isInteger(order) || order < 0 || order > 1_000_000) {
      addFieldError(errors, "sortOrder", "Nhập số nguyên từ 0 đến 1.000.000.");
    } else {
      result.sortOrder = order;
    }
  }

  if (Object.keys(errors).length) return { value: null, fields: errors };
  return { value: result, fields: null };
}

export function mergeCertificatePatch(current: Record<string, unknown>, patch: Record<string, unknown>) {
  return { ...current, ...patch };
}

export function validateExpectedUpdatedAt(value: unknown) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}
