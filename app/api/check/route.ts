import { NextResponse } from "next/server";
import { GROUPS, rankFixes, type Group } from "@/lib/crossing";
import { parseCrossing } from "@/lib/validate";

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Request body must be JSON." }, { status: 400 });
  }
  const c = parseCrossing(b.crossing);
  const groups: Group[] = [...GROUPS];
  const you = typeof b.yourSpeed === "number" && Number.isFinite(b.yourSpeed) && b.yourSpeed > 0.1 && b.yourSpeed < 3 ? b.yourSpeed : null;
  if (you) groups.push({ key: "you", name: "You (measured)", mean: you, sd: 0, source: "your timed walk" });
  return NextResponse.json({ ok: true, crossing: c, ...rankFixes(c, groups), groupsInfo: groups });
}
