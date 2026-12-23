import type { Metadata } from "next";
import { ImportView } from "@/components/import/import-view";

export const metadata: Metadata = { title: "Add from a file" };

export default function ImportPage() {
  return <ImportView />;
}
