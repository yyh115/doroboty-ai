import { expect, test, type Page } from "@playwright/test";

const reasonLabel = "Co kandydat zrobił osobiście i na czym opierasz decyzję?";

async function decide(page: Page, action: string, reason: string, question?: string) {
  await page.getByRole("button", { name: action, exact: true }).click();
  await page.getByLabel(reasonLabel).fill(reason);
  if (question) await page.getByLabel("Pytanie do kandydata").fill(question);
  const helpful = page.getByRole("radio", { name: "Tak, opis pomógł" });
  if (await helpful.isVisible()) {
    await helpful.check();
    await page.getByLabel("Który fragment opisu pracy z AI pomógł?").fill(reason);
  }
  await page.getByRole("button", { name: `Zapisz decyzję · ${action}` }).click();
}

test("employer compares evaluation variants without a candidate form", async ({ page }) => {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: "Wejdź jako Karolina Wiśniewska" }).click();
  await page.getByRole("link", { name: "Kandydaci", exact: true }).click();
  await expect(page.getByText("Scenariusz testowy · Marta Wilk")).toHaveCount(0);
  await page.goto("/#/app/kandydaci/case-forge");
  const open = page.getByRole("button", { name: "Otwórz aplikację Marty Wilk" });
  await open.click();
  const ownWork = "Ustaliłam kryteria poprawności faktów i wskazywania źródeł";
  await expect(page.getByText(ownWork, { exact: false })).toBeVisible();
  await expect(page.getByText("Wkład kandydata", { exact: true })).toHaveCount(0);
  await decide(page, "Zaproś", "Kandydatka ustaliła dwa kryteria samodzielnie.");
  await expect(page.getByText("Zapisano decyzję · Zaproś")).toBeVisible();

  await page.getByRole("button", { name: /Podział odpowiedzialności/ }).click();
  await expect(page.getByText("Wkład kandydata", { exact: true })).toBeVisible();
  await expect(page.getByText(ownWork, { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Dopytaj", exact: true }).click();
  await page.getByLabel(reasonLabel).fill("Nie wiem, jak rozstrzygano sprzeczne źródła.");
  await expect(page.getByRole("button", { name: "Zapisz decyzję · Dopytaj" })).toBeDisabled();
  await page.getByLabel("Pytanie do kandydata").fill("Jak rozstrzygałaś sprzeczne źródła?");
  await page.getByRole("button", { name: "Zapisz decyzję · Dopytaj" }).click();
  await expect(page.getByText("Zapisano decyzję · Dopytaj")).toBeVisible();
  await page.getByRole("button", { name: "Karta bazowa" }).click();
  await expect(page.getByText("Zapisano decyzję · Zaproś")).toBeVisible();

  await page.getByRole("button", { name: /^T2 ·/ }).click();
  await expect(
    page.getByText("Odrzuciłam odpowiedź, bo regulamin", { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /formularz kandydata/i })).toHaveCount(0);
  await decide(page, "Odłóż", "Brakuje informacji o kryteriach wyboru próbki.");
  await expect(page.getByText("Zapisano decyzję · Odłóż")).toBeVisible();
  await page.getByRole("button", { name: /Podział odpowiedzialności/ }).click();
  await page.screenshot({ path: "test-results/case-forge-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByText(ownWork, { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByText(ownWork, { exact: false }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/case-forge-mobile.png" });
});

test("moderated study assigns distinct profiles and exports comparable observations", async ({
  page,
}) => {
  await page.goto("/#/auth/sign-in?audience=employer&next=/app/kandydaci/case-forge");
  await page.getByRole("button", { name: "Wejdź jako Karolina Wiśniewska" }).click();
  await page.getByRole("link", { name: "Kandydaci", exact: true }).click();
  async function run(session: number) {
    await page.getByRole("link", { name: "Sesja testowa · 6 kandydatów" }).click();
    await page.getByLabel("Numer sesji").fill(String(session));
    await page.getByRole("button", { name: "Rozpocznij próbę" }).click();
    for (let index = 0; index < 6; index++) {
      await page.getByRole("button", { name: /^Otwórz aplikację/ }).click();
      await expect(page.getByText(/nie wskazuje autora|Nie opisano/)).toHaveCount(0);
      await page.getByRole("tab", { name: "CV", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Doświadczenie zawodowe" })).toBeVisible();
      await expect(
        page
          .getByRole("region", { name: "Doświadczenie zawodowe" })
          .getByRole("heading", { level: 4 }),
      ).toHaveCount(2);
      await expect(
        page.getByRole("heading", { name: "Wykształcenie i umiejętności" }),
      ).toBeVisible();
      await page.getByRole("tab", { name: "Opis projektu", exact: true }).click();
      if (index === 0) {
        await page.getByRole("button", { name: "Zaproś", exact: true }).click();
        await decide(
          page,
          "Dopytaj",
          "Opis wskazuje samodzielny wkład.",
          "Kto zatwierdził kryteria?",
        );
      } else if (index === 2) {
        await decide(page, "Zaproś", "Kandydat samodzielnie ustalił kryteria.");
      } else {
        await page.getByRole("button", { name: "Bez decyzji", exact: true }).click();
        if (index === 1) {
          await page.getByLabel(/Co powstrzymało Cię/).fill("Nie wiem, kto ustalał kryteria.");
        }
        await page.getByRole("button", { name: "Zapisz bez decyzji" }).click();
      }
    }
    await expect(page.getByRole("table", { name: "Wyniki według wariantu" })).toBeVisible();
    await expect(page.getByRole("rowheader", { name: "T2 · B" })).toBeVisible();
    await expect(
      page.getByText("Przydatność opisu pracy z AI w decyzji o zaproszeniu"),
    ).toBeVisible();
    await expect(page.getByText("Kto zatwierdził kryteria?", { exact: false })).toBeVisible();
    await expect(page.getByText("Nie wiem, kto ustalał kryteria.", { exact: false })).toBeVisible();
    await page.getByLabel(/^Uwagi prowadzącej/).fill("Przerwa 30 s przy drugiej aplikacji.");
    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: "Pobierz wyniki" }).click();
    const download = await downloading;
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    const exported: {
      session: number;
      formCompletionSimulated: boolean;
      summary: Array<{
        invited: number;
        followUps: number;
        completion: { submitted: number; sawForm: number } | null;
      }>;
      moderatorNotes: string;
      results: Array<{
        candidate: string;
        test: string;
        variant: string;
        decisionSeconds: number | null;
        totalSeconds: number;
        questionSeconds: number | null;
        invitationSeconds: number | null;
        firstAction: string | null;
        question: string;
        action: string;
      }>;
    } = JSON.parse(Buffer.concat(chunks).toString());
    expect(exported.session).toBe(session);
    expect(exported.moderatorNotes).toBe("Przerwa 30 s przy drugiej aplikacji.");
    expect(new Set(exported.results.map((result) => result.candidate)).size).toBe(6);
    expect(new Set(exported.results.map((result) => result.test + result.variant))).toEqual(
      new Set(["T2A", "T2B"]),
    );
    const [first, second] = exported.results;
    expect(first).toMatchObject({
      action: "Dopytaj",
      firstAction: "Zaproś",
      question: "Kto zatwierdził kryteria?",
    });
    expect(first.decisionSeconds).not.toBeNull();
    expect(first.questionSeconds).not.toBeNull();
    expect(exported.results[2].invitationSeconds).not.toBeNull();
    expect(exported.formCompletionSimulated).toBe(true);
    expect(exported.summary.reduce((sum, group) => sum + group.invited, 0)).toBe(1);
    expect(exported.summary.reduce((sum, group) => sum + group.followUps, 0)).toBe(1);
    expect(
      exported.summary.flatMap((group) =>
        group.completion ? [group.completion.sawForm - group.completion.submitted] : [],
      ),
    ).toEqual([1, 1]);
    expect(first.totalSeconds).toBeGreaterThanOrEqual(first.decisionSeconds ?? 0);
    expect(second).toMatchObject({
      action: "Bez decyzji",
      decisionSeconds: null,
      reason: "Nie wiem, kto ustalał kryteria.",
    });
    await page.getByRole("button", { name: "Wróć do kandydatów" }).click();
    return exported.results;
  }
  const first = await run(1);
  const second = await run(2);
  expect(second.map((result) => result.candidate)).toEqual(first.map((result) => result.candidate));
  expect(second.every((result, index) => result.variant !== first[index].variant)).toBe(true);
});

test("T2 recording demo compares completion, invitations and conversations with separate denominators", async ({
  page,
}) => {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: "Wejdź jako Karolina Wiśniewska" }).click();
  await page.getByRole("link", { name: "Kandydaci", exact: true }).click();
  await page.getByRole("link", { name: "Sesja testowa · 6 kandydatów" }).click();
  await page.getByRole("link", { name: /Symulacja T2/ }).click();
  const a = page.getByRole("region", { name: "A · Bez pytania T2" });
  const b = page.getByRole("region", { name: "B · Z opcjonalnym pytaniem T2" });
  await expect(b.getByText(/co zaproponował model/i)).toBeVisible();
  await page.getByRole("button", { name: "Pokaż wysłane i porzucone aplikacje" }).click();
  await expect(a.getByText("Wysłane aplikacje: 3/3")).toBeVisible();
  await expect(b.getByText("Wysłane aplikacje: 2/3")).toBeVisible();
  await expect(b.getByText(/Wysłana bez odpowiedzi/)).toBeVisible();
  await expect(b.getByText(/Porzucona/)).toBeVisible();
  await page.getByRole("button", { name: "Pokaż zaproszenia" }).click();
  await expect(a.getByText(/Zaproszenia w ciągu 72 godzin: 1\/3/)).toBeVisible();
  await expect(b.getByText(/Zaproszenia w ciągu 72 godzin: 2\/2/)).toBeVisible();
  await page.getByRole("button", { name: "Pokaż odbyte rozmowy" }).click();
  await expect(b.getByText(/Pierwsze rozmowy: 1\/2 wysłanych aplikacji i 1\/3 osób/)).toBeVisible();
  await expect(page.getByText(/W obu wariantach do rozmowy dotarła 1 z 3 osób/)).toBeVisible();
});

