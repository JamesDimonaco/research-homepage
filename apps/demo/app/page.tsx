import Image from "next/image";
import { Button } from "@research-homepage/ui";
import { serializeJsonLd } from "@research-homepage/cms";
import { ThemeToggle } from "@research-homepage/components";
import exampleSite from "../public/example-site.png";
import { EMAIL, SITE_URL } from "./contact";
import { EmailBuilder } from "./components/EmailBuilder";
import { LookPicker } from "./components/LookPicker";
import { TrackedLink } from "./components/TrackedLink";

const NICHOLAS_URL = "https://nicholas.dimonaco.co.uk";
const MYETAL_URL = "https://myetal.app";
const TAXON_SYNC_URL = "https://www.taxonsync.org";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Research Homepage",
      description: "Free websites for researchers, made and hosted by James Dimonaco.",
      publisher: { "@id": `${SITE_URL}/#james` },
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#james`,
      name: "James Dimonaco",
      jobTitle: "Software developer",
      email: EMAIL,
    },
  ],
};

const tools = [
  {
    name: "MyEtAl",
    href: MYETAL_URL,
    domain: "myetal.app",
    text: "One QR code for your papers. Put it on a poster or slide, and whoever scans it gets your paper or reading list. No app to install. I built it with Nicholas.",
  },
  {
    name: "Taxon Sync",
    href: TAXON_SYNC_URL,
    domain: "taxonsync.org",
    text: "Type a bacterial name and see what NCBI, GTDB, SILVA, Greengenes2 and eHOMD call it now. Paste a list to translate up to 2,000 names.",
  },
];

const siteRows = [
  ["Publications", "Pulled in from your ORCID iD, using OpenAlex data. Paste a DOI to add one that's missing."],
  ["Citation numbers", "Your citation count and h-index, above your papers."],
  ["Cite button", "On every paper. It copies the BibTeX."],
  ["More pages", "Projects, talks, datasets, tools, news and a blog."],
  ["About you", "Your CV and research interests."],
  ["Light and dark", "Visitors can switch between the two."],
  ["An editor", "You change things yourself, without asking me."],
];

const steps = [
  ["You email me", "Your name and ORCID iD are enough."],
  ["I create your site", "Then I send you a login for the editor."],
  ["You fill it in", "Import your papers, add your text and pictures, and it's live."],
];

const DOMAIN_CHOICE = "Bring your own domain, or use a free subdomain.";

const plans = [
  {
    name: "Do it yourself",
    price: "Free",
    bigPrice: true,
    audience: "For one researcher",
    rows: [
      ["Who sets it up", "I create the site. You fill it in with the editor."],
      ["Your papers", "You import them from your ORCID iD."],
      ["Hosting", `Free, for good. ${DOMAIN_CHOICE}`],
    ],
  },
  {
    name: "Done for you",
    price: "A small one-off fee",
    audience: "For one researcher",
    rows: [
      ["Who sets it up", "I do, working with you on the text, pictures and the rest."],
      ["Your papers", "I pull them in."],
      ["Hosting", `Free, for good. ${DOMAIN_CHOICE}`],
    ],
  },
  {
    name: "Labs",
    price: "A yearly fee for hosting",
    audience: "For a research group",
    rows: [
      ["Who sets it up", "Your choice. Fill it in yourselves, or pay me for setup."],
      ["Team page", "A page for your people, with current members first and alumni after."],
      ["Hosting", `A yearly fee. ${DOMAIN_CHOICE}`],
    ],
    emailPrompt: true,
  },
];

