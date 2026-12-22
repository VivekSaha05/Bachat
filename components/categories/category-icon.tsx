import { CATEGORY_ICONS, FALLBACK_ICON, isCategoryIconName } from "@/lib/icons";
import { cn } from "@/lib/utils";

/** A category's icon on a quiet tile. Decorative: always pair with the name. */
export function CategoryIcon({
  icon,
  size = "md",
  className,
}: {
  icon: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  // Indexing the module-level map (not a function call) keeps the icon a static component.
  const Icon = CATEGORY_ICONS[isCategoryIconName(icon) ? icon : FALLBACK_ICON];
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-muted text-foreground [&_svg]:stroke-[1.75]",
        size === "sm" && "size-8 [&_svg]:size-4",
        size === "md" && "size-10 [&_svg]:size-[18px]",
        size === "lg" && "size-12 [&_svg]:size-5",
        className,
      )}
    >
      <Icon />
    </span>
  );
}
