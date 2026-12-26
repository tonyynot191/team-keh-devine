import { Suspense } from "react";
import ScreenError from "../ScreenError";
import HomeScreen from "../screens/HomeScreen";

export default function Slot() {
  return (
    <ScreenError name="Home">
      <Suspense fallback={<div className="bg-slate-50" />}>
        <HomeScreen />
      </Suspense>
    </ScreenError>
  );
}
