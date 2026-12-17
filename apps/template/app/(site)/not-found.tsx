import Link from "next/link";
import { Button } from "@research-homepage/ui";

export default function NotFound() {
  return (
    <div className="container mx-auto px-4 py-24 md:px-6 lg:px-8">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="mt-3 text-4xl font-semibold md:text-5xl">Page not found</h1>
      <p className="mt-4 max-w-[65ch] text-lg text-muted-foreground">
        This page does not exist, or it has moved.
      </p>
      <Button asChild size="lg" className="mt-8">
        <Link href="/">Go to the home page</Link>
      </Button>
    </div>
  );
}
