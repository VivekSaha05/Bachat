"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/components/auth/auth-parts";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSession } from "@/hooks/use-auth";
import { deleteAccount, reauthenticate, toFriendlyAuthError, usesPassword } from "@/lib/auth";

const CONFIRM_WORD = "DELETE";

export function DeleteAccountDialog() {
  const { user } = useSession();
  const router = useRouter();
  const needsPassword = usesPassword(user);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const canDelete =
    typed.trim() === CONFIRM_WORD && (!needsPassword || password.length > 0) && !deleting;

  const reset = () => {
    setTyped("");
    setPassword("");
    setError(null);
  };

  const onDelete = async () => {
    if (!navigator.onLine) {
      setError("You're offline. Connect to the internet to delete your account.");
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      await reauthenticate(user, password);
      await deleteAccount(user);
      toast.success("Your account and all your data have been deleted.");
      router.replace("/signup");
    } catch (err) {
      setDeleting(false);
      const friendly = toFriendlyAuthError(err);
      if (!friendly.silent) setError(friendly.message);
    }
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (deleting) return;
        setOpen(next);
        if (!next) reset();
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="ghost" className="text-danger hover:bg-danger-soft hover:text-danger">
          <Trash2 /> Delete account
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes your profile, categories, every expense and income, and your
            bills. It can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form
          id="delete-account-form"
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (canDelete) void onDelete();
          }}
        >
          <Field>
            <FieldLabel htmlFor="confirm-delete">
              Type <span className="font-mono font-semibold">{CONFIRM_WORD}</span> to confirm
            </FieldLabel>
            <Input
              id="confirm-delete"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
          </Field>
          {needsPassword ? (
            <Field>
              <FieldLabel htmlFor="confirm-password">Your password</FieldLabel>
              <PasswordInput
                id="confirm-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </Field>
          ) : (
            <p className="text-sm text-muted-foreground">
              You&apos;ll be asked to confirm with Google before anything is deleted.
            </p>
          )}
          {error ? (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger">
              {error}
            </p>
          ) : null}
        </form>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <Button
            type="submit"
            form="delete-account-form"
            variant="destructive"
            disabled={!canDelete}
          >
            {deleting ? <Loader2 className="animate-spin" aria-hidden /> : null}
            Delete everything
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
