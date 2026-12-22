import { TriangleAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** Shown instead of the app when the Firebase env vars are missing. */
export function SetupNotice() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-warning-soft text-warning">
            <TriangleAlert className="size-5" aria-hidden />
          </div>
          <CardTitle className="text-lg">Connect Firebase to get started</CardTitle>
          <CardDescription>
            Bachat needs a Firebase project for sign-in and storage.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
            <li>
              Create a project at <span className="font-medium">console.firebase.google.com</span>{" "}
              and add a Web app.
            </li>
            <li>
              Turn on Authentication → Email/Password and Google, and create a Firestore database.
            </li>
            <li>
              Copy{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">.env.example</code>{" "}
              to <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">.env.local</code>{" "}
              and paste your web app config.
            </li>
            <li>Restart the dev server.</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
