import { describe, expect, it } from "vitest";
import { enquirySchema } from "./enquiry";

const valid = {
  course: "ai-beginner",
  name: "Asha Verma",
  phone: "98765 43210",
  email: "asha@example.com",
  language: "hi",
  consent: true,
};

const wrongFields = (changes: Record<string, unknown>) => {
  const result = enquirySchema.safeParse({ ...valid, ...changes });
  return result.success ? [] : [...new Set(result.error.issues.map(({ path }) => path[0]))];
};

describe("enquiry rules", () => {
  it("accepts a complete enquiry", () => {
    expect(enquirySchema.parse(valid)).toEqual(valid);
  });

  it.each(["आशा वर्मा", "O’Neil-D'Souza", "José", "S. K. Rao", "श्री\u200dमती देवी", "डॉ॰ आशा वर्मा"])(
    "accepts the name %s",
    (name) => expect(wrongFields({ name })).toEqual([]),
  );

  it.each(["A", "", "   ", "12345", "asha@example.com", "x".repeat(81)])(
    "refuses the name %j",
    (name) => expect(wrongFields({ name })).toEqual(["name"]),
  );

  it.each([
    "+91 98765-43210",
    "(098765) 43210",
    "+4915112345678",
    "98765\u201143210",
    "98765 \u2013 43210",
  ])("accepts the phone number %s", (phone) => expect(wrongFields({ phone })).toEqual([]));

  it.each(["98765", "1111111111", "98765 4321x", "1234567890123456", ""])(
    "refuses the phone number %j",
    (phone) => expect(wrongFields({ phone })).toEqual(["phone"]),
  );

  it.each(["asha", "asha@example", "asha..v@example.com", "a b@example.com", ""])(
    "refuses the email address %j",
    (email) => expect(wrongFields({ email })).toEqual(["email"]),
  );

  it("needs a course, a language and consent", () => {
    expect(wrongFields({ course: "python", language: "", consent: false })).toEqual([
      "course",
      "language",
      "consent",
    ]);
  });

  it("removes what nobody can see, but keeps the joiners of Hindi", () => {
    const pasted = enquirySchema.parse({
      ...valid,
      name: "  क\u200dषमा \u200b  राव ",
      phone: "\u202a+91 98765 43210\u202c",
      email: "\u200basha@\ufeffexample.com ",
    });
    expect(pasted.name).toBe("क\u200dषमा राव");
    expect(pasted.phone).toBe("+91 98765 43210");
    expect(pasted.email).toBe("asha@example.com");
  });
});
