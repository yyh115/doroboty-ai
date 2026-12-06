import { getDatabase } from "@netlify/database";
import { initialState, stateSchema, transition } from "../../src/features/prototype/model";
import { applicationAction, applicationSnapshot, roleFor } from "../../server/shared-applications";

export const config = {
  path: "/__shared-demo",
  rateLimit: { windowLimit: 100, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

const maxBytes = 256_000;
const headers = { "Cache-Control": "no-store" };
let database: ReturnType<typeof getDatabase> | undefined;

function json(status: number, body: unknown) {
  return Response.json(body, { status, headers });
}

export default async function sharedDemo(request: Request) {
  const anna = process.env.DOROBOTY_DEMO_ANNA_PASSWORD;
  const karolina = process.env.DOROBOTY_DEMO_KAROLINA_PASSWORD;
  if (!anna || !karolina || anna.length < 16 || karolina.length < 16 || anna === karolina)
    return json(503, { message: "Demo nie jest skonfigurowane." });

  const person = roleFor(request.headers.get("authorization") ?? "", anna, karolina);
  if (!person)
    return new Response("Zaloguj się do demo.", {
      status: 401,
      headers: { ...headers, "WWW-Authenticate": 'Basic realm="DoRoboty demo"' },
    });

  if (request.method === "GET" && new URL(request.url).searchParams.get("login") === "1")
    return new Response(null, { status: 303, headers: { ...headers, Location: "/#/app" } });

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
