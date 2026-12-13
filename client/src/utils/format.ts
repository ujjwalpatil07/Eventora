const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export function money(paise: number) {
  // Format integer and fractional parts separately to avoid rounding large paise values.
  const whole = inr.format(Math.floor(paise / 100));
  return paise % 100
    ? whole + "." + String(paise % 100).padStart(2, "0")
    : whole;
}
export function paise(value: string) {
  const [whole, fraction = ""] = value.split(".");
  const amount = Number(whole + fraction.padEnd(2, "0"));
  return /^\d+(\.\d{1,2})?$/.test(value) && Number.isSafeInteger(amount)
    ? amount
    : NaN;
}
export function dateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
