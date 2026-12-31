"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { team } from "@/content/team";
import { ApiError } from "@/lib/api/client";
import { signIn } from "@/lib/api/team";
import { useFocusOnMistake } from "@/lib/use-focus-on-mistake";
import { useOneAtATime } from "@/lib/use-one-at-a-time";
import { tellOtherTabs } from "./other-tabs";
import { Problem, problemText } from "./problem";
import { TeamCard } from "./team-card";
import { type Notice, startSession } from "./team-client";

const texts = team.signIn;

const credentialsSchema = z.object({
  email: z.string().trim().min(1, texts.emailMissing),
  password: z.string().min(1, texts.passwordMissing),
});
type Credentials = z.infer<typeof credentialsSchema>;

export function SignInForm({ notice }: { notice: Notice | null }) {
  const client = useQueryClient();
  const [problem, setProblem] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<Credentials>({
    resolver: zodResolver(credentialsSchema),
    shouldFocusError: false,
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = formState;
  const submit = useOneAtATime(handleSubmit(send));
  const form = useFocusOnMistake(formState);

  async function send(credentials: Credentials) {
    setProblem(null);
    try {
      const member = await signIn(credentials);
      await startSession(client, member);
      tellOtherTabs();
    } catch (error) {
      const refused = error instanceof ApiError && [401, 422].includes(error.status);
      setProblem(refused ? texts.refused : problemText(error));
    }
  }

  return (
    <TeamCard title={texts.title}>
      {notice && <p className="mt-3">{texts[notice]}</p>}
      {/* The method is for a browser without scripts, which would put the password into the address. */}
      <form
        ref={form}
        noValidate
        method="post"
        onSubmit={submit}
        className="mt-6 grid grid-cols-1 gap-5"
      >
        <TextField
          label={texts.email}
          error={errors.email?.message}
          type="email"
          autoComplete="username"
          {...register("email")}
        />
        <TextField
          label={texts.password}
          error={errors.password?.message}
          type="password"
          autoComplete="current-password"
          {...register("password")}
        />
        <div>
          <Button type="submit" size="lg" busy={isSubmitting} className="w-full">
            {isSubmitting ? texts.submitting : texts.submit}
          </Button>
          <Problem text={problem} />
        </div>
      </form>
      <p className="mt-6 text-sm text-muted">{texts.forgotten}</p>
    </TeamCard>
  );
}
