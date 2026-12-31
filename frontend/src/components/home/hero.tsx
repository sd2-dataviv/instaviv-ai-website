import Image from "next/image";
import heroLearners from "@/assets/hero-learners.jpg";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { localePath, paths } from "@/i18n/paths";

export function Hero({ locale, content }: { locale: Locale; content: Content }) {
  const { hero } = content.home;
  const { nav } = content.common;
  return (
    <section className="relative overflow-hidden bg-ivory">
      <Container className="relative z-10 pt-10 pb-2 sm:pt-14 lg:py-16 xl:py-20">
        <div className="lg:max-w-[27rem] xl:max-w-[29rem]">
          <h1>
            <span className="block text-display text-purple">{hero.title}</span>{" "}
            <span className="mt-3 block text-title font-bold">{hero.subtitle}</span>
          </h1>
          <p className="mt-5 max-w-lg text-lead text-muted">{hero.text}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:flex-wrap">
            <ButtonLink href={localePath(locale, paths.courses)} size="lg" arrow>
              {nav.exploreCourses}
            </ButtonLink>
            <ButtonLink href={localePath(locale, paths.finder)} size="lg" variant="secondary" arrow>
              {nav.findMyCourse}
            </ButtonLink>
          </div>
        </div>
      </Container>
      {/* On wide screens the photo starts where the text column ends, so nobody's face is covered. */}
      <div className="relative mt-4 aspect-[7/4] w-full sm:aspect-[2/1] lg:absolute lg:right-0 lg:bottom-0 lg:left-[calc(50%-5.5rem)] lg:mt-0 lg:aspect-[2/1] lg:w-auto xl:left-[calc(50%-7.5rem)]">
        <Image
          src={heroLearners}
          alt={hero.imageAlt}
          fill
          preload
          fetchPriority="high"
          sizes="(min-width: 64rem) 58vw, 100vw"
          className="object-cover object-[40%_100%] mask-t-from-82% lg:mask-l-from-90%"
        />
      </div>
    </section>
  );
}
