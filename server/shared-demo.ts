import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";
import { initialState, stateSchema, transition } from "../src/features/prototype/model";
import { applicationAction, applicationSnapshot, roleFor } from "./shared-applications";

const MAX_FAILED_LOGINS = 5;
const LOGIN_WINDOW_MS = 60_000;

function json(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(body));
}

async function body(request: IncomingMessage) {
  let total = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    total += chunk.length;
    if (total > 256_000) throw new Error("Przekroczono limit rozmiaru zgłoszenia.");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export function sharedDemo(): Plugin {
  const file = process.env.DOROBOTY_DEMO_STATE;
  const anna = process.env.DOROBOTY_DEMO_ANNA_PASSWORD;
  const karolina = process.env.DOROBOTY_DEMO_KAROLINA_PASSWORD;

  return {
    name: "shared-demo",
    apply: "serve",
    configureServer(server) {
      if (!file && !anna && !karolina) return;
      if (
        !file?.endsWith(".doroboty-state.json") ||
        !anna ||
        !karolina ||
        anna.length < 16 ||
        karolina.length < 16 ||
        anna === karolina
      ) {
        throw new Error(
          "Shared demo requires a state file and two distinct passwords of 16+ characters.",
        );
      }
      const host = server.config.server.host;
      if (host && host !== "localhost" && host !== "127.0.0.1" && host !== "::1") {
        throw new Error("Shared demo must use a loopback address during local development.");
      }
      let failures = 0;
      let loginWindowEnds = 0;
      let state = existsSync(file)
        ? stateSchema.parse(JSON.parse(readFileSync(file, "utf8")))
        : initialState();

      server.middlewares.use(async (request, response, next) => {
        const path = (request.url ?? "").split("?")[0];
        if (path !== "/" && path !== "/index.html" && path !== "/__shared-demo") {
          next();
          return;
        }
        const credentials = request.headers.authorization ?? "";
        const now = Date.now();
        if (now >= loginWindowEnds) failures = 0;
        if (failures >= MAX_FAILED_LOGINS) {
          response.setHeader("Retry-After", String(Math.ceil((loginWindowEnds - now) / 1000)));
          json(response, 429, { message: "Za dużo prób logowania. Spróbuj ponownie za chwilę." });
          return;
        }
        const person = roleFor(credentials, anna, karolina);
        if (!person) {
          if (credentials) {
            if (failures === 0) loginWindowEnds = now + LOGIN_WINDOW_MS;
            failures++;
          }
          response.setHeader("WWW-Authenticate", 'Basic realm="DoRoboty demo"');
          json(response, 401, { message: "Zaloguj się do demo." });
          return;
        }
        if (path !== "/__shared-demo") {
          next();
          return;
        }
        if (request.method === "GET") {
          json(response, 200, applicationSnapshot(state, person));
          return;
        }
        if (request.method !== "POST") {
          json(response, 405, { message: "Ta metoda jest niedostępna." });
          return;
        }
        if (
          request.headers["content-type"] !== "application/json" ||
          request.headers["sec-fetch-site"] === "cross-site"
        ) {
          json(response, 403, { message: "Żądanie spoza demo." });
          return;
        }
        try {
          const action = applicationAction.parse(await body(request));
          const updated = transition({ ...state, activePersonId: person }, action);
          updated.activePersonId = null;
          writeFileSync(file + ".tmp", JSON.stringify(updated), { mode: 0o600 });
          renameSync(file + ".tmp", file);
          state = updated;
          json(response, 200, applicationSnapshot(state, person));
        } catch {
          json(response, 409, {
            message: "Nie zapisano zmiany. Odśwież dane i sprawdź zgłoszenie.",
          });
        }
      });
    },
  };
}
