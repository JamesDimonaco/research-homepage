"use client";

import { useId, useState } from "react";
import { track } from "@vercel/analytics";
import { Button, Input } from "@research-homepage/ui";
import { EMAIL } from "../contact";
import { OptionGroup } from "./OptionGroup";
import { TrackedLink } from "./TrackedLink";

const SUBJECT = "A website for my research";

// The value is the line that goes into the email.
const DEFAULT_SETUP = "I'll fill it in myself.";
const SETUPS = [
  { value: DEFAULT_SETUP, label: "I'll fill it in myself" },
  {
    value: "I'd like you to set it up. Please send me the price first.",
    label: "Set it up for me",
  },
  { value: "It's for a lab. Here's what we need:", label: "It's for a lab" },
];

export function EmailBuilder() {
  const id = useId();
  const [name, setName] = useState("");
  const [orcid, setOrcid] = useState("");
  const [address, setAddress] = useState("");
  const [setup, setSetup] = useState(DEFAULT_SETUP);
  const [status, setStatus] = useState("");

  const clean = { name: name.trim(), orcid: orcid.trim(), address: address.trim() };
  const body = [
    "Hi James,",
    "",
    "I'd like a research website.",
    "",
    `Name: ${clean.name}`,
    `ORCID iD: ${clean.orcid}`,
    ...(clean.address ? [`Address I'd like: ${clean.address}`] : []),
    `Setup: ${setup}`,
    "",
    clean.name ? `Thanks,\n${clean.name}` : "Thanks",
  ].join("\n");
  const to = encodeURIComponent(EMAIL);
  const subject = encodeURIComponent(SUBJECT);
  const text = encodeURIComponent(body);
  // A mailto link does nothing when the browser has no email app set up, so webmail gets its own links.
  const sendLinks = [
    { href: `mailto:${EMAIL}?subject=${subject}&body=${text}`, label: "Open in my email app", from: "email app", newTab: false },
    { href: `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${subject}&body=${text}`, label: "Open in Gmail", from: "gmail", newTab: true },
    { href: `https://outlook.office.com/mail/deeplink/compose?to=${to}&subject=${subject}&body=${text}`, label: "Open in Outlook", from: "outlook", newTab: true },
  ];

  // Typing changes the email, so an old "Copied" message would be wrong.
  const edit = (set: (value: string) => void) => (value: string) => {
    set(value);
    setStatus("");
  };

  const copy = () =>
    navigator.clipboard.writeText(body).then(
      () => {
        setStatus(`Copied. Paste it into an email to ${EMAIL}`);
        track("Send email", { from: "copy" });
      },
      () => setStatus("Copy failed. Select the text above instead."),
    );

  return (
    <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
      <div>
        <h2 className="text-[clamp(1.6rem,3vw,2.1rem)] leading-[1.12] font-semibold">Email me</h2>
        <p className="mt-3 mb-9 max-w-xl text-[1.0625rem] text-muted-foreground">
          There&apos;s no signup, so this is the whole process. Fill in what you know and the
          email writes itself <span className="lg:hidden">below</span>
          <span className="max-lg:hidden">on the right</span>. Your ORCID iD is enough to begin.
        </p>
        <form onSubmit={(event) => event.preventDefault()} className="space-y-4">
          <div>
            <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-medium">
              Your name
            </label>
            <Input
              id={`${id}-name`}
              value={name}
              onChange={(event) => edit(setName)(event.target.value)}
              autoComplete="name"
              className="h-11 bg-background px-3 md:text-base"
            />
          </div>
          <div>
            <label htmlFor={`${id}-orcid`} className="mb-1.5 block text-sm font-medium">
              ORCID iD{" "}
              <span className="font-normal text-muted-foreground">
                the 16-digit number on your ORCID profile
              </span>
            </label>
            <Input
              id={`${id}-orcid`}
              value={orcid}
              onChange={(event) => edit(setOrcid)(event.target.value)}
              placeholder="0000-0000-0000-0000"
              autoComplete="off"
              spellCheck={false}
              className="h-11 bg-background px-3 font-mono md:text-[0.9375rem]"
            />
          </div>
          <div>
            <label htmlFor={`${id}-address`} className="mb-1.5 block text-sm font-medium">
              Address you&apos;d like{" "}
              <span className="font-normal text-muted-foreground">
                optional, your own domain or a name for a free subdomain
              </span>
            </label>
            <Input
              id={`${id}-address`}
              value={address}
              onChange={(event) => edit(setAddress)(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              className="h-11 bg-background px-3 font-mono md:text-[0.9375rem]"
            />
          </div>
          <OptionGroup
            legend="Setup"
            name="email-setup"
            options={SETUPS}
            value={setup}
            onChange={edit(setSetup)}
          />
        </form>
      </div>

      <div className="rounded-xl border bg-muted/40 p-5 sm:p-6">
        <p className="mb-3 text-sm text-muted-foreground">
          To <span className="font-mono font-medium text-foreground">{EMAIL}</span>
          <br />
          Subject <span className="font-mono font-medium text-foreground">{SUBJECT}</span>
        </p>
        <pre
          aria-live="polite"
          className="rounded-lg border bg-background px-5 py-4 font-mono text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap"
        >
          {body}
        </pre>
        <div className="mt-4 flex flex-wrap gap-3">
          {sendLinks.map(({ href, label, from, newTab }, i) => (
            <Button
              key={label}
              asChild
              variant={i === 0 ? "default" : "outline"}
              className="h-11 px-4 text-[0.9375rem]"
            >
              <TrackedLink
                event="Send email"
                from={from}
                href={href}
                {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                {label}
              </TrackedLink>
            </Button>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={copy}
            className="h-11 px-4 text-[0.9375rem]"
          >
            Copy the email
          </Button>
        </div>
        <p role="status" className="mt-2.5 min-h-6 text-sm text-muted-foreground">
          {status}
        </p>
        <p className="mt-2 text-[0.8125rem] text-muted-foreground">
          Nothing you type here leaves your browser. It only goes to me when you press send in
          your own email.
        </p>
      </div>
    </div>
  );
}
