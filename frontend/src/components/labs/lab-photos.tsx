import Image from "next/image";
import { Section, SectionHeading } from "@/components/ui/section";
import { type LabPhoto, mayPublish } from "@/content/evidence";
import { type Heading } from "@/content/types";
import { type Locale } from "@/i18n/config";

/** Photos with a complete permission record. Without any, the page says why there are none. */
export function LabPhotos({
  locale,
  heading,
  fallback,
  photos,
}: {
  locale: Locale;
  heading: Heading;
  fallback: string;
  photos: readonly LabPhoto[];
}) {
  const allowed = photos.filter(({ permission }) => mayPublish(permission));
  if (allowed.length === 0) {
    return (
      <Section tone="ivory">
        <p className="mx-auto max-w-3xl text-center text-lead">{fallback}</p>
      </Section>
    );
  }
  return (
    <Section tone="ivory">
      <SectionHeading {...heading} />
      <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {allowed.map(({ image, alt, caption, institution }) => (
          <li key={image.src}>
            <figure className="overflow-hidden rounded-card border border-sand bg-white shadow-card">
              <Image
                src={image}
                alt={alt[locale]}
                sizes="(min-width: 64rem) 24rem, (min-width: 40rem) 50vw, 100vw"
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="p-5">
                <span className="block font-bold">{institution}</span>
                <span className="text-muted">{caption[locale]}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}
