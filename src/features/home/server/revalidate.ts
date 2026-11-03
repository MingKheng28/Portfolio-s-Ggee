import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";

/**
 * Single invalidation entry point for everything the Home page and the public
 * content APIs render. Admin write paths call this after a successful write —
 * never before, and never instead of reporting a failed write.
 */
export function revalidateHomeContent() {
  revalidateTag("portfolio-home-config");
  revalidatePath("/");
}

const homeFeedingResources = new Set(["profile", "settings", "skills", "services", "process-steps", "experiences", "social-links", "faqs"]);

/**
 * Invalidation for the generic admin resource writes. Resources that feed a
 * Home section refresh the Home page; console-specific resources (projects,
 * certificates, lanyard) invalidate through their own feature helpers.
 */
export function revalidateResourceHomeImpact(resource: string) {
  if (homeFeedingResources.has(resource)) revalidateHomeContent();
}
