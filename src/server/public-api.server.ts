import { createClient } from "@supabase/supabase-js";

type LegacyResponse = {
  status: (code: number) => LegacyResponse;
  json: (body: unknown) => Response;
  send: (body: string) => Response;
  end: () => Response;
  setHeader: (key: string, value: string) => void;
  redirect: (code: number, target: string) => Response;
};
type LegacyHandler = (
  req: {
    method: string;
    query: Record<string, string>;
    body: unknown;
    headers: Record<string, string>;
    userId?: string;
  },
  res: LegacyResponse,
  db?: unknown,
) => Promise<Response>;

export function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("The data service is unavailable.");
  return createClient(url, key, {
    auth: { persistSession: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export async function runPublicApi(request: Request, name: string): Promise<Response> {
  const methods: Record<string, string> = {
    "embed-topic": "POST",
    "propose-topic": "POST",
    "propose-claim": "POST",
    "report-complaint": "POST",
    "market-odds": "GET",
    "sports-ticker": "GET",
  };
  if (request.method === "OPTIONS")
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      },
    });
  if (request.method !== methods[name])
    return Response.json({ error: "Method not allowed." }, { status: 405 });
  const headers = new Headers({ "Content-Type": "application/json" });
  let status = 200;
  const res: LegacyResponse = {
    status: (code) => {
      status = code;
      return res;
    },
    json: (body) => Response.json(body, { status, headers }),
    send: (body) => new Response(body, { status, headers }),
    end: () => new Response(null, { status, headers }),
    setHeader: (key, value) => headers.set(key, value),
    redirect: (code, target) => new Response(null, { status: code, headers: { location: target } }),
  };
  let body: unknown = {};
  if (request.method === "POST") {
    if (Number(request.headers.get("content-length")) > 16000)
      return Response.json({ error: "Submission is too large." }, { status: 413 });
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid submission." }, { status: 400 });
    }
  }
  const req: Parameters<LegacyHandler>[0] = {
    method: request.method,
    query: Object.fromEntries(new URL(request.url).searchParams),
    body,
    headers: Object.fromEntries(request.headers),
  };
  let db: unknown;
  if (["embed-topic", "propose-topic", "propose-claim"].includes(name)) {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return Response.json({ error: "Please sign in to continue." }, { status: 401 });
    const { data, error } = await publicClient().auth.getUser(token);
    if (error || !data.user?.email_confirmed_at)
      return Response.json({ error: "Please verify your email and sign in." }, { status: 401 });
    req.userId = data.user.id;
  }
  if (["propose-topic", "propose-claim", "report-complaint"].includes(name)) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    db = supabaseAdmin;
  }
  try {
    let handler: LegacyHandler;
    switch (name) {
      case "embed-topic":
        handler = (await import("./legacy/embed-topic.js")).default;
        break;
      case "propose-topic":
        handler = (await import("./legacy/propose-topic.js")).default;
        break;
      case "propose-claim":
        handler = (await import("./legacy/propose-claim.js")).default;
        break;
      case "report-complaint":
        handler = (await import("./legacy/report-complaint.js")).default;
        break;
      case "market-odds":
        handler = (await import("./legacy/market-odds.js")).default;
        break;
      case "sports-ticker":
        handler = (await import("./legacy/sports-ticker.js")).default;
        break;
      default:
        return Response.json({ error: "Not found." }, { status: 404 });
    }
    return await handler(req, res, db);
  } catch {
    return Response.json(
      { error: "This service is temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
}
