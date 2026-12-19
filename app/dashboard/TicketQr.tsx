"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function TicketQr({
  token,
  ticketNumber,
}: {
  token: string;
  ticketNumber: string;
}) {
  const [image, setImage] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    QRCode.toDataURL(token, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (active) setImage(url);
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="mt-4 min-w-0 rounded-xl border border-green-200 bg-green-50 p-3 text-center">
      <p className="font-semibold text-green-900">Confirmed entry ticket</p>
      <p className="mt-1 break-all text-xs text-green-800">{ticketNumber}</p>

      {image ? (
        <img
          src={image}
          alt={`Entry QR code for ${ticketNumber}`}
          className="mx-auto mt-3 aspect-square w-full max-w-60 rounded-lg bg-white"
        />
      ) : error ? (
        <p className="mt-3 text-sm text-red-700">
          Unable to display the QR code. Please refresh the page.
        </p>
      ) : (
        <p className="mt-3 text-sm text-green-800">Preparing your QR code...</p>
      )}

      <p className="mt-2 text-xs text-green-800">
        Present this QR code to the event organizer for verification.
      </p>
    </div>
  );
}
