import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { t2Questions } from "./case-forge-data";
import { PageTitle } from "./shell";

const storageKey = "doroboty.case-forge.candidate-study.v1";
const observationSchema = z.object({
  session: z.number().int().min(1).max(999999),
  variant: z.enum(["A", "B"]),
  viewedAt: z.iso.datetime(),
  outcome: z.enum(["viewed", "submitted", "stopped"]),
  endedAt: z.iso.datetime().optional(),
  answered: z.boolean().optional(),
  reason: z.string().max(600).optional(),
});
const observationsSchema = z.array(observationSchema);
type Observation = z.infer<typeof observationSchema>;

function readObservations() {
  return observationsSchema.parse(JSON.parse(localStorage.getItem(storageKey) ?? "[]"));
}

function saveObservation(observation: Observation) {
  const prior = readObservations().filter((item) => item.session !== observation.session);
  localStorage.setItem(storageKey, JSON.stringify([...prior, observation]));
}

export function CaseForgeCandidateStudy() {
  const [session, setSession] = useState("");
  const [observation, setObservation] = useState<Observation | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [stopping, setStopping] = useState(false);
  const [report, setReport] = useState<Observation[] | null>(null);
  const [error, setError] = useState("");

  function finish(outcome: "submitted" | "stopped") {
    if (!observation || observation.outcome !== "viewed") return;
    try {
      const current = readObservations().find((item) => item.session === observation.session);
      if (current?.outcome !== "viewed") {
        setError("Ta sesja jest już zakończona.");
        return;
      }
      const updated: Observation = {
        ...observation,
        outcome,
        endedAt: new Date().toISOString(),
        ...(outcome === "submitted" && observation.variant === "B"
          ? { answered: answers.some((answer) => Boolean(answer.trim())) }
          : {}),
        ...(outcome === "stopped" && reason.trim() ? { reason: reason.trim() } : {}),
      };
      saveObservation(updated);
      setError("");
      setObservation(updated);
    } catch {
      setError("Nie udało się zapisać wyniku w tej przeglądarce.");
    }
  }

  return (
    <section className="pp-container prototype-section max-w-3xl space-y-5">
      <PageTitle>Próba formularza aplikacji</PageTitle>
      {error && <p role="alert">{error}</p>}
      {report ? (
        <section className="prototype-panel space-y-4">
          <h2>Wyniki formularza</h2>
          <p>
            Wyniki obejmują sesje zapisane w tej przeglądarce. Otwarte sesje bez wysłania wchodzą do
            mianownika.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Ukończenie według wariantu</caption>
              <thead>
                <tr>
                  {[
                    "Wariant",
                    "Wyświetlone",
                    "Wysłane",
                    "Wysłane bez odpowiedzi T2",
                    "Zakończone bez wysłania",
                    "Otwarte bez wyniku",
                  ].map((label) => (
                    <th scope="col" key={label} className="p-2">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(["A", "B"] as const).map((variant) => {
                  const group = report.filter((item) => item.variant === variant);
                  const submitted = group.filter((item) => item.outcome === "submitted");
                  return (
                    <tr key={variant} className="border-t">
                      <th scope="row" className="p-2">
                        {variant}
                      </th>
                      <td className="p-2">{group.length}</td>
                      <td className="p-2">
                        {group.length ? `${submitted.length}/${group.length}` : "—"}
                      </td>
                      <td className="p-2">
                        {variant === "B"
                          ? submitted.filter((item) => item.answered === false).length
                          : "—"}
                      </td>
                      <td className="p-2">
                        {group.filter((item) => item.outcome === "stopped").length}
                      </td>
                      <td className="p-2">
                        {group.filter((item) => item.outcome === "viewed").length}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {report.some((item) => item.reason) && (
            <ul className="space-y-2 break-words">
              {report
                .filter((item) => item.reason)
                .map((item) => (
                  <li key={item.session}>
                    Sesja {item.session} · {item.variant} · {item.reason}
                  </li>
                ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                const url = URL.createObjectURL(
                  new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
                );
                const link = document.createElement("a");
                link.href = url;
                link.download = "case-forge-proba-kandydacka.json";
                link.click();
                window.setTimeout(() => URL.revokeObjectURL(url), 1000);
              }}
            >
              Pobierz wyniki
            </Button>
            <Button variant="outline" onClick={() => setReport(null)}>
              Wróć do startu
            </Button>
          </div>
        </section>
      ) : !observation ? (
        <form
          className="prototype-panel space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const number = Number(session);
            if (!Number.isInteger(number) || number < 1 || number > 999999) return;
            try {
              const prior = readObservations().find((item) => item.session === number);
              if (prior) {
                setError("Ten numer był już użyty. Nadaj kolejnej osobie nowy numer.");
                return;
              }
              const next: Observation = {
                session: number,
                variant: number % 2 === 1 ? "A" : "B",
                viewedAt: new Date().toISOString(),
                outcome: "viewed",
              };
              saveObservation(next);
              setError("");
              setObservation(next);
            } catch {
              setError("Nie można rozpocząć pomiaru bez lokalnego zapisu.");
            }
          }}
        >
          <p>Fikcyjna oferta i przykładowe CV. Numer sesji nadaje osoba prowadząca.</p>
          <label className="field">
            <span>Numer sesji</span>
            <Input
              required
              type="number"
              min={1}
              max={999999}
              step={1}
              value={session}
              onChange={(event) => setSession(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Otwórz formularz</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                try {
                  setReport(readObservations());
                  setError("");
                } catch {
                  setError("Nie udało się odczytać wyników z tej przeglądarki.");
                }
              }}
            >
              Wyniki dla prowadzącej
            </Button>
          </div>
        </form>
      ) : observation.outcome !== "viewed" ? (
        <section className="prototype-panel space-y-4">
          <h2 role="status">
            {observation.outcome === "submitted"
              ? "Zgłoszenie testowe wysłane"
              : "Próba zakończona bez wysłania"}
          </h2>
          <Button
            variant="outline"
            onClick={() => {
              setObservation(null);
              setSession("");
              setAnswers([]);
              setReason("");
              setStopping(false);
            }}
          >
            Wróć do startu
          </Button>
        </section>
      ) : (
        <form
          className="record-sheet application-form space-y-4 p-5"
          onSubmit={(event) => {
            event.preventDefault();
            finish(stopping ? "stopped" : "submitted");
          }}
        >
          <h2>Specjalista ds. oceny AI</h2>
          <p>
            Zespół szuka osoby, która samodzielnie ustala kryteria oceny odpowiedzi asystenta.
            Przejdź zgłoszenie tak, jak zwykle. Możesz wysłać aplikację albo zakończyć wcześniej.
          </p>
          <section aria-label="Przykładowe CV">
            <h3>CV Marty Wilk · dołączone</h3>
            <p>
              Analityczka jakości. Dwa lata oceny odpowiedzi asystenta wsparcia i dokumentowania
              błędów przed wdrożeniem.
            </p>
          </section>
          {stopping ? (
            <label className="field">
              <span>Co skłoniło Cię do zakończenia? (opcjonalnie)</span>
              <Textarea
                rows={2}
                maxLength={600}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </label>
          ) : (
            observation.variant === "B" && (
              <fieldset className="space-y-3">
                <legend>Przykład pracy z AI (opcjonalnie)</legend>
                {t2Questions.map((question, index) => (
                  <label key={question} className="field">
                    <span>{question}</span>
                    <Textarea
                      rows={2}
                      maxLength={600}
                      value={answers[index] ?? ""}
                      onChange={(event) => {
                        const value = event.target.value;
                        setAnswers((previous) =>
                          t2Questions.map((_, slot) =>
                            slot === index ? value : (previous[slot] ?? ""),
                          ),
                        );
                      }}
                    />
                  </label>
                ))}
              </fieldset>
            )
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit">
              {stopping ? "Zakończ bez wysłania" : "Wyślij zgłoszenie testowe"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setStopping(!stopping)}>
              {stopping ? "Wróć do formularza" : "Przerwij aplikowanie"}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
