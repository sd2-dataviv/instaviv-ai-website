import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { en } from "@/content/en";
import { Benefits } from "./benefits";

it("says that own pace and the assistant belong to the young-adult courses", () => {
  const { language, practical, selfPaced, assistant, youngAdultsOnly } = en.home.benefits;
  render(<Benefits content={en.home.benefits} />);
  expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
    language,
    practical,
    selfPaced + youngAdultsOnly,
    assistant + youngAdultsOnly,
  ]);
});
