import { Icon } from "@/components/ui/icon";
import { site } from "@/content/site";
import { type CommonContent } from "@/content/types";
import { cx } from "@/lib/cx";

/** Phone, WhatsApp and email: the ways to reach a person without the form. */
export function ContactLinks({
  labels,
  className,
}: {
  labels: CommonContent["contact"];
  className?: string;
}) {
  const link =
    "inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline";
  return (
    <ul className={cx("flex flex-wrap gap-x-6 gap-y-1", className)}>
      <li>
        <a href={site.phone.href} className={link}>
          <Icon name="phone" />
          <span className="sr-only">{labels.call}: </span>
          {site.phone.display}
        </a>
      </li>
      <li>
        <a href={site.whatsapp} target="_blank" rel="noopener noreferrer" className={link}>
          <Icon name="WhatsApp" />
          {labels.whatsapp}
        </a>
      </li>
      <li>
        <a href={site.email.href} className={link}>
          <Icon name="mail" />
          <span className="sr-only">{labels.email}: </span>
          {site.email.display}
        </a>
      </li>
    </ul>
  );
}
