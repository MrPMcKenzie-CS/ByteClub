# Byte Coach — setup guide (GitHub Pages + Cloudflare Workers AI)

Byte Club remains hosted at https://mrpmckenzie-cs.github.io/ByteClub/ . Cloudflare runs the AI tutor server-side. This setup does **not** publish or store an AI API key in GitHub. It is an initial pilot, not a complete safeguarding assessment.

## Before making Byte Coach public

- Review the school's safeguarding, AI, acceptable-use, and privacy requirements; get approval before trialling with pupils.
- Treat students' chat inputs as data sent to Cloudflare and the model provider. Provide a clear notice, avoid personal information, and review relevant contracts/data processing terms.
- Responses can be inaccurate. Check against the latest specifications; do not use as an authoritative exam marker.
- Have an acceptable-use policy and a process for misuse/incident reports.
- Monitor usage; Cloudflare free allowances are limited and subject to change. Restrict access / add monitoring and budget controls before wider rollout.

## Step 1 — Cloudflare account and Turnstile

1. Sign in at https://dash.cloudflare.com/ (or create a free account).
2. Open **Turnstile** and create a widget for hostname `mrpmckenzie-cs.github.io` (hostname only, no URL path). Use Managed mode.
3. Copy the **site key** for later. This is public, so it can go in GitHub.
4. Copy the **secret key** privately. Never add it to GitHub or website JavaScript.

## Step 2 — Create and publish the Worker

Recommended: use Cloudflare Wrangler locally, because it deploys the supplied rate-limit binding.

1. Install a recent Node.js LTS release.
2. In a terminal in the repository's `cloudflare` folder, run:
   ```bash
   npx wrangler login
   npx wrangler secret put TURNSTILE_SECRET
   npx wrangler deploy
   ```
3. Paste the private Turnstile **secret key** when prompted by Wrangler. Never commit it to source control.
4. Wrangler should give you a URL like `https://byte-coach-api.<subdomain>.workers.dev`; the chat endpoint is `https://byte-coach-api.<subdomain>.workers.dev/chat`.
5. In Cloudflare **Workers & Pages → byte-coach-api → Settings → Bindings**, verify the **AI** binding named `AI` and the rate limiter `CHAT_LIMITER` appear. Verify the encrypted secret `TURNSTILE_SECRET` is configured.
6. Consider reducing usage limits further for a public launch. The built-in limiter is an approximate per-location defence, not a global quota.

**Alternative:** In the Cloudflare dashboard, create a Worker, paste the content from `cloudflare/worker.js` and deploy it. Add a Workers AI binding named `AI` and encrypted secret `TURNSTILE_SECRET` manually. Dashboard-only deployment **won't automatically apply the `CHAT_LIMITER` from wrangler.jsonc**, so configure a rate limit before opening the chat publicly. Use Wrangler if possible.

## Step 3 — Connect Byte Club

1. In the GitHub repo, edit the public file `byte-coach-config.js`.
2. Enter the **full Worker chat URL** in `apiUrl` and the Turnstile **site key** in `turnstileSiteKey`.
3. Commit the change. Never paste the Turnstile **secret** in this file.
4. GitHub Pages publishes the update automatically. Check `https://mrpmckenzie-cs.github.io/ByteClub/byte-coach.html`.
5. Test each course, the **Quiz me** mode, the chat reset button, error messages, rate limiting and phone layout.

## Notes and troubleshooting

- If the form is disabled, check `byte-coach-config.js` for both required public settings.
- If verification fails, confirm Turnstile allows `mrpmckenzie-cs.github.io` and the correct site key/secret pair is configured.
- If you get a 503 error, check the Worker binding names `AI` and `TURNSTILE_SECRET`, Cloudflare logs, model availability and free usage allowance.
- If the browser reports a CORS error, check that the frontend is opened from `https://mrpmckenzie-cs.github.io` and the Worker is deployed correctly.
- GitHub Pages may cache files briefly; try Ctrl+F5.
- Browser history is only held in memory while the chat is open. The Worker does not intentionally persist chats; external service logging/retention is governed by Cloudflare settings and policies.
- The bot currently handles plain text and short pasted code. It does not read uploaded files or automatically retrieve current specifications.
