import { toast } from "sonner";

/**
 * For writes nobody waits for: the screen has already changed, so only a failure is worth
 * mentioning (Firestore puts the old value back by itself).
 */
export function reportWrite(committed: Promise<void>, message: string) {
  committed.catch((error: unknown) => {
    console.error(error);
    toast.error(message, { description: "Your change was undone. Please try again." });
  });
}
