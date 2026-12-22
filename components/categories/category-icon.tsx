import { CATEGORY_COLOR_CLASSES } from "@/lib/category-types";
import { CATEGORY_ICONS, FALLBACK_ICON, isCategoryIconName } from "@/lib/icons";
import { cn } from "@/lib/utils";
import type { CategoryColor } from "@/types";

/** A category's icon in white on its type colour. Decorative: always pair with the name. */
export function CategoryIcon({
  icon,
  color,
  size = "md",
  className,
}: {
  icon: string;
  /** "income" is for money in, which has no category type. */
  color: CategoryColor | "income";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  // Indexing the module-level map (not a function call) keeps the icon a static component.
  const Icon = CATEGORY_ICONS[isCategoryIconName(icon) ? icon : FALLBACK_ICON];
  const fill = color === "income" ? "bg-success-fill" : CATEGORY_COLOR_CLASSES[color].bg;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl text-white",
        fill,
        size === "sm" && "size-8 rounded-lg [&_svg]:size-4",
        size === "md" && "size-10 [&_svg]:size-[18px]",
        size === "lg" && "size-12 [&_svg]:size-5",
        className,
      )}
    >
      <Icon />
    </span>
  );
}
