import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Testimonials } from "@/components/home/testimonials";
import { LabPhotos } from "@/components/labs/lab-photos";
import { type LabPhoto, mayPublish, type Permission, type Testimonial } from "./evidence";

const permission: Permission = {
  givenBy: "Registrar, Example College",
  date: "2026-12-01",
  record: "Contracts folder, no. 12",
  parentConsent: "nobody under 18",
};
const incomplete: [string, Permission][] = [
  ["nobody gave it", { ...permission, givenBy: " " }],
  ["there is no document", { ...permission, record: "" }],
  ["the date is missing", { ...permission, date: "" }],
  ["the parents did not agree", { ...permission, parentConsent: false }],
];
const heading = { title: "Heading", text: "Text" };

describe("permission to publish", () => {
  it("is complete with a name, a date and a document", () => {
    expect(mayPublish(permission)).toBe(true);
    expect(mayPublish({ ...permission, parentConsent: true })).toBe(true);
  });

  it.each(incomplete)("is refused when %s", (_, refused) => {
    expect(mayPublish(refused)).toBe(false);
  });
});

describe("quotes", () => {
  const quote = (name: string, given: Permission): Testimonial => ({
    name,
    quote: { en: "I finally understand AI.", hi: "अब AI समझ में आता है।" },
    role: { en: "Shop owner", hi: "दुकानदार" },
    permission: given,
  });
  const show = (testimonials: readonly Testimonial[]) =>
    render(<Testimonials locale="hi" heading={heading} testimonials={testimonials} />);

  it("appear in the language of the page, and only those with permission", () => {
    show([quote("Asha", permission), ...incomplete.map(([, refused]) => quote("Ravi", refused))]);
    expect(screen.getByText("Asha")).toBeInTheDocument();
    expect(screen.getByText("“अब AI समझ में आता है।”")).toBeInTheDocument();
    expect(screen.queryByText("Ravi")).not.toBeInTheDocument();
  });

  it("leave no empty section behind", () => {
    const { container } = show(incomplete.map(([, refused]) => quote("Ravi", refused)));
    expect(container).toBeEmptyDOMElement();
  });
});

describe("lab photos", () => {
  const photo = (name: string, given: Permission): LabPhoto => ({
    image: { src: `/${name}.jpg`, width: 400, height: 300 },
    institution: name,
    alt: { en: `Learners at ${name}`, hi: `${name} में सीखते लोग` },
    caption: { en: "Robotics", hi: "रोबोटिक्स" },
    permission: given,
  });
  const show = (photos: readonly LabPhoto[]) =>
    render(<LabPhotos locale="en" heading={heading} fallback="No photos yet" photos={photos} />);

  it("appear only with permission", () => {
    show([photo("College", permission), ...incomplete.map(([, no]) => photo("School", no))]);
    expect(screen.getByRole("img", { name: "Learners at College" })).toBeInTheDocument();
    expect(screen.queryByText("School")).not.toBeInTheDocument();
  });

  it("are replaced by an explanation while there are none", () => {
    show([]);
    expect(screen.getByText("No photos yet")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
