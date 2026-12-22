import type { Metadata } from "next";
import { ChartsView } from "@/components/charts/charts-view";

export const metadata: Metadata = { title: "Charts" };

export default function ChartsPage() {
  return <ChartsView />;
}
