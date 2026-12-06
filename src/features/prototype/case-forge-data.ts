export const requirement = "Samodzielnie ustala kryteria oceny odpowiedzi asystenta AI.";

export const recruiterTask =
  "Oceń zgłoszenie pod kątem wymagania z ogłoszenia. Zdecyduj, czy zaprosisz kandydata, dopytasz o brakującą informację czy odłożysz aplikację. Wskaż, co kandydat zrobił osobiście i na czym opierasz decyzję.";

export const t2Questions = [
  "Jakie zadanie wykonywałeś z pomocą AI i co zaproponował model?",
  "Co zrobiłeś samodzielnie?",
  "Jak sprawdziłeś wynik?",
] as const;

export const t2Question = t2Questions.join(" ");

export const fieldLabels = [
  "Wkład kandydata",
  "Praca zespołu",
  "Przykład związany z wymaganiem roli",
] as const;

type CvPosition = {
  title: string;
  period: string;
  details: readonly string[];
};

export type Profile = {
  name: string;
  cv: string;
  experience?: readonly CvPosition[];
  qualifications?: readonly string[];
  /** Karta bazowa: zwykły opis projektu w akapicie. */
  paragraph: string;
  /** T1: ten sam zakres informacji w trzech polach, w kolejności `fieldLabels`. */
  fields: readonly [string, string, string];
  /** T2: odpowiedź na opcjonalne pytanie. Pusty tekst oznacza brak odpowiedzi. */
  example: string;
  aiAnswers?: readonly [string, string, string];
  cvFile?: string;
};

