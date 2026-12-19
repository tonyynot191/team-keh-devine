import { Suspense } from "react";
import AppRouteLinkAdapter from "../AppRouteLinkAdapter";
import MobileProfileView from "./MobileProfileView";

export default function MobileProfileScreen({
  preview = false,
}: {
  preview?: boolean;
}) {
  return (
    <AppRouteLinkAdapter>
      <Suspense fallback={null}>
        <MobileProfileView preview={preview} />
      </Suspense>
    </AppRouteLinkAdapter>
  );
}
