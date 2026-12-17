// Sanity date-only strings parse as UTC midnight, so format in UTC to keep the day.
// A missing or malformed date gives "", because format() throws on an invalid date.
const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
  return (iso?: string | null) => {
    const date = iso ? new Date(iso) : null;
    return date && !isNaN(date.getTime()) ? format.format(date) : "";
  };
};

/** 5 March 2025 */
export const formatDate = formatter({ day: "numeric", month: "long", year: "numeric" });

/** Mar 2025 */
export const formatMonth = formatter({ month: "short", year: "numeric" });

export const formatNumber = (n: number) => n.toLocaleString("en-GB");

/** "under_review" -> "Under review" */
export const humanise = (value: string) => {
  const words = value.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};
