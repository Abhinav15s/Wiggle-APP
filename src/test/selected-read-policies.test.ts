import { describe, expect, it } from "vitest";
import { loadEnv } from "vite";

// Integration tests: load the temporary fixtures from the adjacent SQL file,
// run with RUN_SECURITY_POLICY_TESTS=1, then execute its cleanup statements.
const env = loadEnv("test", process.cwd(), "VITE_");
const enabled = process.env["RUN_SECURITY_POLICY_TESTS"] === "1";

async function visibleIds(table: string, ids: string[]) {
  const url = env["VITE_SUPABASE_URL"];
  const key = env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Public database configuration is missing.");
  const endpoint = new URL(`${url}/rest/v1/${table}`);
  endpoint.searchParams.set("select", "id");
  endpoint.searchParams.set("id", `in.(${ids.join(",")})`);
  const response = await fetch(endpoint, { headers: { apikey: key } });
  expect(response.status).toBe(200);
  const rows = (await response.json()) as { id: string }[];
  return rows.map((row) => row.id).sort();
}

describe.skipIf(!enabled)("Selected public-read policies (live database)", () => {
  it("exposes evidence only for published Signals", async () => {
    expect(
      await visibleIds("signal_evidence", [
        "security-check-20261207-evidence-public",
        "security-check-20261207-evidence-private",
      ]),
    ).toEqual(["security-check-20261207-evidence-public"]);
  });

  it("exposes snapshots only for published Signals", async () => {
    expect(
      await visibleIds("signal_snapshots", [
        "fe121207-0000-4000-8000-000000000001",
        "fe121207-0000-4000-8000-000000000002",
      ]),
    ).toEqual(["fe121207-0000-4000-8000-000000000001"]);
  });

  it("exposes opened questions but excludes drafts and future openings", async () => {
    expect(
      await visibleIds("forecasting_questions", [
        "fe121207-0000-4000-8000-000000000011",
        "fe121207-0000-4000-8000-000000000012",
        "fe121207-0000-4000-8000-000000000013",
      ]),
    ).toEqual(["fe121207-0000-4000-8000-000000000011"]);
  });

  it("exposes published news but excludes future publication", async () => {
    expect(
      await visibleIds("broadcast_feed", [
        "security-check-20261207-news-public",
        "security-check-20261207-news-future",
      ]),
    ).toEqual(["security-check-20261207-news-public"]);
  });
});
