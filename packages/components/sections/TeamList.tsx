import Image from "next/image";
import type { TeamMember } from "@research-homepage/cms";
import { safeUrl } from "@research-homepage/cms";
import { getUrlForImage } from "../config";

interface TeamListProps {
  /** Members in display order. The list splits them into current and alumni. */
  members: TeamMember[];
}

function MemberGrid({ members }: TeamListProps) {
  const urlForImage = getUrlForImage();

  return (
    <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {members.map((member) => {
        const photo = member.photo ? urlForImage(member.photo) : null;
        const links = (member.links || [])
          .map((link) => ({ ...link, url: safeUrl(link.url) }))
          .filter((link): link is typeof link & { url: string } => Boolean(link.url));

        return (
          <li key={member._id} className="flex gap-4">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
              {photo && (
                <Image
                  src={photo}
                  alt={member.photo?.alt || ""}
                  fill
                  sizes="5rem"
                  className="object-cover"
                />
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <h3 className="text-lg leading-snug font-semibold">{member.name}</h3>
              {member.role && <p className="text-sm text-muted-foreground">{member.role}</p>}
              {member.bio && <p className="text-sm leading-relaxed">{member.bio}</p>}
              {(member.email || links.length > 0) && (
                <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm">
                  {member.email && (
                    <li className="min-w-0">
                      <a href={`mailto:${member.email}`} className="text-link break-all">
                        {member.email}
                      </a>
                    </li>
                  )}
                  {links.map((link, index) => (
                    <li key={link._key || index}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link"
                      >
                        {link.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** A lab's people: current members first, then alumni under their own heading. */
export default function TeamList({ members }: TeamListProps) {
  const current = members.filter((member) => !member.isAlumni);
  const alumni = members.filter((member) => member.isAlumni);

  return (
    <div className="space-y-14">
      {current.length > 0 && <MemberGrid members={current} />}
      {alumni.length > 0 && (
        <section aria-labelledby="alumni-heading">
          <h2 id="alumni-heading" className="mb-6 border-t pt-8 text-2xl font-semibold">
            Alumni
          </h2>
          <MemberGrid members={alumni} />
        </section>
      )}
    </div>
  );
}
