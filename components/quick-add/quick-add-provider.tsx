"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DeleteEntryDialog } from "@/components/entries/delete-entry-dialog";
import { QuickAddSheet } from "@/components/quick-add/quick-add-sheet";
import { useSavingsSetup } from "@/hooks/use-savings-setup";
import type { Entry } from "@/lib/entries";

export interface QuickAddPrefill {
  kind?: "expense" | "saving" | "income";
  categoryId?: string;
  amount?: number;
  date?: string;
  /** The month a salary counts in, when it was opened from that month. */
  month?: string;
  note?: string;
}

interface QuickAddContextValue {
  open: (prefill?: QuickAddPrefill) => void;
  /** Open the same form on an existing entry. */
  edit: (entry: Entry) => void;
  /** Ask, then delete (with Undo). */
  confirmDelete: (entry: Entry) => void;
  close: () => void;
  isOpen: boolean;
}

export interface QuickAddSession {
  session: number;
  prefill: QuickAddPrefill;
  entry: Entry | null;
}

const OPEN_LAYER = "[role=dialog], [role=alertdialog], [role=menu], [role=listbox]";

const QuickAddContext = createContext<QuickAddContextValue | null>(null);

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

export function QuickAddProvider({ children }: { children: ReactNode }) {
  useSavingsSetup();
  const [isOpen, setIsOpen] = useState(false);
  /** `session` changes on every open, so the form always starts fresh. */
  const [form, setForm] = useState<QuickAddSession>({ session: 0, prefill: {}, entry: null });
  const [deleting, setDeleting] = useState<Entry | null>(null);

  const open = useCallback((next: QuickAddPrefill = {}) => {
    setForm((prev) => ({ session: prev.session + 1, prefill: next, entry: null }));
    setIsOpen(true);
  }, []);
  const edit = useCallback((entry: Entry) => {
    setForm((prev) => ({ session: prev.session + 1, prefill: {}, entry }));
    setIsOpen(true);
  }, []);
  const close = useCallback(() => setIsOpen(false), []);

  // Desktop shortcut: press N anywhere (except while typing) to add an entry.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "n" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target) || document.querySelector(OPEN_LAYER)) return;
      event.preventDefault();
      open();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const value = useMemo(
    () => ({ open, edit, confirmDelete: setDeleting, close, isOpen }),
    [open, edit, close, isOpen],
  );

  return (
    <QuickAddContext.Provider value={value}>
      {children}
      <QuickAddSheet open={isOpen} onOpenChange={setIsOpen} form={form} onDelete={setDeleting} />
      <DeleteEntryDialog entry={deleting} onClose={() => setDeleting(null)} onDeleted={close} />
    </QuickAddContext.Provider>
  );
}

export function useQuickAdd() {
  const ctx = useContext(QuickAddContext);
  if (!ctx) throw new Error("useQuickAdd must be used inside <QuickAddProvider>");
  return ctx;
}
