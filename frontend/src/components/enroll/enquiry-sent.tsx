"use client";

import { useLayoutEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { forgetAttempt } from "@/lib/enquiry-draft";
import { useFocusOnMount } from "@/lib/use-focus-on-mount";

/** Shown only after the API has confirmed that the enquiry is stored. */
export function EnquirySent({
  title,
  text,
  activity,
  another,
  onAnother,
}: {
  title: string;
  text: string;
  activity: { readonly label: string; readonly href: string };
  another: string;
  onAnother: () => void;
}) {
  const heading = useFocusOnMount<HTMLHeadingElement>();
  // Runs when the visitor sees this, not when the answer arrives on a page that they have left.
  useLayoutEffect(forgetAttempt, []);

  return (
    <div className="animate-pop text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-mint text-teal-strong">
        <Icon name="check" className="size-8" />
      </span>
      <h2 ref={heading} tabIndex={-1} className="mt-5 text-title outline-none">
        {title}
      </h2>
      <p className="mx-auto mt-4 max-w-md text-lead text-muted">{text}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <ButtonLink href={activity.href} arrow>
          {activity.label}
        </ButtonLink>
        <Button variant="quiet" onClick={onAnother}>
          {another}
        </Button>
      </div>
    </div>
  );
}
