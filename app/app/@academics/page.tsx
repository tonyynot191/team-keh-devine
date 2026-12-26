import { Suspense } from "react";
import ScreenError from "../ScreenError";
import MobileAcademicsScreen from "../MobileAcademicsScreen";
import AppRouteLinkAdapter from "../AppRouteLinkAdapter";

export default function Slot() {
  return (
    <ScreenError name="Academics">
      <Suspense fallback={<div className="bg-slate-50" />}>
        <AppRouteLinkAdapter><MobileAcademicsScreen /></AppRouteLinkAdapter>
      </Suspense>
    </ScreenError>
  );
}
