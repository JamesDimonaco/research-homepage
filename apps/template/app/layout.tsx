import type { Metadata } from "next";
import { Geist_Mono, Instrument_Sans, Geist } from "next/font/google";
import "./globals.css";
import { ThemeProvider, configureComponents } from "@research-homepage/components";
import { urlForImage } from "@/sanity/lib/image";
import { PostHogProvider } from "./components/PostHogProvider";
import { siteUrl } from "./site";
import { cn } from "@research-homepage/ui/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const instrumentSansHeading = Instrument_Sans({subsets:['latin'],variable:'--font-heading'});

const geistMono = Geist_Mono({subsets:['latin'],variable:'--font-mono'});

// Configure shared components with app-specific dependencies
configureComponents({ urlForImage });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    // TODO: Replace "Researcher Name" and "Field" with your own
    default: "Researcher Name | Academic Homepage",
    template: "%s | Researcher Name",
  },
  // TODO: Write a description mentioning your field, research focus, and institution
  description:
    "Academic homepage showcasing research, publications, and projects.",
  // "./" is the address of the page being viewed.
  alternates: { canonical: "./" },
  // Title and description are left out so each page shares its own.
  openGraph: {
    type: "website",
    locale: "en_GB",
    url: "./",
    // TODO: Update siteName with your name
    siteName: "Researcher Name",
  },
  twitter: { card: "summary_large_image" },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={cn( geistMono.variable, "font-sans", geist.variable, instrumentSansHeading.variable)}>
      <body>
        <PostHogProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {children}
          </ThemeProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}
