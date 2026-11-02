export type ProjectLocale = "vi" | "en";
export type ProjectItemType = "project" | "product";

export type ArtworkDetails = {
  medium: string | null;
  technique: string | null;
  support: string | null;
  widthCm: number | null;
  heightCm: number | null;
  seriesName: string | null;
  createdYear: number | null;
  orientation: "portrait" | "landscape" | "square" | null;
};

export type ProjectMedia = {
  url: string;
  alt: string;
  caption?: string | null;
  width: number | null;
  height: number | null;
  sortOrder?: number;
  fallbackUsed?: boolean;
};

export type ProjectGroup = {
  slug: string;
  name: string;
  description: string;
  publishedCount: number;
  contentLocale: ProjectLocale;
  fallbackUsed: boolean;
};

export type Project = {
  id?: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  summary: string;
  description?: string;
  itemType: ProjectItemType;
  group?: Omit<ProjectGroup, "publishedCount" | "contentLocale" | "fallbackUsed"> | null;
  groupName?: string;
  category?: string;
  year?: number | null;
  role?: string | null;
  challenge?: string;
  approach?: string;
  outcome?: string;
  technologies: string[];
  cover?: ProjectMedia | null;
  coverImage?: string;
  coverAlt?: string;
  media?: ProjectMedia[];
  artwork?: ArtworkDetails | null;
  projectUrl?: string | null;
  repositoryUrl?: string | null;
  featured?: boolean;
  locale?: ProjectLocale;
  contentLocale?: ProjectLocale;
  fallbackUsed?: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
};

export type ProjectListFilters = {
  locale: ProjectLocale;
  itemType?: ProjectItemType;
  group?: string;
  query?: string;
  featured?: boolean;
  limit?: number;
  cursor?: string | null;
};

export type ProjectListResult = {
  data: Project[];
  locale: ProjectLocale;
  pagination: {
    limit: number;
    total: number;
    nextCursor: string | null;
  };
};
