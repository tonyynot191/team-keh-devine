import { Suspense } from "react";
import ScreenError from "../../ScreenError";
import HomeScreen from "../../screens/HomeScreen";

type Params = Promise<{ catchAll: string[] }>;
const tabs = ["academics", "events", "services", "profile"];

async function Content({ params }: { params: Params }) {
  const { catchAll } = await params;
  if (catchAll.length !== 1 || !tabs.includes(catchAll[0])) return null;
  return <HomeScreen preview />;
}

export default function Slot({ params }: { params: Params }) {
  return (
    <ScreenError name="Home">
      <Suspense fallback={<div className="bg-slate-50" />}>
        <Content params={params} />
      </Suspense>
    </ScreenError>
  );
}
