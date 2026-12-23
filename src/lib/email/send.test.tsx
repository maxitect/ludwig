import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const emailsSend = vi.hoisted(() => vi.fn(async () => ({ error: null })));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: emailsSend };
  },
}));
const env = vi.hoisted(() => ({
  VERCEL_ENV: undefined as string | undefined,
  RESEND_API_KEY: "key" as string | undefined,
  EMAIL_FROM: "Ludwig <a@b.c>",
}));
vi.mock("@/env", () => ({ env }));

const { sendEmail } = await import("./send");
const { CONTACT_EMAIL } = await import("@/config/about");

const email = (to: string) => ({
  to,
  subject: "Hello",
  react: <p>Body with a link</p>,
});
let log: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  emailsSend.mockClear();
  env.VERCEL_ENV = "preview";
  env.RESEND_API_KEY = "key";
  log = vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => log.mockRestore());

const logged = () => log.mock.calls.flat().join("\n");

describe("sendEmail", () => {
  it.each(["preview", undefined])(
    "skips a real address on %s even with a key, logging the domain only",
    async (vercelEnv) => {
      env.VERCEL_ENV = vercelEnv;
      await sendEmail(email("someone@example.com"));
      expect(emailsSend).not.toHaveBeenCalled();
      expect(logged()).toContain("*@example.com");
      expect(logged()).not.toContain("someone");
      expect(logged()).not.toContain("Body with a link");
    },
  );

  it("skips a real address with no key too", async () => {
    env.RESEND_API_KEY = undefined;
    await sendEmail(email("someone@example.com"));
    expect(logged()).not.toContain("someone");
  });

  it("logs a reserved address in full without sending", async () => {
    await sendEmail(email("a@e2e.test"));
    expect(emailsSend).not.toHaveBeenCalled();
    expect(logged()).toContain("a@e2e.test");
  });

  it("sends to the owner outside production", async () => {
    await sendEmail(email(CONTACT_EMAIL));
    expect(emailsSend).toHaveBeenCalledOnce();
  });

  it("sends every address in production", async () => {
    env.VERCEL_ENV = "production";
    await sendEmail(email("someone@example.com"));
    expect(emailsSend).toHaveBeenCalledOnce();
  });

  it("gives the mail client an unsubscribe button when it has a link for one", async () => {
    env.VERCEL_ENV = "production";
    await sendEmail({ ...email("someone@example.com"), oneClickUrl: "https://a.b/api/unsubscribe?token=t" });
    expect(emailsSend).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: {
          "List-Unsubscribe": "<https://a.b/api/unsubscribe?token=t>",
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      }),
      undefined,
    );
  });

  it("throws in production without a key, and not elsewhere", async () => {
    env.RESEND_API_KEY = undefined;
    env.VERCEL_ENV = "production";
    await expect(sendEmail(email("someone@example.com"))).rejects.toThrow(
      "RESEND_API_KEY is not set",
    );
    env.VERCEL_ENV = "preview";
    await expect(sendEmail(email("someone@example.com"))).resolves.toBeUndefined();
  });
});
