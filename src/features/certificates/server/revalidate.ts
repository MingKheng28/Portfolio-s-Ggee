import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";

export function revalidateCertificates() {
  revalidateTag("portfolio-certificates");
  revalidatePath("/");
}
