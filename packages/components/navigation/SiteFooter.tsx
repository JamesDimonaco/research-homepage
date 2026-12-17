import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t">
      <div className="container mx-auto px-4 py-6 text-sm text-muted-foreground md:px-6 lg:px-8">
        <Link
          href="https://research-homepage-demo.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="text-link inline-block py-1"
        >
          Site by James Dimonaco
          <span className="sr-only"> (opens in a new tab)</span>
        </Link>
      </div>
    </footer>
  );
}
