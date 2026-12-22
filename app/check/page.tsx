import type { Metadata } from "next";
import { Checker } from "@/components/Checker";

export const metadata: Metadata = { title: "Check a crossing · CrossTime" };
export default function CheckPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Check a crossing</h1>
      <p className="mt-2 max-w-3xl text-muted">Describe the street and its pedestrian signal. CrossTime estimates how many older pedestrians can&apos;t finish crossing in time, and which fixes help most.</p>
      <div className="mt-6"><Checker /></div>
    </div>
  );
}
