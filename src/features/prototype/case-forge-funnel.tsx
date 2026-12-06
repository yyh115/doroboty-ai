import { useState } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { t2Question } from "./case-forge-data";

const groups = [
  {
    label: "A · Bez pytania T2",
    form: "standardowy",
    cases: [
      { submission: "Wysłana", invitation: 28, conversation: true },
      { submission: "Wysłana", invitation: 96, conversation: false },
      { submission: "Wysłana", invitation: null, conversation: false },
    ],
  },
  {
    label: "B · Z opcjonalnym pytaniem T2",
    form: "z-pytaniem",
    cases: [
      { submission: "Wysłana z odpowiedzią", invitation: 20, conversation: true },
      { submission: "Wysłana bez odpowiedzi", invitation: 44, conversation: false },
      { submission: "Porzucona", invitation: null, conversation: false },
    ],
  },
] as const;

export function CaseForgeFunnel() {
  const [step, setStep] = useState(0);
  return (
    <div className="space-y-5">
      <section className="prototype-panel space-y-3" aria-labelledby="funnel-intro">
        <h2 id="funnel-intro">Jedna oferta, dwa formularze</h2>
        <p>
          Symulacja na fikcyjnych danych. Po trzy osoby zobaczyły każdy wariant tej samej oferty.
          Zdarzenia przygotowano do demonstracji sposobu liczenia.
        </p>
        <p className="text-sm">
          W formularzu A nie ma pytania o AI. W B można odpowiedzieć albo wysłać CV z pominięciem
          pytania.
        </p>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        {groups.map((group) => {
          const sent = group.cases.filter((item) => item.submission !== "Porzucona").length;
          const early = group.cases.filter(
            (item) => item.invitation !== null && item.invitation <= 72,
          ).length;
          const conversations = group.cases.filter((item) => item.conversation).length;
          return (
            <section
              key={group.form}
              className="prototype-panel space-y-3"
              aria-label={group.label}
            >
              <h3>{group.label}</h3>
              {group.form === "z-pytaniem" && <p className="text-sm">{t2Question}</p>}
              <p>
                Formularz zobaczyły <strong>{group.cases.length} osoby</strong>.
              </p>
              {step >= 1 && (
                <p>
                  Wysłane aplikacje:{" "}
                  <strong>
                    {sent}/{group.cases.length}
                  </strong>
                </p>
              )}
              {step >= 2 && (
                <p>
                  Zaproszenia w ciągu 72 godzin:{" "}
                  <strong>
                    {early}/{sent}
                  </strong>{" "}
                  wysłanych aplikacji.
                </p>
              )}
              {step >= 3 && (
                <p>
                  Pierwsze rozmowy:{" "}
                  <strong>
                    {conversations}/{sent}
                  </strong>{" "}
                  wysłanych aplikacji i{" "}
                  <strong>
                    {conversations}/{group.cases.length}
                  </strong>{" "}
                  osób, które zobaczyły formularz.
                </p>
              )}
              {step >= 1 && (
                <ul className="space-y-2 border-t pt-3">
                  {group.cases.map((item, index) => (
                    <li key={index}>
                      <strong>
                        {group.label[0]}
                        {index + 1}
                      </strong>{" "}
                      · {item.submission}
                      {step >= 2 &&
                        item.submission !== "Porzucona" &&
                        (item.invitation === null
                          ? " · Brak zaproszenia"
                          : ` · Zaproszenie po ${item.invitation} h`)}
                      {step >= 3 &&
                        item.submission !== "Porzucona" &&
                        (item.conversation ? " · Rozmowa odbyta" : " · Brak rozmowy")}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      {step === 3 && (
        <p className="prototype-panel">
          W symulacji B ma więcej szybkich zaproszeń, ale jedną porzuconą aplikację. W obu
          wariantach do rozmowy dotarła 1 z 3 osób, które zobaczyły formularz. To przykład
          interpretacji miar przed pilotażem.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {step < 3 ? (
          <Button onClick={() => setStep(step + 1)}>
            {
              ["Pokaż wysłane i porzucone aplikacje", "Pokaż zaproszenia", "Pokaż odbyte rozmowy"][
                step
              ]
            }
          </Button>
        ) : (
          <Button onClick={() => setStep(0)}>Pokaż od początku</Button>
        )}
        <Link className={buttonVariants({ variant: "outline" })} to="?widok=sesja">
          Wróć do sesji rekruterki
        </Link>
      </div>
    </div>
  );
}
