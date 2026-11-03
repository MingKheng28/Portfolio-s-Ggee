export type CertificateType = "certificate" | "degree" | "award";

export type CertificateStatus = "draft" | "published" | "archived";

/** Public gallery item: image only, no admin-facing metadata. */
export type PublicCertificate = {
  id: string;
  imageUrl: string;
  altText: string;
  width: number | null;
  height: number | null;
};

export type AdminCertificateImage = {
  assetId: string;
  url: string;
  mimeType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  altText: string;
};

export type AdminCertificate = {
  id: string;
  label: string;
  certificateType: CertificateType;
  status: CertificateStatus;
  sortOrder: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  image: AdminCertificateImage | null;
};

/** Fields writable by admin create/patch requests; lifecycle stays server-side. */
export type AdminCertificateWrite = {
  label: string;
  certificateType: CertificateType;
  imageAssetId: string;
  sortOrder: number;
};
