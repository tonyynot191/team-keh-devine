import { Suspense } from "react";
import ScreenError from "../../ScreenError";
import MobileProfileScreen from "../../screens/MobileProfileScreen";

// On secondary routes such as /app/notifications/settings the layout shows only
// `children`, so this slot is intentionally not rendered. Next.js reports that
// as a dropped segment, so only these slot pages are exempt from validation.
export const instant = false;

type Params = Promise<{ catchAll: string[] }>;
const tabs = ["academics", "events", "services", "profile"];

async function Content({ params }: { params: Params }) {
  const { catchAll } = await params;
  if (catchAll.length !== 1 || !tabs.includes(catchAll[0])) return null;
  return <MobileProfileScreen preview={catchAll[0] !== "profile"} />;
}

export default function Slot({ params }: { params: Params }) {
  return (
    <ScreenError name="Your profile">
      <Suspense fallback={<div className="bg-slate-50" />}>
        <Content params={params} />
      </Suspense>
    </ScreenError>
  );
}
