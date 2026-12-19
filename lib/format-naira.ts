// Prices are stored in kobo. One formatter for every screen.
export function formatNaira(kobo: number) {
  if (kobo === 0) return "Free";
  const naira = kobo / 100;

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: Number.isInteger(naira) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(naira);
}
