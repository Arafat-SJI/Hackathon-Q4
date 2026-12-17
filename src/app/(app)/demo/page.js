import DemoWalkthrough from "@/components/demo/DemoWalkthrough";
import { getPageContext } from "@/lib/auth/page-context";
import { getDemoState } from "@/lib/db/demo";
import { DEMO_NOTE_TEXT } from "@/lib/seed/demo-session.mjs";

export const metadata = { title: "Demo walkthrough · Clinic Decision Memory" };

export default async function DemoPage() {
  const ctx = await getPageContext();
  const state = await getDemoState(ctx);
  return <DemoWalkthrough state={{ ...state, noteText: DEMO_NOTE_TEXT }} />;
}
