import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Geist, Geist_Mono, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@research-homepage/components";
import { cn } from "@research-homepage/ui/lib/utils";
import { SITE_URL } from "./contact";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

const instrumentSansHeading = Instrument_Sans({ subsets: ["latin"], variable: "--font-heading" });

const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });

const title = "Research Homepage: a free website for your research";
const description =
  "I'm James, a software developer. I make websites for researchers and host them free, for good. Email me your ORCID iD to get one.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: title,
    template: "%s | Research Homepage",
  },
  description,
  keywords: [
    "researcher website",
    "academic website",
    "research lab website",
    "academic homepage",
    "publication list from ORCID",
    "free website for researchers",
  ],
  authors: [{ name: "James Dimonaco" }],
  creator: "James Dimonaco",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_GB",
    url: SITE_URL,
    siteName: "Research Homepage",
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: SITE_URL,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-GB"
      suppressHydrationWarning
      className={cn("font-sans", geist.variable, geistMono.variable, instrumentSansHeading.variable)}
    >
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
