import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// jsdom draws nothing, so it cannot scroll either. Tests of the server run without jsdom.
if (typeof Element !== "undefined") Element.prototype.scrollIntoView = () => {};

afterEach(() => {
  cleanup();
});
