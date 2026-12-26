import type { Category, ID } from "@/types";

/** A category id together with all of its descendants. */
export function categoryFamily(categories: Category[], id: ID): ID[] {
  const children = categories.filter((c) => c.parentId === id);
  return [id, ...children.flatMap((c) => categoryFamily(categories, c.id))];
}
