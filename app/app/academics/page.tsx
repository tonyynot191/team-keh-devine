// This tab's screen is rendered by its parallel-route slot, so this page
// returns nothing. Next.js reports that as a dropped segment; exempt only it.
export const instant = false;

export default function MobileAcademicsRoute() {
  return null;
}