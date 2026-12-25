import type { Metadata } from "next";
import { Batch } from "@/components/Batch";

export const metadata: Metadata = { title: "Rank crossings · CrossTime" };
export default function BatchPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Rank a city&apos;s crossings</h1>
      <p className="mt-2 max-w-3xl text-muted">For planners with a list of signalised crossings. Paste or upload it as CSV, and CrossTime ranks the crossings by how many older pedestrians each one leaves in the road, with the best single fix for each.</p>
      <div className="mt-6"><Batch /></div>
    </div>
  );
}
