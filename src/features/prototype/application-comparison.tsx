import { useState } from "react";
import { Button } from "@/components/ui/button";
import { type Application } from "./model";
import { ReviewCard, type CardView, type Review } from "./case-forge-review";

const views = [
  ["base", "Karta bazowa"],
  ["structure", "T1 · Podział wkładu"],
  ["example", "T2 · Przykład sprawdzenia AI"],
] as const;

export function ApplicationComparison({ application }: { application: Application }) {
  const [view, setView] = useState<CardView | null>(null);
  const [review, setReview] = useState<Partial<Record<CardView, Review>>>({});
  const evidence = application.projectEvidence;
  if (!evidence) return null;
  const fields = [evidence.own, evidence.team, evidence.example] as const;
  const invite = application.events.find((event) => event.stage === "interview_invited");
  const interview = application.events.some((event) => event.stage === "first_conversation_held");
  const hours = invite
    ? (Date.parse(invite.at) - Date.parse(application.events[0].at)) / 3600000
    : null;
  const selectedReview = view && review[view];
  return (
    <section
      className="prototype-section max-w-4xl space-y-4"
      aria-labelledby="application-comparison-title"
    >
      <h2 id="application-comparison-title">Case Forge · Porównaj karty tego zgłoszenia</h2>
      <p>
        Wybierz kartę, żeby rozpocząć pomiar czasu do pierwszej decyzji. Ocena testowa nie zmienia
        etapu rekrutacji.
      </p>
      <div role="group" aria-label="Wariant karty zgłoszenia" className="flex flex-wrap gap-2">
        {views
          .filter(([id]) => id !== "example" || evidence.form !== "standard")
          .map(([id, label]) => (
            <Button
              key={id}
              aria-pressed={id === view}
              variant={id === view ? "default" : "outline"}
              onClick={() => setView(id)}
            >
              {label}
            </Button>
          ))}
      </div>
      {view && (
        <ReviewCard
          key={view}
          view={view}
          example={evidence.ai}
          roleRequirement="Przygotowuje eksperymenty i ustala kryteria odbioru rozwiązań AI."
          profile={{
            name: application.candidateName,
            cv: application.cv,
            paragraph: fields.filter(Boolean).join(" ") || application.answer,
            fields: fields.some(Boolean) ? fields : ["", "", application.answer],
            example: evidence.ai,
          }}
          onSave={(result) => setReview((previous) => ({ ...previous, [view]: result }))}
          status={
            selectedReview && (
              <div className="space-y-2">
                <p>
                  <strong>Zapisano obserwację · {selectedReview.action}</strong> ·{" "}
                  {selectedReview.decisionSeconds} s do pierwszej decyzji
                </p>
                <p>{selectedReview.reason}</p>
                {selectedReview.question && <p>Pytanie: {selectedReview.question}</p>}
              </div>
            )
          }
        />
      )}
      <div className="prototype-panel space-y-2">
        <h3>Przebieg zgłoszenia w prototypie</h3>
        <p>
          Formularz:{" "}
          {evidence.form === "standard"
            ? "standardowy"
            : evidence.form === "question"
              ? "z pytaniem T2"
              : "wariant nieoznaczony"}
          . Zgłoszenie wysłane.
        </p>
        <p>
          Zaproszenie do 72 godzin:{" "}
          {hours === null ? "brak zaproszenia" : hours <= 72 ? "tak" : "nie"}.
        </p>
        <p>Pierwsza rozmowa: {interview ? "odbyta" : "brak zarejestrowanej rozmowy"}.</p>
        <p>
          Wyniki ukończenia formularza w obu wariantach wymagają obserwacji także osób, które nie
          wysłały zgłoszenia.
        </p>
      </div>
    </section>
  );
}
