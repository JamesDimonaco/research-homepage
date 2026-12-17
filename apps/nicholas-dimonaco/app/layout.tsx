import type { Metadata } from "next";
import { Geist_Mono, Instrument_Sans, Geist } from "next/font/google";
import "./globals.css";
import { ThemeProvider, SiteFooter, configureComponents } from "@research-homepage/components";
import { Analytics } from "@vercel/analytics/next";
import { urlForImage } from "@/sanity/lib/image";
import HeaderWrapper from "./components/HeaderWrapper";
import { PostHogProvider } from "./components/PostHogProvider";
import { cn } from "@research-homepage/ui/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const instrumentSansHeading = Instrument_Sans({subsets:['latin'],variable:'--font-heading'});

const geistMono = Geist_Mono({subsets:['latin'],variable:'--font-mono'});

// Configure the components package with our app's urlForImage function
configureComponents({
  urlForImage,
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nicholas.dimonaco.co.uk";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Dr. Nicholas Dimonaco | Computational Biologist",
    template: "%s | Dr. Nicholas Dimonaco",
  },
  description:
    "Dr. Nicholas Dimonaco is a computational biologist specialising in genomics, RNA biology, and bioinformatics. Browse his publications, research projects, datasets, and software tools.",
  keywords: [
    "computational biology",
    "bioinformatics",
    "genomics",
    "RNA biology",
    "research",
    "publications",
    "Nicholas Dimonaco",
  ],
  authors: [{ name: "Dr. Nicholas Dimonaco", url: siteUrl }],
  creator: "Dr. Nicholas Dimonaco",
  openGraph: {
    type: "website",
    locale: "en_GB",
    url: siteUrl,
    siteName: "Dr. Nicholas Dimonaco",
    title: "Dr. Nicholas Dimonaco | Computational Biologist",
    description:
      "Computational biologist specialising in genomics, RNA biology, and bioinformatics. Explore research, publications, and software tools.",
  },
  twitter: {
    card: "summary",
    title: "Dr. Nicholas Dimonaco | Computational Biologist",
    description:
      "Computational biologist specialising in genomics, RNA biology, and bioinformatics. Explore research, publications, and software tools.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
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
          <Analytics />
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <HeaderWrapper />
            <main className="min-h-screen">{children}</main>
            <SiteFooter />
          </ThemeProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}
