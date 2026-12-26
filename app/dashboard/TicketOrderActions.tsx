
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function TicketOrderActions({
  orderId,
  expiresAt,
}: {
  orderId: number;
  expiresAt: string | Date | null;
}) {
  const router = useRouter();
  const [remaining, setRemaining] = useState<number | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!expiresAt) return;

    const expiry = new Date(expiresAt).getTime();

    function updateCountdown() {
      setRemaining(Math.max(0, Math.floor((expiry - Date.now()) / 1000)));
    }

    updateCountdown();

    const interval = window.setInterval(updateCountdown, 1000);

    return () => window.clearInterval(interval);
  }, [expiresAt]);

  async function cancelOrder() {
    if (cancelling) return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this unpaid ticket order?"
    );

    if (!confirmed) return;

    setCancelling(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/ticket-orders/${orderId}/cancel`,
        {
          method: "POST",
          headers: {
            "x-team-keh-client": window.location.pathname.startsWith("/app") ? "app" : "web",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Unable to cancel this order.");
        router.refresh();
        return;
      }

      setMessage(
        "Order cancelled successfully. Ticket spaces have been released."
      );
      router.refresh();
    } catch {
      setMessage("A network error occurred. Please try again.");
    } finally {
      setCancelling(false);
    }
  }

  const cancelButton = (
    <button
      type="button"
      onClick={cancelOrder}
      disabled={cancelling || remaining === 0}
      className="ticket-cancel-button mt-3 rounded-lg bg-red-700 px-4 py-2 text-sm font-extrabold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
      style={{
        color: "#ffffff",
        WebkitTextFillColor: "#ffffff",
        fontWeight: 800,
      }}
    >
      {cancelling ? "Cancelling..." : "Cancel unpaid order"}
    </button>
  );

  if (remaining === null) {
    return (
      <div className="mt-4">
        {cancelButton}

        {message && (
          <p
            className="mt-2 text-sm font-bold"
            style={{
              color: "#334155",
              WebkitTextFillColor: "#334155",
            }}
          >
            {message}
          </p>
        )}
      </div>
    );
  }

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  return (
    <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4">
      {remaining > 0 ? (
        <p
          className="ticket-warning-text text-sm font-extrabold"
          style={{
            color: "#713f12",
            WebkitTextFillColor: "#713f12",
            fontWeight: 800,
          }}
        >
          Reservation expires in: {minutes}m {seconds}s
        </p>
      ) : (
        <p
          className="ticket-warning-text text-sm font-extrabold"
          style={{
            color: "#713f12",
            WebkitTextFillColor: "#713f12",
            fontWeight: 800,
          }}
        >
          Reservation expired. Ticket availability will be released during
          expiry processing.
        </p>
      )}

      {cancelButton}

      {message && (
        <p
          className="mt-2 text-sm font-bold"
          style={{
            color: "#713f12",
            WebkitTextFillColor: "#713f12",
          }}
        >
          {message}
        </p>
      )}
    </div>
  );
}

