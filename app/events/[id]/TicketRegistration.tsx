"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatNaira } from "@/lib/format-naira";
import { useState } from "react";
import QRCode from "qrcode";

type TicketOption = {
  id: number;
  name: string;
  description: string | null;
  priceKobo: number;
  quantity: number;
  salesStart: string | null;
  salesEnd: string | null;
};

type IssuedTicket = {
  id: number;
  ticketNumber: string;
  qrToken: string;
  status: string;
};

type OrderResponse = {
  success?: boolean;
  message?: string;
  error?: string;
  available?: number;
  order?: {
    id: number;
    orderNumber: string;
    totalAmountKobo: number;
    status: string;
    paymentStatus: string;
    createdAt: string;
  };
  event?: {
    id: number;
    title: string;
  };
  ticketType?: {
    id: number;
    name: string;
  };
  tickets?: IssuedTicket[];
};

type Props = {
  eventId: number;
  ticketTypes: TicketOption[];
  maxTicketsPerOrder: number;
  allowMultipleTickets: boolean;
  loginHref?: string;
};

export default function TicketRegistration({
  eventId,
  ticketTypes,
  maxTicketsPerOrder,
  allowMultipleTickets,
  loginHref = "/login",
}: Props) {
  const router = useRouter();
  const [selectedTicketId, setSelectedTicketId] = useState(
    String(ticketTypes[0]?.id ?? "")
  );

  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<OrderResponse | null>(null);
  const [qrImages, setQrImages] = useState<string[]>([]);

  const selectedTicket = ticketTypes.find(
    (ticket) => String(ticket.id) === selectedTicketId
  );

  async function registerForTicket() {
    setError("");
    setResult(null);
    setQrImages([]);

    if (!selectedTicket) {
      setError("Please select a ticket category.");
      return;
    }

    if (
  !Number.isInteger(quantity) ||
  quantity < 1 ||
  quantity > maxTicketsPerOrder ||
  (!allowMultipleTickets && quantity > 1)
) {
  setError(
    !allowMultipleTickets
      ? "Only one ticket is allowed per order."
      : `Choose between 1 and ${maxTicketsPerOrder} tickets.`
  );
  return;
}
    setLoading(true);

    try {
      const response = await fetch(`/api/events/${eventId}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-team-keh-client": window.location.pathname.startsWith("/app") ? "app" : "web",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          ticketTypeId: selectedTicket.id,
          quantity,
        }),
      });

      const data = (await response.json()) as OrderResponse;
      if (response.ok) router.refresh();

      if (!response.ok) {
        if (response.status === 401) {
          setError(
            "Please log in with your student account before registering."
          );
        } else {
          setError(data.error || "Registration could not be completed.");
        }

        return;
      }

      setResult(data);

      if (
        data.tickets?.length &&
        data.tickets.every((ticket) => ticket.status === "CONFIRMED")
      ) {
        const images = await Promise.all(
          data.tickets.map((ticket) =>
            QRCode.toDataURL(ticket.qrToken, {
              width: 240,
              margin: 2,
              errorCorrectionLevel: "M",
            })
          )
        );

        setQrImages(images);
      }
    } catch {
      setError("A connection error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (result?.success && result.order) {
    const isFree = result.order.totalAmountKobo === 0;

    return (
      <div className="mt-6 min-w-0 space-y-5">
        <div
          className={`min-w-0 rounded-xl border p-4 ${
            isFree
              ? "border-green-200 bg-green-50"
              : "border-amber-200 bg-amber-50"
          }`}
        >
          <h3 className="font-bold text-gray-900">
            {isFree ? "Registration confirmed" : "Order created"}
          </h3>

          <p className="mt-2 break-words text-sm leading-6 text-gray-700">
            {result.message}
          </p>

          <div className="mt-4 space-y-2 text-sm text-gray-700">
            <p className="break-words">
              <strong>Order number:</strong> {result.order.orderNumber}
            </p>

            <p className="break-words">
              <strong>Ticket category:</strong> {result.ticketType?.name}
            </p>

            <p>
              <strong>Quantity:</strong> {result.tickets?.length ?? quantity}
            </p>

            <p>
              <strong>Total:</strong>{" "}
              {formatNaira(result.order.totalAmountKobo)}
            </p>

            <p>
              <strong>Order status:</strong> {result.order.status}
            </p>
          </div>
        </div>

        {isFree && qrImages.length > 0 && (
          <div className="min-w-0 space-y-4">
            <h3 className="font-bold text-gray-900">
              Your entry ticket QR codes
            </h3>

            {result.tickets?.map((ticket, index) => (
              <div
                key={ticket.id}
                className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 text-center"
              >
                <p className="font-semibold text-gray-900">
                  Ticket {index + 1}
                </p>

                <p className="mt-1 break-all text-xs text-gray-500">
                  {ticket.ticketNumber}
                </p>

                <img
                  src={qrImages[index]}
                  alt={`QR code for ticket ${ticket.ticketNumber}`}
                  className="mx-auto mt-3 h-60 w-60 max-w-full"
                />

                <p className="text-xs text-green-700">
                  Confirmed - present this QR code at the event entrance.
                </p>
              </div>
            ))}
          </div>
        )}

        {!isFree && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
            Your paid tickets are awaiting payment. Payment processing has not
            been activated yet. These tickets are not valid for entry until
            payment is verified.
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setResult(null);
            setQrImages([]);
            setError("");
          }}
          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          Register for another ticket
        </button>
      </div>
    );
  }

  return (
    <div className="mt-6 min-w-0 space-y-4">
      <div className="min-w-0">
        <label
          htmlFor="ticketType"
          className="mb-2 block text-sm font-semibold text-gray-700"
        >
          Select ticket category
        </label>

        <select
          id="ticketType"
          value={selectedTicketId}
          onChange={(event) => setSelectedTicketId(event.target.value)}
          className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm text-gray-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
        >
          {ticketTypes.map((ticket) => (
            <option key={ticket.id} value={ticket.id}>
              {ticket.name} - {formatNaira(ticket.priceKobo)}
            </option>
          ))}
        </select>
      </div>

      {selectedTicket?.description && (
        <p className="break-words text-sm leading-6 text-gray-600">
          {selectedTicket.description}
        </p>
      )}

      <div className="min-w-0">
        <label
          htmlFor="ticketQuantity"
          className="mb-2 block text-sm font-semibold text-gray-700"
        >
          Number of tickets
        </label>

        <select
          id="ticketQuantity"
          value={quantity}
          onChange={(event) => setQuantity(Number(event.target.value))}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm text-gray-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
        >
          {Array.from(
  { length: allowMultipleTickets ? maxTicketsPerOrder : 1 },
  (_, index) => index + 1
).map((number) => (
            <option
              key={number}
              value={number}
              disabled={number > (selectedTicket?.quantity ?? 0)}
            >
              {number} {number === 1 ? "ticket" : "tickets"}
            </option>
          ))}
        </select>
      </div>

      {selectedTicket && (
        <div className="min-w-0 rounded-lg bg-blue-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-blue-900">Price per ticket</span>

            <strong className="shrink-0 text-blue-950">
              {formatNaira(selectedTicket.priceKobo)}
            </strong>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 text-sm">
            <span className="text-blue-900">Quantity</span>

            <strong className="text-blue-950">{quantity}</strong>
          </div>

          <div className="mt-3 border-t border-blue-200 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-blue-950">Total</span>

              <strong className="shrink-0 text-lg text-blue-950">
                {formatNaira(selectedTicket.priceKobo * quantity)}
              </strong>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700"
        >
          {error}

          {error.includes("log in") && (
            <Link
              href={loginHref}
              className="ml-1 font-bold underline"
            >
              Log in
            </Link>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={registerForTicket}
        disabled={loading || !selectedTicket}
        className="w-full rounded-lg bg-blue-800 px-5 py-3 font-semibold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Processing registration..." : "Register for Ticket"}
      </button>

      <p className="text-xs leading-5 text-gray-500">
        You must be logged in with a student account. Free tickets are
        confirmed immediately. Paid orders remain pending until payment
        processing is connected and verified.
      </p>
    </div>
  );
}



