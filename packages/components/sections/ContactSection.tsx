import { ContactInfo, EmailItem, safeUrl } from "@research-homepage/cms";

interface ContactSectionProps {
  contactInfo: ContactInfo;
}

const ContactSection = ({ contactInfo }: ContactSectionProps) => {
  // Older documents hold a single `email` instead of the `emails` list.
  const emails: EmailItem[] =
    contactInfo.emails ||
    (contactInfo.email ? [{ label: "Email", value: contactInfo.email }] : []);

  const profiles = [
    { label: "Google Scholar", href: safeUrl(contactInfo.googleScholar) },
    { label: "GitHub", href: safeUrl(contactInfo.github) },
    { label: "LinkedIn", href: safeUrl(contactInfo.linkedin) },
    { label: "X", href: safeUrl(contactInfo.X) },
  ].filter((p): p is { label: string; href: string } => Boolean(p.href));

  return (
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4 md:px-6 lg:px-8">
        <h2 className="mb-6 text-2xl font-semibold md:text-3xl">Contact</h2>
        <dl className="grid max-w-3xl gap-x-10 gap-y-1 border-t pt-6 sm:grid-cols-[max-content_1fr] sm:gap-y-4">
          {emails.map((email, index) => (
            <ContactRow key={email._key || index} label={email.label}>
              <a href={`mailto:${email.value}`} className="text-link break-all">
                {email.value}
              </a>
            </ContactRow>
          ))}
          {contactInfo.phone && (
            <ContactRow label="Phone">
              <a href={`tel:${contactInfo.phone}`} className="text-link">
                {contactInfo.phone}
              </a>
            </ContactRow>
          )}
          {profiles.length > 0 && (
            <ContactRow label="Profiles">
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {profiles.map((profile) => (
                  <li key={profile.label}>
                    <a
                      href={profile.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-link inline-block min-w-6"
                    >
                      {profile.label}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </ContactRow>
          )}
        </dl>
      </div>
    </section>
  );
};

function ContactRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-sm text-muted-foreground sm:pt-0.5">{label}</dt>
      <dd className="mb-4 sm:mb-0">{children}</dd>
    </>
  );
}

export default ContactSection;
