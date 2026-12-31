import { type ReactNode } from "react";
import { team } from "@/content/team";
import { type Enquiry } from "@/lib/api/team";
import { cx } from "@/lib/cx";
import { fill } from "@/lib/text";
import { formatMoment } from "./moment";
import { StatusSelect } from "./status-select";

const texts = team.list;
/** Cards on small screens, a table on wide ones. */
const columns = "gap-x-6 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_14rem]";

export function EnquiryRows({ enquiries }: { enquiries: readonly Enquiry[] }) {
  return (
    <div>
      <div
        aria-hidden="true"
        className={cx("hidden px-5 pb-2 text-sm font-semibold text-muted lg:grid", columns)}
      >
        <span>{texts.person}</span>
        <span>{texts.course}</span>
        <span>{texts.received}</span>
        <span>{texts.source}</span>
        <span>{texts.status}</span>
      </div>
      <ul className="grid grid-cols-1 gap-3">
        {enquiries.map((enquiry) => (
          <EnquiryRow key={enquiry.id} enquiry={enquiry} />
        ))}
      </ul>
    </div>
  );
}

function EnquiryRow({ enquiry }: { enquiry: Enquiry }) {
  const campaign = [enquiry.utm_source, enquiry.utm_campaign].filter(Boolean).join(" · ");
  const language = team.languages[enquiry.preferred_language];
  return (
    <li className={cx("grid grid-cols-1 gap-y-3 rounded-2xl bg-white p-5 shadow-card", columns)}>
      <div className="min-w-0">
        <h2 className="font-bold break-words">{enquiry.name}</h2>
        <ContactLink href={`tel:${enquiry.phone}`}>{enquiry.phone}</ContactLink>
        <ContactLink href={`mailto:${enquiry.email}`}>{enquiry.email}</ContactLink>
      </div>
      <div className="min-w-0">
        <p className="font-semibold">{team.courses[enquiry.course]}</p>
        <p className="text-sm text-muted">{fill(texts.learnsIn, { language })}</p>
      </div>
      <p className="text-sm text-muted">
        <time dateTime={enquiry.received_at}>{formatMoment(enquiry.received_at)}</time>
      </p>
      <p className={cx("min-w-0 text-sm break-words text-muted", !campaign && "max-sm:hidden")}>
        <span className="lg:sr-only">{texts.source}: </span>
        {campaign || texts.noCampaign}
      </p>
      <StatusSelect enquiry={enquiry} />
    </li>
  );
}

function ContactLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="flex min-h-11 items-center text-teal-strong underline underline-offset-4 [overflow-wrap:anywhere] hover:text-purple lg:min-h-8"
    >
      {children}
    </a>
  );
}
