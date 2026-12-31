import { type ComponentProps, type ReactNode, useId } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./icon";

export const fieldLabel = "block font-semibold";

/** What to correct, next to the field it is about. */
export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 text-sm font-semibold text-error">
      {children}
    </p>
  );
}

interface FieldTexts {
  label: string;
  hint?: string;
  error?: string | false;
  className?: string;
}

interface ControlProps {
  id: string;
  className: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
}

/** Label, hint and error around a control, tied to it for people who use a screen reader. */
function FieldFrame({
  label,
  hint,
  error,
  className,
  children,
}: FieldTexts & { children: (control: ControlProps) => ReactNode }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <div className={className}>
      <label htmlFor={id} className={fieldLabel}>
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {children({
        id,
        className: cx(
          "mt-1.5 min-h-12 w-full rounded-control border-2 border-control bg-white px-4 py-2 transition-colors",
          "hover:border-purple focus-visible:border-purple aria-invalid:border-error aria-invalid:bg-error-soft",
        ),
        "aria-invalid": error ? true : undefined,
        "aria-describedby": cx(Boolean(hint) && hintId, Boolean(error) && errorId) || undefined,
      })}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}

export function TextField({
  label,
  hint,
  error,
  className,
  ...input
}: FieldTexts & ComponentProps<"input">) {
  return (
    <FieldFrame label={label} hint={hint} error={error} className={className}>
      {(control) => <input {...input} {...control} />}
    </FieldFrame>
  );
}

export function SelectField({
  label,
  hint,
  error,
  className,
  children,
  ...select
}: FieldTexts & ComponentProps<"select">) {
  return (
    <FieldFrame label={label} hint={hint} error={error} className={className}>
      {(control) => (
        <span className="relative block">
          <select
            {...select}
            {...control}
            className={cx(control.className, "block appearance-none pr-11")}
          >
            {children}
          </select>
          {/* Instead of the arrow of the browser, which sticks to the border. */}
          <Icon
            name="chevron-down"
            className="pointer-events-none absolute right-4 bottom-3.5 size-5 text-muted"
          />
        </span>
      )}
    </FieldFrame>
  );
}
