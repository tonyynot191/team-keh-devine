import { Suspense } from "react";
import ScreenError from "../ScreenError";
import MobileEventsScreen from "../screens/MobileEventsScreen";

export default function Slot() {
  return (
    <ScreenError name="Events">
      <Suspense fallback={<div className="bg-slate-50" />}>
        <MobileEventsScreen />
      </Suspense>
    </ScreenError>
  );
}
