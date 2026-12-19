"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type TransitionEvent,
  type MouseEvent,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import AppBottomNavigation from "./AppBottomNavigation";
import { AppSwipeNavigationContext } from "./AppSwipeNavigationContext";
import { openTab } from "./openTab";

const pages = [
  "/app",
  "/app/academics",
  "/app/events",
  "/app/services",
  "/app/profile",
];

type Props = {
  children: ReactNode;
  home: ReactNode;
  academics: ReactNode;
  events: ReactNode;
  services: ReactNode;
  profile: ReactNode;
};

type TouchStart = {
  x: number;
  y: number;
  width: number;
  time: number;
};

export default function AppSwipeNavigation({
  children,
  home,
  academics,
  events,
  services,
  profile,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const screenRefs = useRef<Array<HTMLElement | null>>([]);
  const startRef = useRef<TouchStart | null>(null);
  const horizontalRef = useRef(false);
  const rejectedRef = useRef(false);
  const pendingPathRef = useRef<string | null>(null);

  const timerRef = useRef<number | undefined>(undefined);

  const [swipeProgress, setSwipeProgress] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [activeHeight, setActiveHeight] = useState(0);

  const activeIndex = pages.indexOf(pathname);
  const progress =
    activeIndex === -1 ? null : swipeProgress ?? activeIndex;

  function finishSwipe() {
    const destination = pendingPathRef.current;
    if (!destination) return;

    pendingPathRef.current = null;
    window.clearTimeout(timerRef.current);

    // Signed out, the Profile preview is empty: let the server redirect to login.
    if (destination === "/app/profile" && !screenRefs.current[4]?.querySelector("main")) {
      router.push(destination);
      return;
    }

    openTab(destination);
  }

  useEffect(() => {
    startRef.current = null;
    horizontalRef.current = false;
    rejectedRef.current = false;
    pendingPathRef.current = null;

    setIsDragging(false);
    setSwipeProgress(null);
    window.clearTimeout(timerRef.current);
    screenRefs.current.forEach((screen) => screen && (screen.style.transform = ""));
    if (activeIndex !== -1) window.scrollTo(0, 0);

    const track = trackRef.current;

    if (track && activeIndex !== -1) {
      track.style.transition = "none";
      track.style.transform =
        `translate3d(-${activeIndex * 20}%, 0, 0)`;
    }
  }, [pathname, activeIndex]);

  // Measure the current screen so a taller neighbouring screen
  // does not leave unnecessary blank space below the active screen.
  useEffect(() => {
    if (activeIndex === -1) return;

    const activeScreen = screenRefs.current[activeIndex];
    if (!activeScreen) return;

    const updateHeight = () => {
      setActiveHeight(activeScreen.offsetHeight);
    };

    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(activeScreen);

    return () => observer.disconnect();
  }, [activeIndex]);

  useEffect(() => {
    const container = containerRef.current;
    const track = trackRef.current;

    if (!container || !track || activeIndex === -1) return;

    function onTouchStart(event: TouchEvent) {
      if (pendingPathRef.current) return;

      if (event.touches.length !== 1) {
        if (horizontalRef.current) onTouchCancel();
        startRef.current = null;
        return;
      }

      const target = event.target;

      if (
        target instanceof Element &&
        target.closest(
          "input, textarea, select, label, [contenteditable='true'], [data-no-swipe='true'], .overflow-x-auto, [data-guest-home]"
        )
      ) {
        startRef.current = null;
        return;
      }

      const touch = event.touches[0];

      startRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        width: container!.clientWidth,
        time: Date.now(),
      };

      horizontalRef.current = false;
      rejectedRef.current = false;

      track!.style.transition = "none";
    }

    function onTouchMove(event: TouchEvent) {
      const start = startRef.current;

      if (!start || event.touches.length !== 1 || rejectedRef.current) {
        return;
      }

      const touch = event.touches[0];
      const deltaX = touch.clientX - start.x;
      const deltaY = touch.clientY - start.y;

      if (!horizontalRef.current) {
        if (
          Math.abs(deltaY) > 10 &&
          Math.abs(deltaY) > Math.abs(deltaX) * 1.15
        ) {
          rejectedRef.current = true;
          startRef.current = null;
          return;
        }

        if (
          Math.abs(deltaX) < 8 ||
          Math.abs(deltaX) < Math.abs(deltaY) * 1.2
        ) {
          return;
        }

        horizontalRef.current = true;
        // Show neighbouring screens from their top, even when scrolled down.
        screenRefs.current.forEach((screen, index) => {
          if (screen && index !== activeIndex) {
            screen.style.transform = `translateY(${window.scrollY}px)`;
          }
        });
        setIsDragging(true);
      }

      if (horizontalRef.current) {
        event.preventDefault();

        const nextIndex =
          deltaX < 0 ? activeIndex + 1 : activeIndex - 1;

        const visualDelta =
          nextIndex < 0 || nextIndex >= pages.length
            ? deltaX * 0.2
            : deltaX;

        // Move the screen track directly with the finger.
        track!.style.transform =
          `translate3d(calc(-${activeIndex * 20}% + ${visualDelta}px), 0, 0)`;

        // Keep the bottom navigation colour synchronized.
        const nextProgress = Math.max(
          0,
          Math.min(4, activeIndex - visualDelta / start.width),
        );

        setSwipeProgress(nextProgress);
      }
    }

    function animateTrack(transform: string) {
      track!.style.transition =
        "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)";

      requestAnimationFrame(() => {
        if (trackRef.current) {
          trackRef.current.style.transform = transform;
        }
      });
    }

    function onTouchEnd(event: TouchEvent) {
      const start = startRef.current;
      if (!start) return;

      const touch = event.changedTouches[0];
      if (!touch) return;

      const deltaX = touch.clientX - start.x;
      const deltaY = touch.clientY - start.y;
      const elapsed = Math.max(1, Date.now() - start.time);
      const distance = Math.abs(deltaX);
      const velocity = distance / elapsed;

      startRef.current = null;

      const threshold = Math.max(50, start.width * 0.16);

      const shouldNavigate =
        horizontalRef.current &&
        (distance >= threshold ||
          (distance >= 30 && velocity >= 0.55)) &&
        distance > Math.abs(deltaY) * 1.2;

      horizontalRef.current = false;
      rejectedRef.current = false;
      setIsDragging(false);

      if (shouldNavigate) {
        const nextIndex =
          deltaX < 0 ? activeIndex + 1 : activeIndex - 1;

        if (nextIndex >= 0 && nextIndex < pages.length) {
          pendingPathRef.current = pages[nextIndex];
          setSwipeProgress(nextIndex);

          animateTrack(
            `translate3d(-${nextIndex * 20}%, 0, 0)`,
          );
          // Fallback in case transitionend never fires.
          timerRef.current = window.setTimeout(finishSwipe, 360);
          return;
        }
      }

      pendingPathRef.current = null;
      setSwipeProgress(activeIndex);

      animateTrack(
        `translate3d(-${activeIndex * 20}%, 0, 0)`,
      );
    }

    function onTouchCancel() {
      startRef.current = null;
      horizontalRef.current = false;
      rejectedRef.current = false;
      pendingPathRef.current = null;

      setIsDragging(false);
      setSwipeProgress(activeIndex);

      animateTrack(
        `translate3d(-${activeIndex * 20}%, 0, 0)`,
      );
    }

    container.addEventListener("touchstart", onTouchStart, {
      passive: true,
    });

    container.addEventListener("touchmove", onTouchMove, {
      passive: false,
    });

    container.addEventListener("touchend", onTouchEnd, {
      passive: true,
    });

    container.addEventListener("touchcancel", onTouchCancel, {
      passive: true,
    });

    return () => {
      container.removeEventListener("touchstart", onTouchStart);
      container.removeEventListener("touchmove", onTouchMove);
      container.removeEventListener("touchend", onTouchEnd);
      container.removeEventListener("touchcancel", onTouchCancel);
    };
  }, [activeIndex]);

  function handleTransitionEnd(event: TransitionEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.propertyName !== "transform") return;

    finishSwipe();
  }

  // Links between tabs switch screens without refetching them.
  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const href = (event.target as Element).closest("a")?.getAttribute("href");
    if (!href || href.includes("#") || !pages.includes(href.split("?")[0])) return;
    if (href === "/app/profile" && !screenRefs.current[4]?.querySelector("main")) return;
    event.preventDefault();
    openTab(href);
  }

  if (activeIndex === -1) {
    return (
      <AppSwipeNavigationContext.Provider
        value={{ progress: null, isDragging: false }}
      >
        <div className="min-h-screen">{children}</div>
        <AppBottomNavigation />
      </AppSwipeNavigationContext.Provider>
    );
  }

  const screens = [home, academics, events, services, profile];

  return (
    <AppSwipeNavigationContext.Provider
      value={{ progress, isDragging }}
    >
      <div
        ref={containerRef}
        data-app-swipe="true"
        onClickCapture={handleClick}
        className="relative w-full"
        style={{
          height: activeHeight > 0 ? `${activeHeight}px` : undefined,
          overflow: "clip",
          touchAction: "pan-y",
          overscrollBehaviorX: "contain",
        }}
      >
        <div
          ref={trackRef}
          className="flex w-[500%] items-start"
          onTransitionEnd={handleTransitionEnd}
          style={{
            transform: `translate3d(-${activeIndex * 20}%, 0, 0)`,
            transition: "none",
            userSelect: isDragging ? "none" : "auto",
            willChange: "transform",
          }}
        >
          {screens.map((screen, index) => (
            <section
              key={pages[index]}
              ref={(node) => {
                screenRefs.current[index] = node;
              }}
              className="min-w-0"
              style={{
                width: "20%",
                flex: "0 0 20%",
                overflowX: "hidden",
              }}
              inert={index !== activeIndex}
            >
              {screen}
            </section>
          ))}
        </div>
      </div>

      <AppBottomNavigation />
    </AppSwipeNavigationContext.Provider>
  );
}
