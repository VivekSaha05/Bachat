import { FlaskConical } from "lucide-react";
import { isMockData } from "@/lib/mock/mode";

/** Makes it impossible to mistake sample numbers for your own. */
export function MockDataBar() {
  if (!isMockData) return null;
  return (
    <aside
      aria-label="Sample data"
      className="flex items-center justify-center gap-2 border-b px-4 py-1.5 text-center text-xs font-medium text-muted-foreground"
    >
      <FlaskConical className="size-3.5 shrink-0 text-warning" aria-hidden />
      Sample data. Changes reset when you reload.
    </aside>
  );
}
