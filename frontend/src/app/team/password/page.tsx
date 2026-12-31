import { type Metadata } from "next";
import { ChoosePassword } from "@/components/team/choose-password";
import { team } from "@/content/team";

export const metadata: Metadata = { title: team.password.title };

/** Where the one-time link leads. */
export default function PasswordPage() {
  return <ChoosePassword />;
}
