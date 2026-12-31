import { type Download } from "@/lib/api/client";

/** Hands loaded content to the browser as a file to keep. */
export function saveFile({ content, name }: Download) {
  const address = URL.createObjectURL(content);
  const link = document.createElement("a");
  link.href = address;
  link.download = name;
  link.click();
  // The browser starts to read the content only after the click.
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}
