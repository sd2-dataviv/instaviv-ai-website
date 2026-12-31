import { expect, it } from "vitest";
import { z } from "zod";
import { randomId } from "./id";

it("makes a valid UUID, a new one every time", () => {
  const ids = Array.from({ length: 50 }, randomId);
  ids.forEach((id) => expect(z.uuidv4().safeParse(id).success).toBe(true));
  expect(new Set(ids).size).toBe(50);
});
