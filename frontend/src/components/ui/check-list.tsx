import { Icon } from "./icon";

export function CheckList({ items }: { items: readonly string[] }) {
  return (
    <ul className="grid gap-3.5">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-mint text-teal-strong">
            <Icon name="check" className="size-4" />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}
