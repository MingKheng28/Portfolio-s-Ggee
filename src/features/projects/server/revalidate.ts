import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";

export function revalidatePortfolioProjects(slug?: string) {
  revalidateTag("portfolio-projects");
  revalidateTag("portfolio-project-groups");
  revalidatePath("/projects");
  revalidatePath("/en/projects");
  if (slug) {
    revalidatePath(`/projects/${slug}`);
    revalidatePath(`/en/projects/${slug}`);
  }
}