const h2 = "text-[clamp(1.6rem,3vw,2.1rem)] leading-[1.12] font-semibold";
const textLink = "py-1 text-brand underline underline-offset-4";
const bigButton = "h-11 px-4 text-[0.9375rem]";
const shell = "container mx-auto px-5 sm:px-6";

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-20 focus:bg-background focus:px-3 focus:py-2"
      >
        Skip to the page
      </a>

      <header className="sticky top-0 z-10 border-b bg-background">
        <div className={`${shell} flex h-15 items-center justify-between gap-2 sm:gap-4`}>
          <a href="#main" className="font-heading text-[1.0625rem] font-bold tracking-tight whitespace-nowrap">
            Research Homepage
          </a>
          <nav aria-label="Page" className="flex items-center gap-2 text-[0.9375rem] sm:gap-6">
            {[
              ["#site", "What you get"],
              ["#cost", "What it costs"],
              ["#look", "Your look"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="py-1 text-muted-foreground transition-colors hover:text-foreground max-lg:hidden"
              >
                {label}
              </a>
            ))}
            <ThemeToggle />
            <Button asChild className="h-9 px-3.5">
              <TrackedLink event="Go to email form" from="header" href="#email">Email me</TrackedLink>
            </Button>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="py-11 lg:pt-18 lg:pb-14">
          <div className={`${shell} grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14`}>
            <div>
              <h1 className="text-[clamp(2.5rem,5.6vw,4rem)] leading-[1.03] font-semibold tracking-[-0.035em]">
                A free website for your research.
              </h1>
              <p className="mt-6 max-w-[33rem] text-[1.1875rem] leading-normal text-muted-foreground">
                I&apos;m James, a software developer. I make websites for researchers and host them{" "}
                <strong className="font-semibold text-foreground">free, for good</strong>.
                There&apos;s no signup form. Email me your ORCID iD and I&apos;ll set yours up.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild className={bigButton}>
                  <TrackedLink event="Go to email form" from="hero" href="#email">Email me your ORCID iD</TrackedLink>
                </Button>
                <Button asChild variant="outline" className={bigButton}>
                  <TrackedLink event="See real site" from="button" href={NICHOLAS_URL} target="_blank" rel="noopener noreferrer">See a real site</TrackedLink>
                </Button>
              </div>
              <p className="mt-4 font-mono text-[0.8125rem] text-muted-foreground">{EMAIL}</p>
            </div>
            <figure>
              <TrackedLink
                event="See real site"
                from="screenshot"
                href={`${NICHOLAS_URL}/publications`}
                target="_blank"
                rel="noopener noreferrer"
                className="block overflow-hidden rounded-xl border"
              >
                <Image
                  src={exampleSite}
                  alt="The publications page of nicholas.dimonaco.co.uk, showing citation count, h-index, and a paper with Read and Cite buttons."
                  priority
                  sizes="(min-width: 64rem) 38rem, 100vw"
                  className="h-auto w-full"
                />
              </TrackedLink>
              <figcaption className="mt-3 text-sm text-muted-foreground">
                <TrackedLink event="See real site" from="caption" href={NICHOLAS_URL} target="_blank" rel="noopener noreferrer" className="py-1 font-mono text-[0.8125rem] text-brand underline underline-offset-4">
                  nicholas.dimonaco.co.uk
                </TrackedLink>
                , as it is today.
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="border-y bg-muted/40">
          <div className="container mx-auto grid lg:grid-cols-[13rem_1fr_1fr] lg:px-6">
            <div className="px-5 pt-5 pb-4 text-[0.9375rem] text-muted-foreground sm:px-6 lg:py-6 lg:pr-6 lg:pl-0">
              <h2 className="mb-1 text-[1.0625rem] font-semibold tracking-normal text-foreground">
                Also free from me
              </h2>
              <p>Two more tools for researchers. No need to talk to me first.</p>
            </div>
            {tools.map((tool) => (
              <a
                key={tool.name}
                href={tool.href}
                target="_blank"
                rel="noopener noreferrer"
                className="block border-t px-5 py-4.5 transition-colors hover:bg-muted sm:px-6 lg:border-t-0 lg:border-l lg:p-6"
              >
                <h3 className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-lg leading-snug font-semibold">
                  {tool.name}
                  <span className="font-mono text-[0.8125rem] font-normal tracking-normal text-brand">
                    {tool.domain}
                  </span>
                </h3>
                <p className="mt-1.5 text-[0.9375rem] text-muted-foreground">{tool.text}</p>
              </a>
            ))}
          </div>
        </section>

        <section id="site" className="pt-16 lg:pt-20">
          <div className={`${shell} grid items-start gap-10 lg:grid-cols-2 lg:gap-14`}>
            <div>
              <h2 className={`${h2} mb-9`}>What&apos;s on your site</h2>
              <ul className="border-t text-[0.9688rem]">
                {siteRows.map(([label, text]) => (
                  <li key={label} className="grid gap-x-4 gap-y-0.5 border-b py-3 sm:grid-cols-[9.5rem_1fr]">
                    <span className="font-semibold">{label}</span>
                    <span className="text-muted-foreground">{text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className={`${h2} mb-9`}>How it works</h2>
              <ol>
                {steps.map(([title, text], index) => (
                  <li key={title} className="relative pb-6 pl-12">
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-0 grid size-8 place-items-center rounded-full border border-input font-mono text-sm font-medium"
                    >
                      {index + 1}
                    </span>
                    {index < steps.length - 1 && (
                      <span aria-hidden="true" className="absolute top-10 bottom-1.5 left-4 w-px bg-border" />
                    )}
                    <span className="block font-heading text-[1.0625rem] font-semibold">{title}</span>
                    <span className="text-[0.9688rem] text-muted-foreground">{text}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-2 rounded-lg border bg-muted/40 px-4.5 py-4 text-[0.9375rem] text-muted-foreground">
                <strong className="font-semibold text-foreground">Why is it free?</strong> Every site
                has a small &quot;Site by James Dimonaco&quot; credit in the footer. That&apos;s how
                other researchers find me, and some of them later hire me for bigger projects.
              </p>
            </div>
          </div>
        </section>

        <section id="cost" className="pt-16 lg:pt-20">
          <div className={shell}>
            <h2 className={h2}>What it costs</h2>
            <p className="mt-3 mb-9 max-w-[40rem] text-[1.0625rem] text-muted-foreground">
              I haven&apos;t put prices on this page. If you want something that costs money,
              I&apos;ll tell you the price before I start any work.
            </p>
            <div className="grid overflow-hidden rounded-xl border lg:grid-cols-3">
              {plans.map((plan) => (
                <div
                  key={plan.name}
                  className="border-t px-6 py-7 first:border-t-0 first:bg-muted/40 lg:border-t-0 lg:border-l lg:first:border-l-0"
                >
                  <h3 className="text-lg leading-snug font-semibold">{plan.name}</h3>
                  <p
                    className={`font-heading font-semibold ${
                      plan.bigPrice
                        ? "mt-1.5 text-[1.75rem] leading-[1.15] tracking-[-0.03em]"
                        : "mt-1.5 py-1 text-xl leading-[1.15] tracking-tight"
                    }`}
                  >
                    {plan.price}
                  </p>
                  <p className="text-[0.9375rem] text-muted-foreground">{plan.audience}</p>
                  <dl className="mt-5 text-[0.9375rem]">
                    {plan.rows.map(([term, detail]) => (
                      <div key={term} className="mt-3.5 border-t pt-3.5">
                        <dt className="text-[0.8125rem] text-muted-foreground">{term}</dt>
                        <dd className="mt-0.5">{detail}</dd>
                      </div>
                    ))}
                    {plan.emailPrompt && (
                      <div className="mt-3.5 border-t pt-3.5">
                        <dt className="text-[0.8125rem] text-muted-foreground">Next step</dt>
                        <dd className="mt-0.5">
                          <TrackedLink event="Go to email form" from="lab plan" href="#email" className={textLink}>
                            Email me
                          </TrackedLink>{" "}
                          what your lab needs.
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              ))}
            </div>
            <div className="mt-7 grid gap-x-14 gap-y-6 text-[0.9375rem] text-muted-foreground lg:grid-cols-2">
              <p>
                <strong className="font-semibold text-foreground">Your own domain.</strong> Every
                option works with your own domain or a free subdomain. If you bring a domain,
                I&apos;ll point your site at it free, as long as you make the DNS changes yourself.
                I&apos;ll send you exactly what to enter. If you&apos;d rather I managed the DNS,
                that costs a bit extra.
              </p>
              <p>
                <strong className="font-semibold text-foreground">The footer credit.</strong> Free
                sites carry a small &quot;Site by James Dimonaco&quot; line in the footer. You can
                see it at the bottom of Nicholas&apos;s site.
              </p>
            </div>
          </div>
        </section>

        <section id="look" className="pt-16 lg:pt-20">
          <div className={`${shell} grid items-start gap-10 lg:grid-cols-2 lg:gap-14`}>
            <div className="space-y-4 text-[1.0625rem] text-muted-foreground">
              <h2 className={`${h2} mb-9 text-foreground`}>Choose your colours and fonts</h2>
              <p className="text-foreground">
                You don&apos;t have to take my taste. Try the buttons here to see how much one site
                can change.
              </p>
              <p>
                For the real thing, shadcn/ui has a free page where you pick colours, fonts and how
                round the corners are, and watch a sample page change as you click. Play with it
                until you like what you see, then send me the link or the code it gives you.
                I&apos;ll make your site match. You don&apos;t need to understand the code.
              </p>
              <p>Not fussed? Say so and I&apos;ll pick something sensible.</p>
              <Button asChild variant="outline" className={`${bigButton} mt-2`}>
                <a href="https://ui.shadcn.com/create" target="_blank" rel="noopener noreferrer">Open ui.shadcn.com/create</a>
              </Button>
            </div>
            <LookPicker />
          </div>
        </section>

        <section id="email" className="pt-16 lg:pt-20">
          <div className={shell}>
            <EmailBuilder />
          </div>
        </section>
      </main>

      <footer className="mt-22 border-t pt-9 pb-12">
        <div className={`${shell} grid items-start gap-8 text-[0.9375rem] text-muted-foreground lg:grid-cols-[minmax(0,1fr)_auto]`}>
          <p className="max-w-xl">
            <strong className="font-semibold text-foreground">Made by James Dimonaco.</strong> I
            make tools for the research community. I also work as a developer on funded projects,
            so if your grant needs an app or a bigger website built, the same address works.
          </p>
          <ul className="grid gap-1.5">
            <li>
              <TrackedLink event="Send email" from="footer" href={`mailto:${EMAIL}`} className={textLink}>
                {EMAIL}
              </TrackedLink>
            </li>
            {([
              [MYETAL_URL, "MyEtAl"],
              [TAXON_SYNC_URL, "Taxon Sync"],
            ] as const).map(([href, label]) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener noreferrer" className={textLink}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </>
  );
}
