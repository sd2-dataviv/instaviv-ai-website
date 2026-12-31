const indianTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

/** "30 Dec 2026, 9:05 pm", in Indian time wherever the member is. */
export function formatMoment(moment: string): string {
  return indianTime.format(new Date(moment));
}
