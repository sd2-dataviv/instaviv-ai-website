import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { fieldLabel, SelectField } from "@/components/ui/field";
import { team } from "@/content/team";
import { downloadEnquiries, type EnquiryFilter, type EnquiryStatus } from "@/lib/api/team";
import { saveFile } from "@/lib/save-file";
import { fill } from "@/lib/text";
import { courses, statuses } from "./options";
import { Problem } from "./problem";
import { signedInAs, signOutKey } from "./team-client";

const texts = team.filter;

function statusLabel(status: EnquiryStatus | null, newCount: number | undefined): string {
  if (!status) return texts.all;
  if (status === "new" && newCount) return fill(texts.newWithCount, { count: newCount });
  return team.statuses[status];
}

export function FilterBar({
  filter,
  newCount,
  onFilter,
}: {
  filter: EnquiryFilter;
  newCount: number | undefined;
  onFilter: (filter: EnquiryFilter) => void;
}) {
  const group = useId();
  const client = useQueryClient();
  const file = useMutation({
    mutationFn: async (shown: EnquiryFilter) => {
      const member = signedInAs(client);
      const download = await downloadEnquiries(shown);
      // Whoever signs out while it is loading does not want it on this computer any more.
      const isLeaving = client.isMutating({ mutationKey: signOutKey }) > 0;
      if (member && signedInAs(client) === member && !isLeaving) saveFile(download);
    },
  });
  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-3 gap-y-4 sm:gap-x-6">
        <fieldset className="max-sm:w-full">
          <legend className={fieldLabel}>{texts.status}</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {[null, ...statuses].map((status) => (
              <label
                key={status}
                className="relative flex min-h-12 items-center rounded-control border-2 border-sand bg-white px-4 font-semibold outline-offset-3 outline-teal transition-colors hover:border-lilac-strong has-checked:border-purple has-checked:bg-lilac has-checked:text-purple-strong has-focus-visible:outline-3"
              >
                <input
                  type="radio"
                  name={group}
                  className="sr-only"
                  checked={filter.status === status}
                  onChange={() => onFilter({ ...filter, status })}
                />
                {statusLabel(status, newCount)}
              </label>
            ))}
          </div>
        </fieldset>
        <SelectField
          label={texts.course}
          className="min-w-0 grow basis-40 sm:max-w-56"
          value={filter.course ?? ""}
          onChange={(event) =>
            // The first entry stands for all courses.
            onFilter({ ...filter, course: courses[event.target.selectedIndex - 1] ?? null })
          }
        >
          <option value="">{texts.allCourses}</option>
          {courses.map((course) => (
            <option key={course} value={course}>
              {team.courses[course]}
            </option>
          ))}
        </SelectField>
        <Button
          variant="secondary"
          className="min-h-12 lg:ml-auto"
          onClick={() => !file.isPending && file.mutate(filter)}
        >
          {file.isPending ? texts.downloading : texts.download}
        </Button>
      </div>
      <Problem text={file.isError ? texts.downloadFailed : null} />
    </div>
  );
}
