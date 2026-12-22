"use client";

import {
  Archive,
  ChevronDown,
  ChevronUp,
  Ellipsis,
  GripVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { CategoryIcon } from "@/components/categories/category-icon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { moveItem } from "@/lib/category-order";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

interface Drag {
  id: string;
  /** Order while dragging; saved on release. */
  ids: string[];
  pointerY: number;
  /** Distance from where the row now sits to the pointer's grab point. */
  offset: number;
}

/** One type's categories. Drag the handle, or use the arrow buttons. */
export function SortableCategories({
  categories,
  onReorder,
  onEdit,
  onArchive,
  onDelete,
}: {
  categories: readonly Category[];
  onReorder: (ids: string[]) => void;
  onEdit: (category: Category) => void;
  onArchive: (category: Category) => void;
  /** Missing for categories the app relies on. */
  onDelete: (category: Category) => (() => void) | undefined;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const saved = categories.map((c) => c.id);
  const byId = new Map(categories.map((c) => [c.id, c]));
  const shown = (drag?.ids ?? saved).flatMap((id) => byId.get(id) ?? []);

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>, id: string) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ id, ids: saved, pointerY: event.clientY, offset: 0 });
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const rows = list.current?.children;
    if (!drag || !rows) return;
    const from = drag.ids.indexOf(drag.id);
    const height = (rows[0]?.getBoundingClientRect().height ?? 0) || 1;
    const moved = drag.offset + (event.clientY - drag.pointerY);
    const steps = Math.round(moved / height);
    const to = Math.max(0, Math.min(from + steps, drag.ids.length - 1));
    setDrag({
      ...drag,
      ids: moveItem(drag.ids, from, to),
      pointerY: event.clientY,
      // The row itself jumps by whole rows; the rest follows the finger.
      offset: moved - (to - from) * height,
    });
  };

  const finish = (keep: boolean) => {
    if (keep && drag && drag.ids.join() !== saved.join()) onReorder(drag.ids);
    setDrag(null);
  };

  return (
    <ul ref={list} className="divide-y">
      {shown.map((category, index) => {
        const dragging = drag?.id === category.id;
        const remove = onDelete(category);
        return (
          <li
            key={category.id}
            className={cn(
              "relative flex h-16 items-center gap-2 pr-2 pl-1 sm:gap-3 sm:pr-3 sm:pl-2",
              dragging && "z-10 rounded-xl bg-card shadow-card ring-1 ring-primary",
            )}
            style={dragging ? { transform: `translateY(${drag.offset}px)` } : undefined}
          >
            <button
              type="button"
              // The arrow buttons do the same job for keyboards and screen readers.
              tabIndex={-1}
              aria-hidden
              className="flex h-11 w-8 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground active:cursor-grabbing"
              onPointerDown={(event) => onPointerDown(event, category.id)}
              onPointerMove={onPointerMove}
              onPointerUp={() => finish(true)}
              onPointerCancel={() => finish(false)}
            >
              <GripVertical className="size-5" />
            </button>
            <CategoryIcon icon={category.icon} size="sm" />
            <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{category.name}</span>
            <span className="flex shrink-0">
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground max-sm:w-8"
                disabled={index === 0}
                aria-label={`Move ${category.name} up`}
                onClick={() => onReorder(moveItem(saved, index, index - 1))}
              >
                <ChevronUp />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground max-sm:w-8"
                disabled={index === shown.length - 1}
                aria-label={`Move ${category.name} down`}
                onClick={() => onReorder(moveItem(saved, index, index + 1))}
              >
                <ChevronDown />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground"
                    aria-label={`More for ${category.name}`}
                  >
                    <Ellipsis />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem className="min-h-10" onSelect={() => onEdit(category)}>
                    <Pencil /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem className="min-h-10" onSelect={() => onArchive(category)}>
                    <Archive /> Archive
                  </DropdownMenuItem>
                  {remove ? (
                    <DropdownMenuItem className="min-h-10" variant="destructive" onSelect={remove}>
                      <Trash2 /> Delete
                    </DropdownMenuItem>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