const sampleProfiles: readonly Omit<Profile, "paragraph">[] = [
  {
    name: "Marta Wilk",
    cvFile: "marta-wilk-cv-v1.pdf",
    cv: "Analityczka jakości · dwa lata pracy przy asystencie wsparcia klienta.",
    experience: [
      {
        title: "Analityczka jakości · Most Commerce",
        period: "2024–2026",
        details: [
          "Testowałam odpowiedzi asystenta wsparcia na podstawie regulaminów i instrukcji zespołu.",
          "Prowadziłam rejestr rozbieżności i sprawdzałam poprawki przed kolejnymi wydaniami.",
        ],
      },
      {
        title: "Specjalistka obsługi klienta · Zwrotna",
        period: "2021–2024",
        details: [
          "Obsługiwałam zwroty i reklamacje oraz aktualizowałam instrukcje dla konsultantów.",
          "Raportowałam najczęstsze przyczyny ponownego kontaktu klientów.",
        ],
      },
    ],
    qualifications: [
      "Licencjat z zarządzania, 2021.",
      "Arkusze, Jira, SQL na poziomie podstawowym.",
    ],
    fields: [
      "Ustaliłam kryteria poprawności faktów i wskazywania źródeł na potrzeby odbioru. Odpowiedź zaliczałam, jeśli zgadzała się z regulaminem i wskazywała właściwy zapis. Gdy wniosek zależał od rodzaju zamówienia, wymagałam zaznaczenia tego warunku. Zbierałam rozbieżności i ustalałam z właścicielką procesu, które blokują wydanie.",
      "Zespół przygotował zbiór testowy i uruchomił automatyczne porównanie. Konsultanci dostarczyli zanonimizowane przykłady, a właścicielka procesu sprawdziła interpretację instrukcji. Inżynier wdrożył poprawkę w doborze źródeł.",
      "Przed wdrożeniem asystenta wsparcia sprawdzaliśmy pytania o zwroty i reklamacje. Zastosowałam kryteria do 20 odpowiedzi asystenta i przekazałam rozbieżności do poprawy. W jednym przypadku asystent mieszał reguły dla dwóch kategorii produktów; oznaczyłam przypadek jako blokujący wydanie.",
    ],
    example:
      "Testowałam odpowiedzi asystenta wsparcia na pytania o zwroty. Asystent podał klientowi 30 dni na zwrot. Odrzuciłam odpowiedź, bo regulamin tej usługi przewidywał 14 dni. Oznaczyłam rozbieżność do poprawy. Po korekcie sprawdziłam termin i źródło w pięciu podobnych odpowiedziach. Wszystkie podawały 14 dni i wskazywały odpowiedni zapis regulaminu.",
    aiAnswers: [
      "Testowałam odpowiedzi asystenta wsparcia na pytania o zwroty. Asystent podał klientowi 30 dni na zwrot.",
      "Odrzuciłam odpowiedź, bo regulamin tej usługi przewidywał 14 dni. Oznaczyłam rozbieżność do poprawy.",
      "Po korekcie sprawdziłam termin i źródło w pięciu podobnych odpowiedziach. Wszystkie podawały 14 dni i wskazywały odpowiedni zapis regulaminu.",
    ],
  },
  {
    name: "Kamil Lis",
    cvFile: "kamil-lis-cv-v1.pdf",
    cv: "Tester oprogramowania · rok przy asystencie HR.",
    experience: [
      {
        title: "Tester oprogramowania · Kadria",
        period: "2024–2026",
        details: [
          "Wykonywałem testy regresji portalu HR i zgłaszałem defekty z instrukcją odtworzenia.",
          "Oceniałem odpowiedzi asystenta według checklisty liderki jakości.",
        ],
      },
      {
        title: "Specjalista wsparcia IT · Biurowo",
        period: "2021–2024",
        details: [
          "Obsługiwałem zgłoszenia dotyczące uprawnień, konfiguracji i błędów aplikacji.",
          "Tworzyłem artykuły pomocy dla użytkowników.",
        ],
      },
    ],
    qualifications: ["Inżynier informatyki, 2021.", "Jira, Postman, podstawy Playwright."],
    fields: [
      "Oznaczałem odpowiedzi zgodnie z przygotowaną instrukcją. Gdy nie mogłem dopasować odpowiedzi do przypadku z checklisty, zapisywałem treść pytania i proponowany wynik, po czym prosiłem liderkę o rozstrzygnięcie. Po poprawkach odtwarzałem zgłoszenia i aktualizowałem ich status.",
      "Liderka jakości ustaliła kryteria, a zespół przygotował dane. Specjalistka HR potwierdzała interpretację przepisów wewnętrznych. Inżynier aktualizował dokumenty, z których korzystał asystent.",
      "Oceniłem 40 odpowiedzi według kryteriów liderki. W pytaniach o urlopy widziałem przypadki, w których asystent mieszał datę złożenia wniosku z datą rozpoczęcia urlopu. Do zgłoszenia błędu dołączyłem treść odpowiedzi i odpowiedni fragment dokumentacji.",
    ],
    example:
      "Testowałem asystenta HR na pytaniach o urlopy. Model podał złą datę rozpoczęcia urlopu. Oznaczyłem odpowiedź zgodnie z checklistą liderki i dołączyłem zapis rozmowy do zgłoszenia błędu. Porównałem datę z dokumentacją. Kryterium poprawności stosowałem zgodnie z instrukcją liderki.",
    aiAnswers: [
      "Testowałem asystenta HR na pytaniach o urlopy. Model podał złą datę rozpoczęcia urlopu.",
      "Oznaczyłem odpowiedź zgodnie z checklistą liderki i dołączyłem zapis rozmowy do zgłoszenia błędu.",
      "Porównałem datę z dokumentacją. Kryterium poprawności stosowałem zgodnie z instrukcją liderki.",
    ],
  },
  {
    name: "Ewa Kruk",
    cvFile: "ewa-kruk-cv-v1.pdf",
    cv: "Analityczka biznesowa · wdrożenie asystenta zakupów.",
    experience: [
      {
        title: "Analityczka biznesowa · Zakupnia",
        period: "2023–2026",
        details: [
          "Prowadziłam warsztaty z zespołem zakupów i opisywałam wyjątki od procedur.",
          "Koordynowałam przeglądy odpowiedzi asystenta i prowadziłam listę wniosków z pilotażu.",
        ],
      },
      {
        title: "Młodsza analityczka procesów · Linia Zakupów",
        period: "2020–2023",
        details: [
          "Mapowałam procesy akceptacji zamówień i aktualizowałam dokumentację.",
          "Przygotowywałam zestawienia zgłoszeń dla właścicieli procesów.",
        ],
      },
    ],
    qualifications: ["Magister zarządzania procesami, 2020.", "BPMN, Excel, Confluence."],
    fields: [
      "Koordynowałam cotygodniowe przeglądy odpowiedzi. Zbierałam uwagi od kupujących i pilnowałam, żeby każdy błąd miał właściciela oraz termin powrotu do tematu. Przed spotkaniem przygotowywałam przykłady odpowiedzi wymagających decyzji.",
      "Zespół uzgodnił zasady oceny i zbierał przypadki błędów. Kupujący wskazywali wyjątki w procedurach, a osoba odpowiedzialna za dokumentację sprawdzała, czy źródło jest aktualne. Inżynier aktualizował źródła po spotkaniach.",
      "Przygotowałam raport z przeglądów odpowiedzi asystenta zakupów. W raporcie pogrupowałam przypadki według rodzaju problemu, m.in. użycia starego progu akceptacji, pominięcia wyjątku i niewskazania właściwej procedury.",
    ],
    example:
      "Sprawdzałam asystenta dla zespołu zakupów. Model zasugerował przekazanie zamówienia do kierownika według starego progu akceptacji. Znalazłam źródło rozbieżności, opisałam przypadek w raporcie i poprosiłam właścicielkę procedury o potwierdzenie aktualnego progu. Po aktualizacji źródła powtórzyłam pytanie dla dwóch kwot po obu stronach progu i porównałam wskazania z obowiązującą procedurą.",
    aiAnswers: [
      "Sprawdzałam asystenta dla zespołu zakupów. Model zasugerował przekazanie zamówienia do kierownika według starego progu akceptacji.",
      "Znalazłam źródło rozbieżności, opisałam przypadek w raporcie i poprosiłam właścicielkę procedury o potwierdzenie aktualnego progu.",
      "Po aktualizacji źródła powtórzyłam pytanie dla dwóch kwot po obu stronach progu i porównałam wskazania z obowiązującą procedurą.",
    ],
  },
  {
    name: "Paweł Sikora",
    cvFile: "pawel-sikora-cv-v1.pdf",
    cv: "Analityk produktu · trzy lata przy narzędziach obsługi klienta.",
    experience: [
      {
        title: "Analityk produktu · Dialogo",
        period: "2023–2026",
        details: [
          "Projektowałem miary dla narzędzi obsługi klienta i prowadziłem analizy przed wdrożeniem.",
          "Przygotowywałem zestawy przypadków oraz kryteria odbioru zmian dla zespołu produktowego.",
        ],
      },
      {
        title: "Analityk operacyjny · Serwis Północ",
        period: "2020–2023",
        details: [
          "Analizowałem powody ponownego kontaktu i porównywałem wyniki zespołów wsparcia.",
          "Przygotowywałem raporty w SQL i omawiałem wyniki z liderami operacyjnymi.",
        ],
      },
    ],
    qualifications: [
      "Licencjat z metod ilościowych, 2020.",
      "SQL, Python, arkusze i analiza lejków.",
    ],
    fields: [
      "Opracowałem kryterium kompletności instrukcji i próg zaliczenia. Odpowiedź musiała podać działanie, warunek jego wykonania i następny krok. Pominięcie warunku miało skutkować odrzuceniem odpowiedzi nawet wtedy, gdy pozostałe punkty się zgadzały.",
      "Zespół dostarczył próbkę rozmów i zbudował panel wyników. Liderka konsultantów sprawdziła, które kroki są obowiązkowe, a inżynier przygotował wersję asystenta do porównania.",
      "Samodzielnie dopracowałem kryterium na podstawie 12 przypadków. Na początku podobnie ocenialiśmy instrukcje krótkie i niepełne. Dopisałem przykłady braku kroku oraz poprawnej krótkiej odpowiedzi, żeby osoby oceniające stosowały tę samą granicę.",
    ],
    example:
      "Sprawdzałem, czy instrukcje asystenta obsługi klienta zawierają wymagane kroki. Model pominął warunek potwierdzenia tożsamości. Dodałem ten warunek do kryterium kompletności i przygotowałem przykłady odpowiedzi na granicy zaliczenia. Sprawdziłem nowe kryterium na przypadkach z potwierdzeniem tożsamości i bez niego.",
    aiAnswers: [
      "Sprawdzałem, czy instrukcje asystenta obsługi klienta zawierają wymagane kroki. Model pominął warunek potwierdzenia tożsamości.",
      "Dodałem ten warunek do kryterium kompletności i przygotowałem przykłady odpowiedzi na granicy zaliczenia.",
      "Sprawdziłem nowe kryterium na przypadkach z potwierdzeniem tożsamości i bez niego.",
    ],
  },
  {
    name: "Lena Wrona",
    cvFile: "lena-wrona-cv-v1.pdf",
    cv: "Specjalistka operacyjna · utrzymanie asystenta wewnętrznego.",
    experience: [
      {
        title: "Specjalistka operacyjna · Obieg Dokumentów",
        period: "2024–2026",
        details: [
          "Zbierałam błędy zgłaszane przez użytkowników wewnętrznego asystenta i odtwarzałam je w środowisku testowym.",
          "Aktualizowałam instrukcje oraz przygotowywałam materiały dla nowych pracowników.",
        ],
      },
      {
        title: "Koordynatorka administracyjna · Porządek Biura",
        period: "2021–2024",
        details: [
          "Dbałam o aktualność formularzy wykorzystywanych przez administrację.",
          "Porządkowałam zgłoszenia według sprawy i terminu realizacji.",
        ],
      },
    ],
    qualifications: [
      "Licencjat z administracji, 2021.",
      "Jira, SharePoint, dokumentacja procesów.",
    ],
    fields: [
      "Zebrałam zgłoszenia i odtworzyłam błędy na środowisku testowym. Przy każdym zapisywałam pytanie użytkownika, odpowiedź asystenta, wersję formularza oraz link do instrukcji. Jeśli nie mogłam powtórzyć wyniku, prosiłam o dodatkowy przykład.",
      "Inżynierowie napisali kryteria oceny i zaakceptowali poprawkę. Osoba odpowiedzialna za proces decydowała, który formularz obowiązuje. Inżynier dodał do odpowiedzi źródło i sprawdził poprawkę według kryteriów zespołu.",
      "Przygotowałam listę problemów do przetestowania. Znalazłam m.in. powtarzające się odsyłanie do formularza z poprzedniego roku. Zestawiłam przypadki według typu sprawy, żeby zespół mógł odtworzyć je po aktualizacji dokumentacji.",
    ],
    example:
      "Odtwarzałam błędy wewnętrznego asystenta. Asystent wskazał formularz z poprzedniego roku. Odtworzyłam błąd na środowisku testowym i przekazałam zrzut zespołowi. Porównałam wskazany formularz z aktualną instrukcją. Kryterium odbioru poprawki ustalili inżynierowie.",
    aiAnswers: [
      "Odtwarzałam błędy wewnętrznego asystenta. Asystent wskazał formularz z poprzedniego roku.",
      "Odtworzyłam błąd na środowisku testowym i przekazałam zrzut zespołowi.",
      "Porównałam wskazany formularz z aktualną instrukcją. Kryterium odbioru poprawki ustalili inżynierowie.",
    ],
  },
  {
    name: "Adam Bąk",
    cvFile: "adam-bak-cv-v1.pdf",
    cv: "Konsultant procesowy · pilotaż asystenta dokumentacji.",
    experience: [
      {
        title: "Konsultant procesowy · Pracownia Obiegu",
        period: "2022–2026",
        details: [
          "Prowadziłem warsztaty dotyczące instrukcji pracy i sprawdzałem, gdzie zespoły szukają dokumentów.",
          "Koordynowałem pilotaż asystenta dokumentacji i prezentowałem wyniki właścicielom procesów.",
        ],
      },
      {
        title: "Specjalista ds. wdrożeń · Sygnał B2B",
        period: "2019–2022",
        details: [
          "Wdrażałem obieg dokumentów i szkoliłem użytkowników po uruchomieniu.",
          "Zbierałem wymagania oraz tworzyłem instrukcje obsługi.",
        ],
      },
    ],
    qualifications: [
      "Magister zarządzania, 2019.",
      "Facylitacja warsztatów, BPMN, narzędzia do dokumentacji.",
    ],
    fields: [
      "Prowadziłem warsztat o użyteczności odpowiedzi. Przyniosłem przykłady pytań z zespołu wdrożeń, moderowałem rozmowę i spisałem ustalenia. Później zbierałem uwagi użytkowników w trakcie pilotażu.",
      "Wspólnie spisaliśmy kryteria i przetestowaliśmy asystenta. Uczestniczyły w tym osoby z wdrożeń, dokumentacji i zespołu technicznego. Dokumentacja wskazywała aktualne źródła, a zespół techniczny przygotował środowisko testowe.",
      "Zaprezentowałem wyniki testów. Pokazałem przypadki, w których asystent trafnie kierował do instrukcji, oraz te, w których link odnosił się do niewłaściwego etapu procesu. Po spotkaniu zebraliśmy zmiany do następnej iteracji.",
    ],
    example:
      "W pilotażu asystent miał kierować pracowników do instrukcji właściwej dla etapu wdrożenia. Model podał link do instrukcji uruchomienia, chociaż pytanie dotyczyło przygotowania. Zebrałem przykłady błędnych linków, pogrupowałem je według etapu i przedstawiłem zespołowi. Zmiany w konfiguracji wprowadził zespół techniczny. Sprawdziłem z osobą odpowiedzialną za dokumentację, która instrukcja była właściwa. Nie powtarzałem testu po poprawce.",
    aiAnswers: [
      "W pilotażu asystent miał kierować pracowników do instrukcji właściwej dla etapu wdrożenia. Model podał link do instrukcji uruchomienia, chociaż pytanie dotyczyło przygotowania.",
      "Zebrałem przykłady błędnych linków, pogrupowałem je według etapu i przedstawiłem zespołowi. Zmiany w konfiguracji wprowadził zespół techniczny.",
      "Sprawdziłem z osobą odpowiedzialną za dokumentację, która instrukcja była właściwa. Nie powtarzałem testu po poprawce.",
    ],
  },
];

export const profiles: readonly Profile[] = sampleProfiles.map((profile) => ({
  ...profile,
  paragraph: [profile.fields[2], profile.fields[1], profile.fields[0]].join(" "),
}));
