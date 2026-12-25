import type { Metadata } from "next";
import { Checker } from "@/components/Checker";

export const metadata: Metadata = { title: "Check a crossing · CrossTime" };
export default function CheckPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="no-print text-3xl font-extrabold sm:text-4xl">Check a crossing</h1>
      <p className="no-print mt-2 max-w-3xl text-muted">Describe the street and its pedestrian signal as they are today. The result updates as you type, and the link in your address bar always opens this exact crossing.</p>
      <div className="mt-6"><Checker /></div>
    </div>
  );
}
