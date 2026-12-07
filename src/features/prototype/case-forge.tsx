import { useState } from "react";
import { usePostHog } from "@posthog/react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { BackLink } from "@/components/back-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { profiles } from "./case-forge-data";
import { ReviewCard, type CardView, type Review } from "./case-forge-review";
import { CaseForgeFunnel } from "./case-forge-funnel";
import { CaseForgeStudy } from "./case-forge-study";
import { PageTitle } from "./shell";

const role = "Specjalista ds. oceny AI";
const marta = profiles[0];
const variants = [
  { id: "base", label: "Karta bazowa" },
  { id: "structure", label: "T1 · Podział odpowiedzialności" },
  { id: "example", label: "T2 · Przykład sprawdzenia AI" },
] as const satisfies readonly { id: CardView; label: string }[];

export function CaseForge() {
  const posthog = usePostHog();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const study = params.get("widok") === "sesja";
  const funnel = params.get("widok") === "symulacja-t2";
  const [variant, setVariant] = useState<CardView>("base");
  const [opened, setOpened] = useState(false);
  const [results, setResults] = useState<Partial<Record<CardView, Review>>>({});
  const result = results[variant];

  return (
    <section className="prototype-section max-w-4xl">
      <BackLink to="/app/kandydaci">Kandydaci</BackLink>
      <PageTitle>
        {funnel
          ? "T2 · Od formularza do rozmowy"
          : study
            ? "Sesja T2 · 6 kandydatów"
            : "Ocena wkładu kandydata"}
      </PageTitle>
      {!study && !funnel && (
        <p className="mb-5 text-muted-foreground">
          Scenariusz testowy · {marta.name} · {role}
        </p>
      )}
      {funnel ? (
        <CaseForgeFunnel />
      ) : study ? (
        <>
          <Link
            className={buttonVariants({ variant: "outline", className: "mb-5" })}
            to="?widok=symulacja-t2"
          >
            Symulacja T2 · od formularza do rozmowy
          </Link>
          <CaseForgeStudy onExit={() => navigate("/app/kandydaci")} />
        </>
      ) : (
        <>
          <Button className="mb-5" variant="outline" onClick={() => setParams({ widok: "sesja" })}>
            Sesja testowa T2
          </Button>
          <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Wariant karty">
            {variants.map(({ id, label }) => (
              <Button
                key={id}
                variant={id === variant ? "default" : "outline"}
                aria-pressed={id === variant}
                onClick={() => setVariant(id)}
              >
                {label}
              </Button>
            ))}
          </div>
          {opened ? (
            <>
              <Button className="mb-4" variant="ghost" onClick={() => setOpened(false)}>
                Wróć do listy testowej
              </Button>
              <ReviewCard
                key={variant}
                profile={marta}
                view={variant}
                example={marta.example}
                onSave={(review) => {
                  posthog?.capture("case_review_saved", {
                    decision: review.action,
                    card_variant: variant,
                    changed_decision: review.firstAction !== review.action,
                  });
                  setResults((previous) => ({ ...previous, [variant]: review }));
                }}
                status={
                  result && (
                    <p>
                      <strong>Zapisano decyzję · {result.action}</strong>
                      <br />
                      {result.reason}
                      {result.question && (
                        <>
                          <br />
                          Pytanie: {result.question}
                        </>
                      )}
                    </p>
                  )
                }
              />
            </>
          ) : (
            <article className="prototype-panel space-y-3">
              <h2>Zgłoszenia testowe</h2>
              <Button variant="outline" onClick={() => setOpened(true)}>
                Otwórz aplikację Marty Wilk
              </Button>
            </article>
          )}
        </>
      )}
    </section>
  );
}
