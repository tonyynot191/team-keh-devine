import { Suspense } from "react";
import ScreenError from "../ScreenError";
import MobileServicesScreen from "../screens/MobileServicesScreen";

export default function Slot() {
  return (
    <ScreenError name="Services">
      <Suspense fallback={<div className="bg-slate-50" />}>
        <MobileServicesScreen />
      </Suspense>
    </ScreenError>
  );
}
