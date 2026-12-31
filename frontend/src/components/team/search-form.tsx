import { type SubmitEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { team } from "@/content/team";

const texts = team.search;

/** What was typed goes to the API in the body of the request and never into an address. */
export function SearchForm({
  searching,
  onSearch,
}: {
  searching: boolean;
  onSearch: (text: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [tooShort, setTooShort] = useState(false);

  function search(event: SubmitEvent) {
    event.preventDefault();
    const wanted = text.trim();
    setTooShort(wanted.length < 2);
    if (wanted.length < 2) input.current?.focus();
    else onSearch(wanted);
  }

  function goBack() {
    setText("");
    setTooShort(false);
    onSearch(null);
    // The button that was pressed disappears.
    input.current?.focus();
  }

  return (
    <form method="post" noValidate onSubmit={search} className="flex flex-wrap items-start gap-3">
      <TextField
        ref={input}
        label={texts.label}
        error={tooShort && texts.tooShort}
        className="min-w-0 grow basis-56 sm:max-w-sm"
        type="search"
        name="text"
        maxLength={120}
        autoComplete="off"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {/* The margin is the height of the label, so an error below the field moves nothing. */}
      <Button type="submit" className="mt-8 min-h-12">
        {texts.submit}
      </Button>
      {searching && (
        <Button variant="quiet" className="min-h-12 sm:mt-8" onClick={goBack}>
          {texts.back}
        </Button>
      )}
    </form>
  );
}
