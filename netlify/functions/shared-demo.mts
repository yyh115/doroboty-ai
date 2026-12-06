import { createHmac, timingSafeEqual } from "node:crypto";
import { getDatabase } from "@netlify/database";
import { initialState, stateSchema, transition } from "../../src/features/prototype/model";
import { applicationAction, applicationSnapshot, roleFor } from "../../server/shared-applications";

export const config = {
  path: "/__shared-demo",
  rateLimit: { windowLimit: 100, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

const maxBytes = 256_000;
const headers = { "Cache-Control": "no-store" };
const sessionName = "__Host-doroboty-demo";
const sessionLifetime = 3600;
const sessionFlags = "Path=/; Secure; HttpOnly; SameSite=Lax";
let database: ReturnType<typeof getDatabase> | undefined;

function json(status: number, body: unknown) {
  return Response.json(body, { status, headers });
}

function signature(value: string, key: string) {
  return createHmac("sha256", key).update(value).digest("base64url");
}

function signedInPerson(request: Request, key: string) {
  const cookie = (request.headers.get("cookie") ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(sessionName + "="));
  const [person, expiry, proof, extra] = (cookie?.slice(sessionName.length + 1) ?? "").split(".");
  if (
    (person !== "candidate-anna" && person !== "employer-brightlabs") ||
    !/^\d+$/.test(expiry ?? "") ||
    Number(expiry) <= Math.floor(Date.now() / 1000) ||
    !/^[\w-]{43}$/.test(proof ?? "") ||
    extra !== undefined
  )
    return null;

  const expected = signature(person + "." + expiry, key);
  return timingSafeEqual(Buffer.from(proof), Buffer.from(expected)) ? person : null;
}

function redirect(location: string, cookie?: string) {
  const responseHeaders = new Headers({ ...headers, Location: location });
  if (cookie) responseHeaders.set("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers: responseHeaders });
}

export default async function sharedDemo(request: Request) {
  const anna = process.env.DOROBOTY_DEMO_ANNA_PASSWORD;
  const karolina = process.env.DOROBOTY_DEMO_KAROLINA_PASSWORD;
  if (!anna || !karolina || anna.length < 16 || karolina.length < 16 || anna === karolina)
    return json(503, { message: "Demo nie jest skonfigurowane." });

  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (
    request.method === "POST" &&
    ((origin && origin !== url.origin) || request.headers.get("sec-fetch-site") === "cross-site")
  )
    return json(403, { message: "Żądanie spoza demo." });

  const key = JSON.stringify([anna, karolina]);
  if (request.method === "POST" && url.searchParams.has("logout"))
    return redirect("/#/auth/sign-in", sessionName + "=; Max-Age=0; " + sessionFlags);

  if (request.method === "POST" && url.searchParams.has("login")) {
    if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded"))
      return json(415, { message: "Użyj formularza logowania." });
    const text = await request.text();
    if (text.length > 4096) return json(413, { message: "Formularz jest za duży." });
    const fields = new URLSearchParams(text);
    const credentials = Buffer.from(
      (fields.get("username") ?? "") + ":" + (fields.get("password") ?? ""),
    ).toString("base64");
    const role = roleFor("Basic " + credentials, anna, karolina);
    if (!role) return redirect("/#/auth/sign-in?blad=1");

    const expires = Math.floor(Date.now() / 1000) + sessionLifetime;
    const value = role + "." + expires;
    return redirect(
      "/#/app",
      sessionName +
        "=" +
        value +
        "." +
        signature(value, key) +
        "; Max-Age=" +
        sessionLifetime +
        "; " +
        sessionFlags,
    );
  }

  const person = signedInPerson(request, key);
  if (!person) return json(401, { message: "Zaloguj się do demo." });

  if (request.method !== "GET" && request.method !== "POST")
    return json(405, { message: "Ta metoda jest niedostępna." });

  try {
    if (!database) {
      database = getDatabase();
      database.pool.on("error", () => console.error("Shared demo database connection closed."));
    }
    const db = database;
    if (request.method === "GET") {
      const [row] = await db.sql<{
        state: unknown;
      }>`SELECT state FROM doroboty_demo_state WHERE singleton`;
      const state = row ? stateSchema.parse(row.state) : initialState();
      return json(200, applicationSnapshot(state, person));
    }

    if (
      request.headers.get("content-type") !== "application/json" ||
      request.headers.get("sec-fetch-site") === "cross-site"
    )
      return json(403, { message: "Żądanie spoza demo." });

    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > maxBytes)
      return json(413, { message: "Przekroczono limit rozmiaru zgłoszenia." });

    let action;
    try {
      action = applicationAction.parse(JSON.parse(raw));
    } catch {
      return json(400, { message: "Nieprawidłowe zgłoszenie." });
    }

    const client = await db.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "INSERT INTO doroboty_demo_state (singleton, state) VALUES (true, $1::jsonb) ON CONFLICT DO NOTHING",
        [JSON.stringify(initialState())],
      );
      const { rows } = await client.query(
        "SELECT state FROM doroboty_demo_state WHERE singleton FOR UPDATE",
      );
      const state = stateSchema.parse(rows[0].state);
      let updated;
      try {
        updated = transition({ ...state, activePersonId: person }, action);
      } catch {
        await client.query("ROLLBACK");
        return json(409, { message: "Nie zapisano zmiany. Sprawdź aktualny etap zgłoszenia." });
      }
      updated.activePersonId = null;
      await client.query("UPDATE doroboty_demo_state SET state = $1::jsonb WHERE singleton", [
        JSON.stringify(updated),
      ]);
      await client.query("COMMIT");
      return json(200, applicationSnapshot(updated, person));
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch {
    return json(503, { message: "Zapis zgłoszeń jest chwilowo niedostępny." });
  }
}
