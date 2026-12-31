import { waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { channelName, listenToOtherTabs } from "./other-tabs";

const otherTab = new BroadcastChannel(channelName);
afterEach(() => otherTab.close());

it("tells about each message from another tab until it is stopped", async () => {
  const [first, second] = [vi.fn(), vi.fn()];
  const stop = listenToOtherTabs(first);
  listenToOtherTabs(second);
  otherTab.postMessage(null);
  await waitFor(() => expect(first).toHaveBeenCalledOnce());

  stop();
  otherTab.postMessage(null);
  await waitFor(() => expect(second).toHaveBeenCalledTimes(2));
  expect(first).toHaveBeenCalledOnce();
});
