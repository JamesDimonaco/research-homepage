import { SiteFooter, SkipLink } from "@research-homepage/components";
import HeaderWrapper from "../components/HeaderWrapper";

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <SkipLink />
      <HeaderWrapper />
      <main id="main" tabIndex={-1} className="min-h-screen outline-none">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
