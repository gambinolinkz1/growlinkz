import "server-only";

import { db } from "@/server/db";

export function listScumlCategories() {
  return db.scumlCategory.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      requirement: true,
      keywords: true,
      reason: true,
      status: true,
    },
    orderBy: { slug: "asc" },
  });
}
