"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Button,
} from "@research-homepage/ui";
import { RiMenuLine } from "@remixicon/react";
import { ThemeToggle } from "./ThemeToggle";

interface ContentCounts {
  projects: number;
  conferences: number;
  publications: number;
  datasets: number;
  news: number;
  tools: number;
  blog: number;
  team?: number;
}

interface HeaderProps {
  /** The site/researcher name to display in the header */
  siteName: string;
  /** Counts of content types to conditionally show nav items */
  contentCounts: ContentCounts;
}

const NAV_ITEMS: { href: string; label: string; key?: keyof ContentCounts }[] = [
  { href: "/", label: "Home" },
  { href: "/publications", label: "Publications", key: "publications" },
  { href: "/team", label: "Team", key: "team" },
  { href: "/projects", label: "Projects", key: "projects" },
  { href: "/conferences", label: "Talks", key: "conferences" },
  { href: "/datasets", label: "Data", key: "datasets" },
  { href: "/tools", label: "Tools", key: "tools" },
  { href: "/blog", label: "Blog", key: "blog" },
  { href: "/news", label: "News", key: "news" },
];

const Header = ({ siteName, contentCounts }: HeaderProps) => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const navItems = NAV_ITEMS.filter(
    (item) => !item.key || (contentCounts[item.key] || 0) > 0,
  );
  const isCurrent = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/90 backdrop-blur-sm">
      <div className="container mx-auto flex h-14 items-center justify-between gap-6 px-4 md:px-6 lg:px-8">
        <Link href="/" className="py-2 font-heading text-base font-semibold tracking-tight">
          {siteName}
        </Link>

        <div className="hidden items-center gap-6 lg:flex">
          <nav aria-label="Main" className="flex items-center gap-6">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrent(item.href) ? "page" : undefined}
                className="py-2 text-sm text-muted-foreground underline-offset-8 transition-colors hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:underline aria-[current=page]:decoration-primary aria-[current=page]:decoration-2"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <ThemeToggle />
        </div>

        <div className="flex items-center gap-1 lg:hidden">
          <ThemeToggle />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu">
                <RiMenuLine />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>{siteName}</SheetTitle>
              </SheetHeader>
              <nav aria-label="Main" className="flex flex-col px-4">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={isCurrent(item.href) ? "page" : undefined}
                    className="border-b py-3 font-heading text-lg text-muted-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};

export default Header;
