import { Suspense } from "react";
import ScreenError from "../../ScreenError";
import MobileAcademicsScreen from "../../MobileAcademicsScreen";
import AppRouteLinkAdapter from "../../AppRouteLinkAdapter";

type Params = Promise<{ catchAll: string[] }>;
const tabs = ["academics", "events", "services", "profile"];

async function Content({ params }: { params: Params }) {
  const { catchAll } = await params;
  if (catchAll.length !== 1 || !tabs.includes(catchAll[0])) return null;
  return <AppRouteLinkAdapter><MobileAcademicsScreen /></AppRouteLinkAdapter>;
}

export default function Slot({ params }: { params: Params }) {
  return (
    <ScreenError name="Academics">
      <Suspense fallback={<div className="bg-slate-50" />}>
        <Content params={params} />
      </Suspense>
    </ScreenError>
  );
}
