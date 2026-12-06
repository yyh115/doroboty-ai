import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { profiles, recruiterTask, type Profile } from "./case-forge-data";
import { ReviewCard, type Review } from "./case-forge-review";

type Task = { profile: Profile; changed: boolean };
type Result = Review & {
  candidate: string;
  test: "T2";
  variant: "A" | "B";
  exampleProvided: boolean | null;
};

function assignTasks(session: number): Task[] {
  const firstProfile = Math.floor((session - 1) / 2) % profiles.length;
  return Array.from({ length: profiles.length }, (_, position) => ({
    profile: profiles[(firstProfile + position) % profiles.length],
    changed: (position + session) % 2 === 0,
  }));
}

function median(values: (number | null)[]) {
  const sorted = values.filter((value): value is number => value !== null).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function summarize(results: Result[]) {
  const test = "T2" as const;
  const variants = ["A", "B"] as const;
  return variants.map((variant) => {
    const group = results.filter((result) => result.variant === variant);
    const decisions = group.filter((result) => result.action !== "Bez decyzji");
    const invited = decisions.filter((result) => result.action === "Zaproś");
    const followUps = decisions.filter((result) => result.action === "Dopytaj");
    // Each T2 form variant has one additional synthetic visitor who did not submit.
    const completion = { submitted: group.length, sawForm: group.length + 1 };
    return {
      test,
      variant,
      assessments: group.length,
      decisions: decisions.length,
      withoutDecision: group.length - decisions.length,
      invited: invited.length,
      followUps: followUps.length,
      completion,
      aiHelpfulness:
        variant === "B"
          ? {
              helpful: group.filter((result) => Boolean(result.helpfulAiExcerpt)).length,
              withDescription: group.filter((result) => result.exampleProvided === true).length,
            }
          : null,
      evaluationSeconds: median(decisions.map((result) => result.decisionSeconds)),
      invitationSeconds: median(invited.map((result) => result.invitationSeconds)),
      questionSeconds: median(followUps.map((result) => result.questionSeconds)),
    };
  });
}

const formatSeconds = (value: number | null) =>
  value === null ? "—" : `${value.toLocaleString("pl-PL", { maximumFractionDigits: 2 })} s`;

export function CaseForgeStudy({ onExit }: { onExit: () => void }) {
  const [session, setSession] = useState(1);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const [moderatorNotes, setModeratorNotes] = useState("");
  const task = tasks[results.length];
  const summary = task || !tasks.length ? [] : summarize(results);

  return (
    <div className="space-y-5">
      {!tasks.length ? (
        <form
          className="prototype-panel space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setTasks(assignTasks(session));
          }}
        >
          <h2>Demo sesji T2</h2>
          <p>
            Wybierz decyzję. Przykładowe notatki wypełnią się automatycznie i możesz je zmienić
            przed zapisem.
          </p>
          <p>
            Sześć fikcyjnych aplikacji. W każdej zapoznaj się z CV i opisem projektu przed decyzją.
          </p>
          <blockquote>{recruiterTask}</blockquote>
          <label className="field">
            <span>Numer sesji</span>
            <Input
              required
              type="number"
              min={1}
              max={999999}
              step={1}
              value={Number.isNaN(session) ? "" : session}
              onChange={(event) => setSession(event.target.valueAsNumber)}
            />
          </label>
          <p>
            Każdej kolejnej osobie przypisz następny numer. Pobierz wyniki przed opuszczeniem
            widoku.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Rozpocznij próbę</Button>
            <Button type="button" variant="outline" onClick={onExit}>
              Wróć do kandydatów
            </Button>
          </div>
        </form>
      ) : task ? (
        <>
          <p role="status">
            Ocenione zgłoszenia: {results.length} z {tasks.length}
          </p>
          {reviewing ? (
            <ReviewCard
              key={task.profile.name}
              profile={task.profile}
              view={task.changed ? "example" : "base"}
              example={task.profile.example}
              allowSkip
              demo
              recordAiHelpfulness={task.changed && Boolean(task.profile.example.trim())}
              onSave={(review) => {
                setResults((previous) => [
                  ...previous,
                  {
                    ...review,
                    candidate: task.profile.name,
                    test: "T2",
                    variant: task.changed ? "B" : "A",
                    exampleProvided: task.changed ? Boolean(task.profile.example) : null,
                  },
                ]);
                setReviewing(false);
              }}
            />
          ) : (
            <article className="prototype-panel space-y-3">
              <h2>Następne zgłoszenie</h2>
              <Button onClick={() => setReviewing(true)}>
                Otwórz aplikację {task.profile.name}
              </Button>
            </article>
          )}
        </>
      ) : (
        <div className="prototype-panel space-y-4">
          <h2>Próba zakończona</h2>
          <p role="status">Zapisano {results.length} ocen.</p>
          {summary.map(
            (row) =>
              row.aiHelpfulness && (
                <p key={row.test + row.variant}>
                  <strong>Przydatność opisu pracy z AI w decyzji o zaproszeniu</strong>{" "}
                  {row.aiHelpfulness.withDescription
                    ? `${row.aiHelpfulness.helpful}/${row.aiHelpfulness.withDescription} kart z opisem`
                    : "Brak ocenionych kart z opisem."}
                </p>
              ),
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="pb-2 text-left font-semibold">Wyniki według wariantu</caption>
              <thead>
                <tr>
                  {[
                    "Wariant",
                    "Oceny z decyzją",
                    "Bez decyzji",
                    "Mediana oceny",
                    "Dopytania / mediana czasu",
                    "Zaproszenia / mediana czasu",
                    "Wysłane / wyświetlone (symulacja)",
                  ].map((label) => (
                    <th key={label} scope="col" className="p-2">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {summary.map((row) => (
                  <tr key={row.test + row.variant} className="border-t">
                    <th scope="row" className="p-2">
                      {row.test} · {row.variant}
                    </th>
                    <td className="p-2">
                      {row.decisions}/{row.assessments}
                    </td>
                    <td className="p-2">{row.withoutDecision}</td>
                    <td className="p-2">{formatSeconds(row.evaluationSeconds)}</td>
                    <td className="p-2">
                      {row.followUps} / {formatSeconds(row.questionSeconds)}
                    </td>
                    <td className="p-2">
                      {row.invited} / {formatSeconds(row.invitationSeconds)}
                    </td>
                    <td className="p-2">
                      {row.completion
                        ? `${row.completion.submitted}/${row.completion.sawForm}`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm">
            T2 A: bez pytań o pracę z AI. T2 B: z opcjonalnymi pytaniami. Ukończenie T2 jest
            symulowane: każdy wariant obejmuje dodatkowo jedno niewysłane zgłoszenie spoza sześciu
            kart.
          </p>
          <p className="text-sm">
            Czas oceny liczymy do pierwszej decyzji, czas dopytania od wejścia w pole pytania do
            zapisu, a czas zaproszenia od otwarcia karty do zapisu decyzji „Zaproś”. Zaproszenia są
            decyzjami w sesji testowej.
          </p>
          <section aria-labelledby="study-observations" className="space-y-3">
            <h3 id="study-observations">Co zdecydowało w poszczególnych zgłoszeniach?</h3>
            <p className="text-sm">
              Użyj tych odpowiedzi i klucza profili, aby ocenić trafność przypisania wkładu oraz
              odróżnić brak informacji od weryfikacji deklaracji.
            </p>
            {results.map((result) => (
              <details
                key={result.candidate}
                className="rounded border border-border p-3"
                open={result.action === "Dopytaj" || result.action === "Bez decyzji"}
              >
                <summary className="cursor-pointer font-semibold">
                  {result.candidate} · {result.test} {result.variant} · {result.action}
                </summary>
                <div className="mt-3 space-y-2 break-words">
                  <p>
                    <strong>
                      {result.action === "Bez decyzji" ? "Powód braku decyzji" : "Uzasadnienie"}
                    </strong>{" "}
                    · {result.reason || "Nie podano."}
                  </p>
                  {result.question && (
                    <p>
                      <strong>Pytanie do kandydata</strong> · {result.question}
                    </p>
                  )}
                  {result.exampleProvided !== null && (
                    <p>
                      Odpowiedź T2:{" "}
                      {result.exampleProvided ? "pokazana" : "kandydat pominął pytanie"}.
                    </p>
                  )}
                  {result.helpfulAiExcerpt && (
                    <p>Pomocny fragment opisu pracy z AI · {result.helpfulAiExcerpt}</p>
                  )}
                  {result.firstAction && result.firstAction !== result.action && (
                    <p>Pierwszy wybór: {result.firstAction}.</p>
                  )}
                  <p>
                    Czas do pierwszego wyboru: {formatSeconds(result.decisionSeconds)}. Czas na
                    karcie: {formatSeconds(result.totalSeconds)}.
                  </p>
                </div>
              </details>
            ))}
          </section>
          <label className="field">
            <span>Uwagi prowadzącej · przerwy, pomoc, zakłócenia (z nazwiskiem kandydata)</span>
            <Textarea
              rows={3}
              maxLength={2000}
              value={moderatorNotes}
              onChange={(event) => setModeratorNotes(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                const url = URL.createObjectURL(
                  new Blob(
                    [
                      JSON.stringify(
                        {
                          session,
                          moderatorNotes: moderatorNotes.trim(),
                          results,
                          summary,
                          formCompletionSimulated: true,
                          demo: true,
                        },
                        null,
                        2,
                      ),
                    ],
                    { type: "application/json" },
                  ),
                );
                const link = document.createElement("a");
                link.href = url;
                link.download = `case-forge-sesja-${session}.json`;
                link.click();
                window.setTimeout(() => URL.revokeObjectURL(url), 1000);
              }}
            >
              Pobierz wyniki
            </Button>
            <Button variant="outline" onClick={onExit}>
              Wróć do kandydatów
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
