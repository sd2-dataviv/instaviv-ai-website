import { type Heading } from "@/content/types";

export function CourseOutline({ topics, note }: { topics: readonly Heading[]; note?: string }) {
  return (
    <>
      <ol className="mt-12 grid gap-4 md:grid-cols-2">
        {topics.map((topic, index) => (
          <li
            key={topic.title}
            className="flex gap-4 rounded-card border border-sand bg-white p-5 shadow-card sm:p-6"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lilac text-lead font-extrabold text-purple">
              {index + 1}
            </span>
            <div>
              <h3 className="text-heading">{topic.title}</h3>
              <p className="mt-1 text-muted">{topic.text}</p>
            </div>
          </li>
        ))}
      </ol>
      {note && <p className="mt-6 text-center text-muted">{note}</p>}
    </>
  );
}
