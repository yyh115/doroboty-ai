# Production release checks

## Intent

Give the production prototype a repeatable release, a short post-release check and a rollback procedure. Add baseline security headers on Netlify. Reviewers use the public link for certification, so a broken release must be noticed and reverted quickly.

## Acceptance criteria

- Production responses include `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`.
- Content-hashed files under `/assets/` are served with `Cache-Control: public, max-age=31536000, immutable`.
- The in-app CV preview `<iframe>` (same origin) still renders.
- The release, post-release check and rollback steps below match the current Netlify setup.

`DENY` would block the same-origin CV preview, so the frame policy is `SAMEORIGIN`. The CSP stays out of scope because the Netlify HUD script and the app's inline styles need a tested policy first.

## Release

1. Work on a branch. Run `./scripts/verify`. Report Playwright tests that cannot start because the local Chromium binary is missing.
2. Open a pull request into `main`. Netlify builds a Deploy Preview. The preview runs the password-protected shared demo, so it checks the build and headers but not the production local mode.
3. Merge. Netlify auto-publishes `main` to production. Note the deploy ID in Netlify → Deploys.
4. Changing Netlify environment variables needs a new deploy (Deploys → Trigger deploy → Deploy project without cache). Functions read values captured at build time.

## Post-release check (about 5 minutes, private window, no Netlify login)

1. `https://doroboty-ai-case-forge-v8ni.netlify.app` opens with status 200 and no "Nie można pobrać zgłoszeń" banner.
2. Choose Anna, submit an application to "AI Product Manager", then switch to Karolina and move it to "W przeglądzie". Switch back to Anna and reload. The new stage remains.
3. Open the CV preview in the candidate detail.
4. The browser console has no errors and the network shows no `/__shared-demo` requests.
5. Check the phone width at 375 px with no horizontal scrolling.

Roll back if step 1 or 2 fails.

## Rollback

1. Netlify → Deploys → open the last deploy that passed the check.
2. Click **Publish deploy**. Production switches to that deploy without a rebuild.
3. Repeat the post-release check.
4. If Netlify locks auto publishing after the manual publish, unlock it from the Deploys page once a fixed commit is merged.

Production stores data only in each visitor's browser. A rollback does not delete or migrate it. A newer saved state that an older version cannot read is preserved by the app's unreadable-save handling and can be exported from Settings.
