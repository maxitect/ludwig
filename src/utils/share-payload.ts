export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

/** Opens the share sheet where there is one, and copies the text and link to the clipboard elsewhere. */
export async function sharePayload(
  text: string,
  url: string,
): Promise<ShareOutcome> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ text, url });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return "copied";
  } catch {
    return "failed";
  }
}

/** The status line for an outcome; a shared or cancelled sheet needs none. */
export function shareMessage(outcome: ShareOutcome) {
  if (outcome === "copied") return "Copied to the clipboard.";
  if (outcome === "failed") return "The result could not be copied.";
  return null;
}
