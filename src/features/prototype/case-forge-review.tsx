import { useRef, useState, type ReactNode } from "react";
import { RecordSheet } from "@/components/record-sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PdfCvAttachment } from "./cv-attachment";
import { fieldLabels, requirement, t2Questions, type Profile } from "./case-forge-data";

export const decisions = ["Zaproś", "Dopytaj", "Odłóż"] as const;
export type DecisionAction = (typeof decisions)[number];
export type CardView = "base" | "structure" | "example";

export type Review = {
  /** Decyzja zapisana na końcu. "Bez decyzji", gdy rekruter jej nie podjął. */
  action: DecisionAction | "Bez decyzji";
  /** Pierwsza wybrana decyzja. Różni się od `action`, jeśli rekruter ją zmienił. */
  firstAction: DecisionAction | null;
  /** Czas aktywnej oceny: od otwarcia karty do pierwszej decyzji. */
  decisionSeconds: number | null;
  /** Od otwarcia karty do zapisu, razem z pisaniem uzasadnienia i pytania. */
  totalSeconds: number;
  questionSeconds: number | null;
  invitationSeconds: number | null;
  reason: string;
  question: string;
  helpfulAiExcerpt?: string;
};

const seconds = (from: number, to: number) => Math.round((to - from) / 100) / 10;

