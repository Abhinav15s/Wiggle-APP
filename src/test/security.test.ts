import { afterEach, describe, expect, it } from "vitest";
import { isAuthorizedCron } from "@/routes/api/internal/hive-snapshot-cron";

describe("Cron endpoint authorization", () => {
  const originalSecret = process.env["CRON_SECRET"];

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env["CRON_SECRET"];
    } else {
      process.env["CRON_SECRET"] = originalSecret;
    }
  });

  it("fails closed when CRON_SECRET is unset or blank", () => {
    delete process.env["CRON_SECRET"];
    const req = new Request("http://localhost/api/internal/hive-snapshot-cron");
    expect(isAuthorizedCron(req)).toBe(false);

    process.env["CRON_SECRET"] = "   ";
    expect(isAuthorizedCron(req)).toBe(false);
  });

  it("rejects missing or mismatched secrets", () => {
    process.env["CRON_SECRET"] = "super-secret-cron-token-1234";

    expect(isAuthorizedCron(new Request("http://localhost/api/internal/hive-snapshot-cron"))).toBe(
      false,
    );

    expect(
      isAuthorizedCron(
        new Request("http://localhost/api/internal/hive-snapshot-cron", {
          headers: { authorization: "Bearer wrong-token" },
        }),
      ),
    ).toBe(false);
  });

  it("accepts matching Bearer or x-cron-secret header", () => {
    process.env["CRON_SECRET"] = "super-secret-cron-token-1234";

    expect(
      isAuthorizedCron(
        new Request("http://localhost/api/internal/hive-snapshot-cron", {
          headers: { authorization: "Bearer super-secret-cron-token-1234" },
        }),
      ),
    ).toBe(true);

    expect(
      isAuthorizedCron(
        new Request("http://localhost/api/internal/hive-snapshot-cron", {
          headers: { "x-cron-secret": "super-secret-cron-token-1234" },
        }),
      ),
    ).toBe(true);
  });
});
