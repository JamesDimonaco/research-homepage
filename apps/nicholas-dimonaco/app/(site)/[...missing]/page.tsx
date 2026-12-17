import { notFound } from "next/navigation";

// Sends unknown URLs to this group's not-found page, so a 404 keeps the site header and footer.
export default function Missing() {
  notFound();
}
