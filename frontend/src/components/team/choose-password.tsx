"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, ButtonLink } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { team } from "@/content/team";
import { ApiError } from "@/lib/api/client";
import { choosePassword } from "@/lib/api/team";
import { useFocusOnMistake } from "@/lib/use-focus-on-mistake";
import { useOneAtATime } from "@/lib/use-one-at-a-time";
import { tellOtherTabs } from "./other-tabs";
import { Problem, problemText } from "./problem";
import { TeamCard } from "./team-card";

const texts = team.password;

/** Counts characters like the API does: an emoji is one, not two. */
const length = (text: string) => Array.from(text).length;

const choiceSchema = z.object({
  token: z.string(),
  password: z
    .string()
    .refine((password) => length(password) >= 12, texts.tooShort)
    .refine((password) => length(password) <= 200, texts.tooLong),
});
type Choice = z.infer<typeof choiceSchema>;

/** Whoever has the token can choose the password, so it leaves the address bar at once. */
function takeToken(): string {
  const token = window.location.hash.slice(1);
  if (token) window.history.replaceState(null, "", window.location.pathname);
  return token;
}

const easyToGuess = z.array(z.object({ code: z.literal("easy_to_guess") })).nonempty();

export function ChoosePassword() {
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const { register, handleSubmit, formState, reset, setError, setValue } = useForm<Choice>({
    resolver: zodResolver(choiceSchema),
    shouldFocusError: false,
    defaultValues: { token: "", password: "" },
  });
  const { errors, isSubmitting } = formState;
  const submit = useOneAtATime(handleSubmit(send));
  const form = useFocusOnMistake(formState);

  useEffect(() => {
    const token = takeToken();
    if (token) setValue("token", token);
    // A second link that is opened in the same tab changes only this part of the address.
    function onNextLink() {
      const next = takeToken();
      if (!next) return;
      setValue("token", next);
      setProblem(null);
      setSaved(false);
    }
    window.addEventListener("hashchange", onNextLink);
    return () => window.removeEventListener("hashchange", onNextLink);
  }, [setValue]);

  async function send(choice: Choice) {
    if (!choice.token) return setProblem(texts.openLink);
    setProblem(null);
    try {
      await choosePassword(choice);
      // It has also signed out whoever was signed in in this browser.
      tellOtherTabs();
      reset();
      setSaved(true);
    } catch (error) {
      if (error instanceof ApiError && easyToGuess.safeParse(error.details).success) {
        return setError("password", { message: texts.easyToGuess });
      }
      const refused = error instanceof ApiError && [400, 422].includes(error.status);
      setProblem(refused ? texts.refused : problemText(error));
    }
  }

  if (saved) {
    return (
      <TeamCard key="saved" title={texts.savedTitle}>
        <p className="mt-3">{texts.savedText}</p>
        <ButtonLink href="/team" className="mt-6">
          {texts.toSignIn}
        </ButtonLink>
      </TeamCard>
    );
  }

  return (
    <TeamCard key="form" title={texts.title}>
      <p className="mt-3">{texts.text}</p>
      <form
        ref={form}
        noValidate
        method="post"
        onSubmit={submit}
        className="mt-6 grid grid-cols-1 gap-5"
      >
        <TextField
          label={texts.label}
          hint={texts.hint}
          error={errors.password?.message}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          {...register("password")}
        />
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            className="size-6 shrink-0"
            checked={visible}
            onChange={() => setVisible(!visible)}
          />
          {texts.show}
        </label>
        <div>
          <Button type="submit" size="lg" busy={isSubmitting} className="w-full">
            {isSubmitting ? texts.submitting : texts.submit}
          </Button>
          <Problem text={problem} />
        </div>
      </form>
    </TeamCard>
  );
}
