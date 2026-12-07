# Event Scout

Record a pageview and an Autocapture click on the demo's public jobs listing.
Autocapture is limited to the “Wszystkie oferty” button. Candidate and employer
screens, CVs, search values, identity, replay and logs are outside the scope.

Set `VITE_PUBLIC_POSTHOG_PROJECT_TOKEN` and `VITE_PUBLIC_POSTHOG_HOST` in the
demo host's build environment. Use the project token and ingest host shown in
PostHog. Open the production listing, click “Wszystkie oferty” and confirm
both events in Activity with the listing URL and the test time.
