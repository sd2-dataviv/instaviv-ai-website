import { team } from "@/content/team";
import { type Enquiry, type EnquiryStatus } from "@/lib/api/team";
import { cx } from "@/lib/cx";
import { fill } from "@/lib/text";
import { formatMoment } from "./moment";
import { statuses } from "./options";
import { useStatusChange } from "./use-status-change";

const looks: Record<EnquiryStatus, string> = {
  new: "bg-lilac text-purple-strong",
  contacted: "bg-mint",
  enrolled: "bg-mint-strong",
  closed: "bg-ivory",
};

export function StatusSelect({ enquiry }: { enquiry: Enquiry }) {
  const { saving, problem, save } = useStatusChange(enquiry);
  const { name, status, status_changed_at: changedAt, status_changed_by: changedBy } = enquiry;
  return (
    <div>
      <select
        aria-label={fill(team.row.statusOf, { name })}
        aria-busy={saving}
        value={status}
        onChange={(event) => {
          const chosen = statuses[event.target.selectedIndex];
          if (chosen) save(chosen);
        }}
        className={cx(
          "min-h-11 w-full rounded-control border-2 border-control px-3 font-semibold transition-colors hover:border-purple",
          looks[status],
        )}
      >
        {statuses.map((option) => (
          <option key={option} value={option}>
            {team.statuses[option]}
          </option>
        ))}
      </select>
      {changedAt && !saving && (
        <p className="mt-1 text-sm text-muted">
          {fill(team.row.changed, {
            who: changedBy ?? team.row.formerMember,
            when: formatMoment(changedAt),
          })}
        </p>
      )}
      <div role="alert">
        {problem && <p className="mt-1 text-sm font-semibold text-error">{problem}</p>}
      </div>
    </div>
  );
}
