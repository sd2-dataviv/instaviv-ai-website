import { Icon, type IconName } from "@/components/ui/icon";
import { type HomeContent } from "@/content/types";

/** Says plainly which benefits belong to the young-adult courses only (proposal, section 1). */
export function Benefits({ content }: { content: HomeContent["benefits"] }) {
  const items: readonly { icon: IconName; label: string; note?: string }[] = [
    { icon: "globe", label: content.language },
    { icon: "flask", label: content.practical },
    { icon: "clock", label: content.selfPaced, note: content.youngAdultsOnly },
    { icon: "chat", label: content.assistant, note: content.youngAdultsOnly },
  ];
  return (
    <ul className="mt-8 grid gap-x-6 gap-y-5 rounded-card bg-mint px-6 py-6 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
      {items.map(({ icon, label, note }) => (
        <li key={label} className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-teal">
            <Icon name={icon} className="size-6" />
          </span>
          <span className="leading-snug">
            <span className="block font-bold">{label}</span>
            {note && <span className="block text-sm text-teal-strong">{note}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