export function ProjectDescription({
  profile,
  view,
  example,
}: {
  profile: Profile;
  view: CardView;
  example?: string;
}) {
  if (view === "structure") {
    return (
      <dl className="space-y-3">
        {profile.fields.map(
          (fact, index) =>
            fact && (
              <div key={fieldLabels[index]}>
                <dt className="font-semibold">{fieldLabels[index]}</dt>
                <dd>{fact}</dd>
              </div>
            ),
        )}
      </dl>
    );
  }
  return (
    <>
      <p>{profile.paragraph}</p>
      {view === "example" && (
        <>
          <h3>Przykład sprawdzenia wyniku AI</h3>
          {profile.aiAnswers ? (
            <dl className="space-y-3">
              {profile.aiAnswers.map((answer, index) => (
                <div key={t2Questions[index]}>
                  <dt className="font-semibold">{t2Questions[index]}</dt>
                  <dd className="whitespace-pre-wrap">{answer}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="whitespace-pre-wrap">
              {example || "Kandydat nie odpowiedział na opcjonalne pytania."}
            </p>
          )}
        </>
      )}
    </>
  );
}

/**
 * Karta oceny wspólna dla demonstracji i próby porównawczej. Rekruter najpierw
 * wybiera decyzję, a potem zapisuje uzasadnienie, zgodnie ze ścieżką z briefu.
 */
export function ReviewCard({
  profile,
  view,
  example,
  allowSkip = false,
  demo = false,
  recordAiHelpfulness = false,
  roleRequirement = requirement,
  status,
  onSave,
}: {
  profile: Profile;
  view: CardView;
  example?: string;
  allowSkip?: boolean;
  demo?: boolean;
  recordAiHelpfulness?: boolean;
  roleRequirement?: string;
  status?: ReactNode;
  onSave: (review: Review) => void;
}) {
  const questionStartedAt = useRef<number | null>(null);
  const [startedAt] = useState(() => performance.now());
  const [first, setFirst] = useState<{ action: DecisionAction; at: number } | null>(null);
  const [action, setAction] = useState<Review["action"] | null>(null);
  const [reason, setReason] = useState("");
  const [question, setQuestion] = useState("");
  const [aiHelpful, setAiHelpful] = useState<boolean | null>(null);
  const [aiExcerpt, setAiExcerpt] = useState("");
  const demoReasons = {
    Zaproś: "Chcę omówić ten wkład podczas rozmowy.",
    Dopytaj: "Potrzebuję doprecyzować zakres samodzielnej pracy.",
    Odłóż: "Na podstawie zgłoszenia odkładam decyzję o zaproszeniu.",
    "Bez decyzji": "Potrzebuję więcej informacji, żeby zdecydować o zgłoszeniu.",
  };
  const demoReason = (choice: Review["action"]) =>
    `${demoReasons[choice]} Deklarowany wkład: „${profile.fields[0]}”`;

  function chooseAction(next: Review["action"]) {
    if (next !== "Bez decyzji" && !first) {
      setFirst({ action: next, at: performance.now() });
    }
    setAction(next);
    if (!demo) return;

    setReason((current) =>
      !current.trim() || (action && current === demoReason(action)) ? demoReason(next) : current,
    );
    if (next === "Dopytaj") {
      setQuestion(
        (current) =>
          current.trim() ||
          "Co udało Ci się ustalić samodzielnie? Podaj konkretny przykład i opisz, jak sprawdziłaś lub sprawdziłeś wynik.",
      );
    }
    if (recordAiHelpfulness && next !== "Bez decyzji") {
      setAiHelpful((current) => current ?? true);
      setAiExcerpt((current) => current.trim() || profile.aiAnswers?.[2] || example || "");
    }
  }

  const ready =
    (!recordAiHelpfulness ||
      action === "Bez decyzji" ||
      (aiHelpful !== null && (!aiHelpful || aiExcerpt.trim()))) &&
    action !== null &&
    (action === "Bez decyzji" || (reason.trim() && (action !== "Dopytaj" || question.trim())));

  return (
    <>
      <h2 className="mb-3">{profile.name}</h2>
      <p className="mb-4">
        <strong>Wymaganie roli</strong> · {roleRequirement}
      </p>
      <RecordSheet
        label="Materiały kandydata"
        sections={[
          {
            value: "project",
            label: "Opis projektu",
            content: <ProjectDescription profile={profile} view={view} example={example} />,
          },
          {
            value: "cv",
            label: "CV",
            content: (
              <div className="space-y-4">
                {profile.cvFile && <PdfCvAttachment filename={profile.cvFile} />}
                <p>{profile.cv}</p>
                {profile.experience && (
                  <section aria-label="Doświadczenie zawodowe" className="space-y-4">
                    <h3>Doświadczenie zawodowe</h3>
                    {profile.experience.map((position) => (
                      <div key={position.title}>
                        <h4 className="font-semibold">{position.title}</h4>
                        <p className="text-sm text-muted-foreground">{position.period}</p>
                        <ul className="list-disc space-y-1 pl-5">
                          {position.details.map((detail) => (
                            <li key={detail}>{detail}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </section>
                )}
                {profile.qualifications && (
                  <section aria-label="Wykształcenie i umiejętności">
                    <h3>Wykształcenie i umiejętności</h3>
                    <ul className="list-disc pl-5">
                      {profile.qualifications.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            ),
          },
        ]}
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!ready || !action) return;
            const now = performance.now();
            onSave({
              action,
              firstAction: first?.action ?? null,
              decisionSeconds: first ? seconds(startedAt, first.at) : null,
              totalSeconds: seconds(startedAt, now),
              questionSeconds:
                action === "Dopytaj" && questionStartedAt.current !== null
                  ? seconds(questionStartedAt.current, now)
                  : null,
              invitationSeconds: action === "Zaproś" ? seconds(startedAt, now) : null,
              ...(recordAiHelpfulness && {
                helpfulAiExcerpt: action !== "Bez decyzji" && aiHelpful ? aiExcerpt.trim() : "",
              }),
              reason: reason.trim(),
              question: action === "Dopytaj" ? question.trim() : "",
            });
          }}
        >
          <div className="flex flex-wrap gap-2" role="group" aria-label="Decyzja">
            {decisions.map((option) => (
              <Button
                key={option}
                type="button"
                aria-pressed={option === action}
                variant={option === action ? "default" : "outline"}
                onClick={() => chooseAction(option)}
              >
                {option}
              </Button>
            ))}
            {allowSkip && (
              <Button
                type="button"
                variant="ghost"
                aria-pressed={action === "Bez decyzji"}
                onClick={() => chooseAction("Bez decyzji")}
              >
                Bez decyzji
              </Button>
            )}
          </div>
          {action && (
            <>
              <label className="field">
                <span>
                  {action === "Bez decyzji"
                    ? "Co powstrzymało Cię przed wyborem decyzji? (opcjonalnie)"
                    : "Co kandydat zrobił osobiście i na czym opierasz decyzję?"}
                </span>
                <Textarea
                  rows={3}
                  maxLength={2000}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              </label>
              {action === "Dopytaj" && (
                <label className="field">
                  <span>Pytanie do kandydata</span>
                  <Textarea
                    rows={2}
                    maxLength={2000}
                    onFocus={() => {
                      questionStartedAt.current ??= performance.now();
                    }}
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                  />
                </label>
              )}
              {recordAiHelpfulness && action !== "Bez decyzji" && (
                <fieldset className="space-y-2">
                  <legend>Czy opis pracy z AI pomógł Ci zdecydować, czy zaprosić kandydata?</legend>
                  {[true, false].map((value) => (
                    <label className="flex items-center gap-2" key={String(value)}>
                      <input
                        type="radio"
                        name="aiHelpful"
                        checked={aiHelpful === value}
                        onChange={() => setAiHelpful(value)}
                      />
                      {value ? "Tak, opis pomógł" : "Nie, opis nie pomógł"}
                    </label>
                  ))}
                  {aiHelpful && (
                    <label className="field">
                      <span>Który fragment opisu pracy z AI pomógł?</span>
                      <Textarea
                        rows={2}
                        maxLength={2000}
                        value={aiExcerpt}
                        onChange={(event) => setAiExcerpt(event.target.value)}
                      />
                    </label>
                  )}
                </fieldset>
              )}
              <Button type="submit" disabled={!ready}>
                {action === "Bez decyzji" ? "Zapisz bez decyzji" : `Zapisz decyzję · ${action}`}
              </Button>
            </>
          )}
          {status !== undefined && <div role="status">{status}</div>}
        </form>
      </RecordSheet>
    </>
  );
}
