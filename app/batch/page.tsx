import type { Metadata } from "next";
import { Batch } from "@/components/Batch";

export const metadata: Metadata = { title: "Rank crossings · CrossTime" };
export default function BatchPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Rank a city&apos;s crossings</h1>
      <p className="mt-2 max-w-3xl text-muted">For planners: paste or upload a list of signalised crossings and get them ranked by how many older pedestrians each one leaves stranded, with the best fix for each.</p>
      <div className="mt-6"><Batch /></div>
    </div>
  );
}
