import { useEffect, useEffectEvent, useId, useRef } from "react";
import { cx } from "@/lib/cx";

/** One question with a few answers as large, tappable cards. Real radio buttons underneath. */
export function RadioCards<Value extends string>({
  question,
  options,
  value,
  onChange,
}: {
  question: string;
  options: readonly { readonly value: Value; readonly label: string }[];
  value: Value | null;
  onChange: (value: Value) => void;
}) {
  const name = useId();
  const fieldset = useRef<HTMLFieldSetElement>(null);

  // An answer that was tapped before the scripts were ready. The browser shows it as chosen, so
  // tapping it again would not tell us either.
  const takeEarlyAnswer = useEffectEvent(() => {
    const early = fieldset.current?.querySelector<HTMLInputElement>("input:checked")?.value;
    const option = options.find((one) => one.value === early);
    if (option && option.value !== value) onChange(option.value);
  });
  useEffect(() => takeEarlyAnswer(), []);

  return (
    <fieldset ref={fieldset}>
      <legend className="text-heading">{question}</legend>
      <div className="mt-4 grid gap-2.5">
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={cx(
                "flex min-h-13 items-center gap-3 rounded-control border-2 px-4 py-2.5 font-semibold transition-colors",
                "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal",
                checked
                  ? "border-purple bg-lilac text-purple-strong"
                  : "border-sand bg-white hover:border-lilac-strong hover:bg-ivory",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="size-5 shrink-0 focus-visible:outline-none"
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
