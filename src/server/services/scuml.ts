import "server-only";

import { db } from "@/server/db";

export function listActiveScumlCategories() {
  return db.scumlCategory.findMany({
    where: { active: true },
    select: { id: true, slug: true, name: true, keywords: true, status: true },
    orderBy: { slug: "asc" },
  });
}
