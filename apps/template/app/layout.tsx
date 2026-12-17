import type { Metadata } from "next";
import { Geist_Mono, Instrument_Sans, Geist } from "next/font/google";
import "./globals.css";
import { ThemeProvider, SiteFooter, configureComponents } from "@research-homepage/components";
import { urlForImage } from "@/sanity/lib/image";
import HeaderWrapper from "./components/HeaderWrapper";
import { PostHogProvider } from "./components/PostHogProvider";
import { cn } from "@research-homepage/ui/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const instrumentSansHeading = Instrument_Sans({subsets:['latin'],variable:'--font-heading'});

const geistMono = Geist_Mono({subsets:['latin'],variable:'--font-mono'});

// Configure shared components with app-specific dependencies
configureComponents({ urlForImage });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://yourname.example.com";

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
  openGraph: {
    type: "website",
    locale: "en_GB",
    url: siteUrl,
    // TODO: Update siteName and title with your name
    siteName: "Researcher Name",
    title: "Researcher Name | Academic Homepage",
    description:
      "Academic homepage showcasing research, publications, and projects.",
  },
  twitter: {
    card: "summary",
    // TODO: Update title with your name
    title: "Researcher Name | Academic Homepage",
    description:
      "Academic homepage showcasing research, publications, and projects.",
  },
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
            <HeaderWrapper />
            <main>{children}</main>
            <SiteFooter />
          </ThemeProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}
