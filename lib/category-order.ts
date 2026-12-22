/** Reordering categories: they are stored in one list, but people move them within a type. */
import { CATEGORY_TYPES, type CategoryType } from "@/lib/category-types";
import type { Category } from "@/types";

/** Move one item; out-of-range targets are clamped. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item === undefined) return next;
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item);
  return next;
}

/** New `order` values after a type's ids were rearranged; only the ones that changed. */
export function orderChanges(
  categories: readonly Pick<Category, "id" | "type" | "order">[],
  type: CategoryType,
  ids: readonly string[],
): Record<string, number> {
  const position = new Map(ids.map((id, i) => [id, i]));
  const rank = (id: string) => position.get(id) ?? ids.length;
  const sorted = CATEGORY_TYPES.flatMap((t) =>
    categories
      .filter((c) => c.type === t)
      .sort((a, b) => (t === type ? rank(a.id) - rank(b.id) : 0) || a.order - b.order),
  );
  return Object.fromEntries(
    sorted.flatMap((c, i): [string, number][] => (c.order === i ? [] : [[c.id, i]])),
  );
}
