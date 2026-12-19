"use client";

import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Camera, X } from "lucide-react";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_FILE = 10 * 1024 * 1024;
const MAX_SIDE = 8000;
const VIEW = 280; // crop circle, in CSS pixels
const OUT = 512; // saved picture, in pixels

type Picked = { src: string; width: number; height: number };

export default function ProfilePhoto({
  name,
  imageUrl,
  className = "h-24 w-24 text-3xl",
}: {
  name: string;
  imageUrl: string | null;
  className?: string;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef(0);
  const [url, setUrl] = useState(imageUrl);
  const [menu, setMenu] = useState(false);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const base = picked ? Math.max(VIEW / picked.width, VIEW / picked.height) : 1;

  function clamp(x: number, y: number, z: number) {
    if (!picked) return { x: 0, y: 0 };
    const limitX = Math.max(0, (picked.width * base * z - VIEW) / 2);
    const limitY = Math.max(0, (picked.height * base * z - VIEW) / 2);
    return { x: Math.min(limitX, Math.max(-limitX, x)), y: Math.min(limitY, Math.max(-limitY, y)) };
  }

  function changeZoom(next: number) {
    const z = Math.min(4, Math.max(1, next));
    setZoom(z);
    setPos((p) => clamp(p.x, p.y, z));
  }

  function close() {
    if (busy) return;
    if (picked) URL.revokeObjectURL(picked.src);
    setPicked(null);
    setMessage("");
  }

  useEffect(() => {
    if (!picked && !menu) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || busy) return;
      if (picked) URL.revokeObjectURL(picked.src);
      setPicked(null);
      setMenu(false);
      setMessage("");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [picked, menu, busy]);

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setMenu(false);
    if (!file) return;
    if (!TYPES.includes(file.type)) {
      setMessage("Choose a JPG, PNG, WEBP or AVIF picture.");
      return;
    }
    if (file.size > MAX_FILE) {
      setMessage("That picture is larger than 10 MB.");
      return;
    }
    const src = URL.createObjectURL(file);
    const probe = new window.Image();
    probe.onload = () => {
      if (probe.naturalWidth > MAX_SIDE || probe.naturalHeight > MAX_SIDE) {
        URL.revokeObjectURL(src);
        setMessage("That picture is too large. Choose one under 8000 pixels wide.");
        return;
      }
      setMessage("");
      setZoom(1);
      setPos({ x: 0, y: 0 });
      setPicked({ src, width: probe.naturalWidth, height: probe.naturalHeight });
    };
    probe.onerror = () => {
      URL.revokeObjectURL(src);
      setMessage("That file could not be read as a picture.");
    };
    probe.src = src;
  }

  function down(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    pinch.current = 0;
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const last = pointers.current.get(event.pointerId);
    if (!last) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.current.values()];
    if (points.length === 2) {
      const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      if (pinch.current) changeZoom(zoom * (distance / pinch.current));
      pinch.current = distance;
      return;
    }
    setPos((p) => clamp(p.x + event.clientX - last.x, p.y + event.clientY - last.y, zoom));
  }

  function up(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    pinch.current = 0;
  }

  async function save() {
    const image = imageRef.current;
    if (!picked || !image || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const scale = base * zoom;
      const size = VIEW / scale;
      const canvas = document.createElement("canvas");
      canvas.width = OUT;
      canvas.height = OUT;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not prepare the picture.");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, OUT, OUT);
      context.drawImage(
        image,
        picked.width / 2 - (VIEW / 2 + pos.x) / scale,
        picked.height / 2 - (VIEW / 2 + pos.y) / scale,
        size,
        size,
        0,
        0,
        OUT,
        OUT
      );
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.9)
      );
      if (!blob) throw new Error("Your browser could not prepare the picture.");

      const form = new FormData();
      form.append("image", new File([blob], "profile.jpg", { type: "image/jpeg" }));
      const response = await fetch("/api/profile/image", {
        method: "POST",
        headers: {
          "x-team-keh-client": window.location.pathname.startsWith("/app") ? "app" : "web",
        },
        body: form,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "The picture could not be saved. Try again.");
      }
      setUrl(data.profileImageUrl);
      window.dispatchEvent(new CustomEvent("tkd:profile-updated", { detail: data.profileImageUrl }));
      URL.revokeObjectURL(picked.src);
      setPicked(null);
      setMessage("Profile picture updated.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The picture could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setMenu(false);
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/profile/image", {
        method: "DELETE",
        headers: {
          "x-team-keh-client": window.location.pathname.startsWith("/app") ? "app" : "web",
        },
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) throw new Error(data?.message || "Could not remove the picture.");
      setUrl(null);
      window.dispatchEvent(new CustomEvent("tkd:profile-updated", { detail: null }));
      setMessage("Profile picture removed.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove the picture.");
    } finally {
      setBusy(false);
    }
  }

  const initial = (name || "S").charAt(0).toUpperCase();

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        aria-label="Change profile picture"
        disabled={busy}
        onClick={() => (url ? setMenu(true) : input.current?.click())}
        className={`relative flex shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-900 ring-4 ring-white/30 ${className}`}
      >
        {url ? (
          <img src={url} alt="" className="h-full w-full rounded-full object-cover" />
        ) : (
          initial
        )}
        <span className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-blue-700 text-white">
          <Camera size={15} aria-hidden="true" />
        </span>
      </button>
      <input ref={input} type="file" accept={TYPES.join(",")} onChange={choose} className="hidden" />
      <p role="status" className="mt-2 min-h-5 text-center text-xs text-white/90">
        {!picked && message}
      </p>

      {menu &&
        createPortal(
          <div className="fixed inset-0 z-[70] flex items-end bg-black/50" onClick={() => setMenu(false)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Profile picture options"
              onClick={(event) => event.stopPropagation()}
              className="mx-auto w-full max-w-md rounded-t-3xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
            >
              <button type="button" onClick={() => input.current?.click()} className="min-h-12 w-full rounded-xl px-4 text-left font-semibold text-slate-900 hover:bg-slate-100">
                Choose a new picture
              </button>
              <button type="button" onClick={() => void remove()} className="min-h-12 w-full rounded-xl px-4 text-left font-semibold text-red-700 hover:bg-slate-100">
                Remove picture
              </button>
              <button type="button" onClick={() => setMenu(false)} className="min-h-12 w-full rounded-xl px-4 text-left font-semibold text-slate-600 hover:bg-slate-100">
                Cancel
              </button>
            </div>
          </div>,
          document.body
        )}

      {picked &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Adjust profile picture"
            data-keep-light
            className="fixed inset-0 z-[70] flex flex-col bg-black pt-[env(safe-area-inset-top)] text-white"
          >
            <div className="flex items-center justify-between px-4 py-3">
              <button type="button" aria-label="Cancel" onClick={close} disabled={busy} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10">
                <X size={22} />
              </button>
              <h2 className="text-base font-bold">Move and scale</h2>
              <span className="w-11" />
            </div>
            <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4">
              <div
                tabIndex={0}
                role="application"
                aria-label="Drag to position, use the slider to zoom"
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
                onWheel={(event) => changeZoom(zoom - event.deltaY / 500)}
                onKeyDown={(event) => {
                  const step = 12;
                  const d = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[event.key];
                  if (d) setPos((p) => clamp(p.x + d[0], p.y + d[1], zoom));
                }}
                style={{ width: VIEW, height: VIEW, touchAction: "none" }}
                className="relative overflow-hidden rounded-full bg-neutral-900 outline-none ring-2 ring-white/70 focus-visible:ring-4"
              >
                <img
                  ref={imageRef}
                  src={picked.src}
                  alt="Selected picture preview"
                  draggable={false}
                  style={{
                    width: picked.width * base * zoom,
                    height: picked.height * base * zoom,
                    maxWidth: "none",
                    position: "absolute",
                    left: VIEW / 2 + pos.x - (picked.width * base * zoom) / 2,
                    top: VIEW / 2 + pos.y - (picked.height * base * zoom) / 2,
                    userSelect: "none",
                  }}
                />
              </div>
              <label className="flex w-full max-w-xs items-center gap-3 text-sm">
                Zoom
                <input type="range" min={1} max={4} step={0.01} value={zoom} onChange={(event) => changeZoom(Number(event.target.value))} className="w-full" />
              </label>
              <p role="alert" className="min-h-5 text-center text-sm text-red-300">{message}</p>
            </div>
            <div className="flex gap-3 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <button type="button" onClick={close} disabled={busy} className="min-h-12 flex-1 rounded-xl border border-white/30 font-bold disabled:opacity-50">
                Cancel
              </button>
              <button type="button" onClick={() => void save()} disabled={busy} className="min-h-12 flex-1 rounded-xl bg-blue-600 font-bold text-white disabled:opacity-50">
                {busy ? "Saving..." : message ? "Try again" : "Done"}
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
