"use client";

import { createContext, useContext } from "react";

export type AppSwipeNavigationState = {
  progress: number | null;
  isDragging: boolean;
};

export const AppSwipeNavigationContext =
  createContext<AppSwipeNavigationState>({
    progress: null,
    isDragging: false,
  });

export function useAppSwipeNavigation() {
  return useContext(AppSwipeNavigationContext);
}
