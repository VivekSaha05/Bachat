"use client";

import { ArchiveRestore, ArrowLeft, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { CategoryForm, FIXED_CATEGORY_IDS } from "@/components/budgets/category-form";
import { SortableCategories } from "@/components/budgets/sortable-categories";
import { CategoryIcon } from "@/components/categories/category-icon";
import { MonthError } from "@/components/entries/month-states";
import { PageHeader } from "@/components/layout/page-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FormDrawer } from "@/components/ui/form-drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-auth";
import { useBills } from "@/hooks/use-bills";
import { useCategories } from "@/hooks/use-categories";
import { useHrefWithMonth } from "@/hooks/use-month";
import { orderChanges } from "@/lib/category-order";
import { CATEGORY_TYPE_META, CATEGORY_TYPES } from "@/lib/category-types";
import {
  deleteUnusedCategory,
  setCategoryArchived,
  setCategoryOrder,
} from "@/lib/firestore/categories";
import { reportWrite } from "@/lib/report-write";
import type { Category } from "@/types";

export function CategoriesView() {
  const { uid } = useSession();
  const withMonth = useHrefWithMonth();
  const { categories, loading, error } = useCategories();
  const { bills } = useBills();
  const [form, setForm] = useState<{ session: number; category: Category | null }>({
    session: 0,
    category: null,
  });
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const openForm = (category: Category | null) => {
    setForm((prev) => ({ session: prev.session + 1, category }));
    setFormOpen(true);
  };

  const archive = (category: Category, archived: boolean) => {
    const write = (value: boolean) =>
      reportWrite(setCategoryArchived(uid, category.id, value), "Couldn't update that category");
    write(archived);
    toast(archived ? `${category.name} archived` : `${category.name} is back`, {
      description: archived ? "Its past entries are still counted." : undefined,
      action: { label: "Undo", onClick: () => write(!archived) },
    });
  };

  const remove = async (category: Category) => {
    const keepInstead = (reason: string) =>
      toast.error(`${category.name} can't be deleted`, {
        description: reason,
        action: category.archived
          ? undefined
          : { label: "Archive", onClick: () => archive(category, true) },
      });
    if (bills.some((b) => b.categoryId === category.id)) {
      keepInstead("One of your bills uses it. You can archive it instead.");
      return;
    }
    try {
      const deleted = await deleteUnusedCategory(uid, category.id);
      if (deleted) toast(`${category.name} deleted`);
      else keepInstead("It has expenses, and those need to keep their history.");
    } catch (problem) {
      console.error(problem);
      toast.error(`Couldn't delete ${category.name}`, {
        description: "Check your connection and try again.",
      });
    }
  };

  const archived = categories.filter((c) => c.archived);

  return (
    <>
      <Button asChild variant="link" className="mb-3 h-auto gap-1.5 p-0 has-[>svg]:px-0">
        <Link href={withMonth("/budgets")}>
          <ArrowLeft aria-hidden /> Plan
        </Link>
      </Button>
      <PageHeader
        title="Categories"
        description="Change what you track, and the order you see it in."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus aria-hidden /> Add category
          </Button>
        }
      />
      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2" aria-busy="true" aria-label="Loading categories">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      ) : error ? (
        <MonthError />
      ) : (
        <div className="tiles animate-rise grid-cols-1 lg:grid-cols-2">
          {CATEGORY_TYPES.map((type) => {
            const group = categories.filter((c) => c.type === type && !c.archived);
            if (group.length === 0) return null;
            return (
              <section
                key={type}
                aria-labelledby={`categories-${type}`}
                className="min-w-0 bg-card pt-5 pb-2"
              >
                <h2 id={`categories-${type}`} className="mb-2 px-4 font-semibold">
                  {CATEGORY_TYPE_META[type].label}
                </h2>
                <SortableCategories
                  categories={group}
                  onReorder={(ids) =>
                    reportWrite(
                      setCategoryOrder(uid, orderChanges(categories, type, ids)),
                      "Couldn't save the new order",
                    )
                  }
                  onEdit={openForm}
                  onArchive={(category) => archive(category, true)}
                  onDelete={(category) =>
                    FIXED_CATEGORY_IDS.includes(category.id)
                      ? undefined
                      : () => setDeleting(category)
                  }
                />
              </section>
            );
          })}
          {archived.length > 0 ? (
            <section
              aria-labelledby="categories-archived"
              className="min-w-0 bg-card pt-5 pb-2 lg:col-span-2"
            >
              <h2 id="categories-archived" className="px-4 font-semibold">
                Archived
              </h2>
              <p className="mb-2 px-4 text-sm text-muted-foreground">
                Hidden when you add an expense. Past entries keep counting.
              </p>
              <ul className="divide-y">
                {archived.map((category) => (
                  <li key={category.id} className="flex h-16 items-center gap-3 px-4">
                    <CategoryIcon icon={category.icon} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                      {category.name}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Restore ${category.name}`}
                      onClick={() => archive(category, false)}
                    >
                      <ArchiveRestore aria-hidden /> Restore
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}

      <FormDrawer
        open={formOpen}
        onOpenChange={setFormOpen}
        title={form.category ? "Edit category" : "Add category"}
        description="Name, type, usual budget and icon"
      >
        <CategoryForm
          key={form.session}
          category={form.category}
          categories={categories}
          onClose={() => setFormOpen(false)}
        />
      </FormDrawer>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This only works if you&apos;ve never used it. Categories with expenses can be archived
              instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleting) void remove(deleting);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
