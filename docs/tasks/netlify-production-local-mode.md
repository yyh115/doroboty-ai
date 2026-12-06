# Netlify production in local mode

## Intent

Course reviewers open the production link without a Netlify account or demo credentials. They must be able to choose a person and walk through the application and recruitment flow. With shared mode enabled in production, every page polled `/__shared-demo`. Once production credentials existed, the browser showed its Basic authentication prompt before any user action. Reviewers do not have these credentials.

## Change

- Production builds no longer set `DOROBOTY_NETLIFY_BUILD`. The production bundle uses the local browser scenario with the in-app person selection, localStorage persistence, export and import.
- Deploy Preview builds keep `DOROBOTY_NETLIFY_BUILD = "1"`. The password-protected shared demo stays available for live sessions on a preview URL.
- The Netlify Function stays deployed. Production never calls it from the bundle. A direct request still requires role credentials.

## Acceptance criteria

- A production-equivalent build (`npm run build` without the flag) contains no `/__shared-demo` request at runtime and shows no browser authentication prompt.
- The production-equivalent build lets a visitor choose Anna, submit an application, switch to Karolina, change the stage and see the result after reload, all in one browser.
- Deploy Preview configuration still enables shared mode.
- `./scripts/verify` runs. Report browser tests that cannot start because Chromium is missing.
- FEATURES.md describes the production and preview modes accurately.

## Out of scope

Netlify Team protection is changed by the site owner in Netlify. This change does not alter authentication, the function or the database.
