import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { coursePath, localePath } from "@/i18n/paths";
import { type Audience, courseAudience, courseSlugs } from "@/lib/courses";
import { cx } from "@/lib/cx";
import { CourseCard } from "./course-card";

const panels: readonly { audience: Audience; className: string }[] = [
  { audience: "kids", className: "border-sand bg-ivory" },
  { audience: "young-adults", className: "border-lilac-strong bg-lilac/60" },
  { audience: "adults", className: "border-mint-strong bg-mint/60" },
];

/** Five courses in three groups, as in figure 1 of the proposal: first who is learning, then what. */
export function CourseGroups({
  locale,
  content,
  heading: GroupName,
}: {
  locale: Locale;
  content: Content;
  /** One level below the title above the groups. The courses come one level below that. */
  heading: "h2" | "h3";
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_2.9fr_1fr] xl:gap-4">
      {panels.map(({ audience, className }) => {
        const slugs = courseSlugs.filter((slug) => courseAudience[slug] === audience);
        return (
          <div
            key={audience}
            className={cx("flex flex-col rounded-[2rem] border p-3 pt-4", className)}
          >
            <GroupName className="pb-3 text-center text-lead font-bold text-purple-strong">
              {content.common.audiences[audience]}
            </GroupName>
            <ul className={cx("grid grow gap-3", slugs.length > 1 && "md:grid-cols-3")}>
              {slugs.map((slug) => (
                <li key={slug}>
                  <CourseCard
                    slug={slug}
                    course={content.courses[slug]}
                    href={localePath(locale, coursePath(slug))}
                    heading={GroupName === "h2" ? "h3" : "h4"}
                    level={slugs.length > 1}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
