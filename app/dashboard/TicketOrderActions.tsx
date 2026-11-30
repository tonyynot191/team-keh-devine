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
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Unable to cancel this order.");
        router.refresh();
        return;
      }

      setMessage("Order cancelled successfully. Ticket spaces have been released.");
      router.refresh();
    } catch {
      setMessage("A network error occurred. Please try again.");
    } finally {
      setCancelling(false);
    }
  }

  if (remaining === null) {
    return (
      <div className="mt-4">
        <button
          type="button"
          onClick={cancelOrder}
          disabled={cancelling}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          {cancelling ? "Cancelling..." : "Cancel unpaid order"}
        </button>

        {message && (
          <p className="mt-2 text-sm text-slate-600">{message}</p>
        )}
      </div>
    );
  }

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  return (
    <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
      {remaining > 0 ? (
        <p className="text-sm font-semibold text-amber-900">
          Reservation expires in: {minutes}m {seconds}s
        </p>
      ) : (
        <p className="text-sm font-semibold text-amber-900">
          Reservation expired. Ticket availability will be released during expiry processing.
        </p>
      )}

      <button
        type="button"
        onClick={cancelOrder}
        disabled={cancelling || remaining === 0}
        className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
      >
        {cancelling ? "Cancelling..." : "Cancel unpaid order"}
      </button>

      {message && (
        <p className="mt-2 text-sm text-slate-700">{message}</p>
      )}
    </div>
  );
}