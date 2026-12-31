export const channelName = "team-session";

let channel: BroadcastChannel | undefined;

/** One object for both directions, because it does not hear what it says itself. */
function otherTabs(): BroadcastChannel {
  channel ??= new BroadcastChannel(channelName);
  return channel;
}

/** All tabs of a browser share one sign-in, so call this whenever it has changed. */
export function tellOtherTabs() {
  otherTabs().postMessage(null);
}

/** Calls `listener` when the sign-in has changed in another tab. Returns how to stop that. */
export function listenToOtherTabs(listener: () => void): () => void {
  const tabs = otherTabs();
  tabs.addEventListener("message", listener);
  return () => tabs.removeEventListener("message", listener);
}
