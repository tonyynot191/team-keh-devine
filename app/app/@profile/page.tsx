import { Suspense } from "react";
import ScreenError from "../ScreenError";
import MobileProfileScreen from "../screens/MobileProfileScreen";

export default function Slot() {
  return (
    <ScreenError name="Your profile">
      <Suspense fallback={<div className="bg-slate-50" />}>
        <MobileProfileScreen preview />
      </Suspense>
    </ScreenError>
  );
}
