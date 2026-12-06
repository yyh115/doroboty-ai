# Shared application demo

Run the Case Forge application and recruitment decision across two independently authenticated browsers using synthetic data. The local demo must persist submissions and decisions across reloads, enforce role boundaries on the server and keep recruiter notes out of the candidate response.

The opt-in development server uses the existing application screens and domain transitions. Anna and Karolina use distinct HTTP Basic credentials. The server persists a single scenario in a local file ending in `.doroboty-state.json`. Set `DOROBOTY_DEMO_STATE` to an absolute path outside the repository and supply distinct passwords of at least 16 characters through `DOROBOTY_DEMO_ANNA_PASSWORD` and `DOROBOTY_DEMO_KAROLINA_PASSWORD`. Start `npm run dev`, then use two independent browser sessions with usernames `anna` and `karolina`. Use a fresh state file for a fresh rehearsal.

Shared mode covers submission, withdrawal, and recruiter stage changes. Draft edits are session-local. The shared server is a single-process development harness restricted to loopback. Five failed credential submissions in a one-minute window temporarily block authentication until the window expires. Requests with no credentials can trigger the browser login prompt and do not count as failed submissions. Hosted access requires a separate deployment with HTTPS, protected persistent storage and review of the authentication setup.

## Local verification

Two isolated Chrome contexts completed Anna's submission and Karolina's stage update. After reloading, Anna saw the updated stage. The API rejected an anonymous read and a candidate attempt to change the recruiting stage. The candidate's response omitted the recruiter's note. This run used loopback and a disposable state file.

## Netlify build

Netlify runs the normal Vite build with shared mode enabled by `netlify.toml`. The built app reads and writes through `/__shared-demo`. The Netlify Function uses the same role access and domain rules as the local server. It locks the scenario row during each write so parallel changes cannot overwrite each other. Netlify applies the SQL migration when provisioning the database.

Set `DOROBOTY_DEMO_ANNA_PASSWORD` and `DOROBOTY_DEMO_KAROLINA_PASSWORD` as runtime secrets in the Netlify environment for the target deploy. Both roles use synthetic data. The hosted endpoint configures a Netlify rate limit of 100 requests per IP and domain per minute. Verify the rate limit, role access, and full journey on the deployed preview before promotion. The hosted sign-in form issues a signed HTTP-only cookie that expires in one hour. The test account screen offers sign-out.

The local file is independent of the hosted database. A new Netlify Database starts with the repository's synthetic fixtures. Stop before deploying if the intended release needs to retain state from an existing rehearsal and agree an import strategy first.

## Deploy Preview verification

Use fresh browser sessions and fictional submissions. Confirm that HTTPS and the platform access gate are active. Sign in as Anna and send an application, then sign in as Karolina in a separate session, open the submission and change its stage. Reload both sessions. Confirm that the recruiter note appears only in the recruiter view and verify the configured request limit in the preview.
