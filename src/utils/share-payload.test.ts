// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shareMessage, sharePayload } from "./share-payload";

beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    configurable: true,
  });
});
afterEach(() => {
  Object.assign(navigator, { share: undefined });
  vi.restoreAllMocks();
});

describe("sharePayload", () => {
  it("opens the share sheet where there is one", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share });
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    expect(await sharePayload("Text", "https://x.test/")).toBe("shared");
    expect(share).toHaveBeenCalledWith({ text: "Text", url: "https://x.test/" });
    expect(writeText).not.toHaveBeenCalled();
  });

  it("stops when the sheet is cancelled", async () => {
    Object.assign(navigator, {
      share: vi.fn().mockRejectedValue(new DOMException("Cancelled", "AbortError")),
    });
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    expect(await sharePayload("Text", "https://x.test/")).toBe("cancelled");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("falls back to the clipboard when the sheet fails", async () => {
    Object.assign(navigator, {
      share: vi.fn().mockRejectedValue(new DOMException("No", "NotAllowedError")),
    });
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    expect(await sharePayload("Text", "https://x.test/")).toBe("copied");
    expect(writeText).toHaveBeenCalledWith("Text\nhttps://x.test/");
  });

  it("fails when the clipboard refuses", async () => {
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    expect(await sharePayload("Text", "https://x.test/")).toBe("failed");
  });
});

describe("shareMessage", () => {
  it("speaks only for a copy or a failure", () => {
    expect(shareMessage("copied")).toBe("Copied to the clipboard.");
    expect(shareMessage("failed")).toBe("The result could not be copied.");
    expect(shareMessage("shared")).toBeNull();
    expect(shareMessage("cancelled")).toBeNull();
  });
});