test("candidate study reports skipped questions, explicit stops and unfinished views", async ({
  page,
}) => {
  await page.goto("/#/case-forge/proba-formularza");
  async function start(number: number) {
    await page.getByLabel("Numer sesji").fill(String(number));
    await page.getByRole("button", { name: "Otwórz formularz" }).click();
  }
  await start(1);
  await expect(page.getByLabel(/co zaproponował model/i)).toHaveCount(0);
  await page.getByRole("button", { name: "Wyślij zgłoszenie testowe" }).click();
  await page.getByRole("button", { name: "Wróć do startu" }).click();
  await start(2);
  await expect(page.getByLabel(/co zaproponował model/i)).toBeVisible();
  await page.getByRole("button", { name: "Wyślij zgłoszenie testowe" }).click();
  await page.getByRole("button", { name: "Wróć do startu" }).click();
  await start(3);
  await page.getByRole("button", { name: "Przerwij aplikowanie" }).click();
  await page.getByLabel(/Co skłoniło Cię/).fill("Nie mam czasu.");
  await page.getByRole("button", { name: "Zakończ bez wysłania" }).click();
  await page.getByRole("button", { name: "Wróć do startu" }).click();
  await start(4);
  await page.reload();
  await start(4);
  await expect(page.getByRole("alert")).toContainText("Ten numer był już użyty");
  await page.getByRole("button", { name: "Wyniki dla prowadzącej" }).click();
  await expect(page.getByRole("row", { name: "A 2 1/2 — 1 0" })).toBeVisible();
  await expect(page.getByRole("row", { name: "B 2 1/2 1 0 1" })).toBeVisible();
  await expect(page.getByText("Sesja 3 · A · Nie mam czasu.")).toBeVisible();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Pobierz wyniki" }).click();
  expect((await downloading).suggestedFilename()).toBe("case-forge-proba-kandydacka.json");
});
