# Byte Club Student Accounts — Deployment and Security Checklist

**Status: STAGING IMPLEMENTATION ONLY.** This branch implements passwordless student account code, but account registration is OFF. The user must create and configure a Supabase project and pass the security/privacy checks below. Do not enable live public sign-ups just by merging a PR.

## 1. Pull request order

This is a **stacked GitHub pull request** based on `feature/my-byte-club-dashboard` (PR #4, which is not yet merged when this document was written).

1. Review, test and merge **PR #4** into `main` first.
2. Retarget the **Student Accounts** pull request to `main` in GitHub if necessary, after PR #4 is merged.
3. Review Student Accounts and merge only once you're happy with the staged files.
4. **The account registration switch stays OFF after merging**, until the Supabase deployment and school review are complete.

The revision site remains usable for anyone as a guest.

## 2. Service architecture

- Static GitHub Pages front end: `my-byte-club.html`, `byte-account.html`, `byte-account-privacy.html` and existing Computing modules.
- `byte-progress.js`: stores **only** score/event metadata, now with stable random UUIDs for idempotent import.
- `byte-accounts.js`: browser-side, opt-in Supabase SDK, verified-user auth, user-scoped sync and explicit guest import.
- Supabase Auth: passwordless email **one-time numeric codes** (no Byte Club password), storing email privately in Supabase Auth.
- Supabase Postgres with Row Level Security (RLS): stores event metadata, topic confidence, self-marked topic completion, Daily Byte results, preferred course.
- Supabase Edge Function `byteclub-delete-account`: **the only place where admin privileges are used**, to delete the caller's own verified account. Privileged keys never appear in the browser or GitHub.
- Cloudflare Turnstile on OTP requests; existing Byte Coach Worker and AI remain separate and unchanged.
- Local mode: still works with no account or network. No server request or external account library is loaded unless all configuration flags are enabled.

**Not cloud-synced:** pasted Python source, NEA/coursework, written answers, exam-question text, AI conversations, existing draft editors and other text-heavy legacy module stores. Only the *tracked learning progress* and Daily Byte summaries sync.

## 3. Before enabling any public student accounts — essential approval

Because the service is public and may be used by under-18s, complete a school/site-owner DPO and safeguarding review **before registration**. Confirm the actual controller, lawful basis, consent/parental approach where relevant, privacy contact, processor contracts, UK/EU data location and international transfer arrangements, retention and erasure policy, security incident response, support route, and accessibility.

`byte-account-privacy.html` is a **draft with unverified controller/legal information**. Replace it with an approved, complete, child-friendly notice. The privacy approval configuration flag is not a substitute for this review.

Do not ask pupils to register during testing. Use adult-owned staging email addresses.

## 4. Create the Supabase project

1. Create a Supabase project in a suitable approved region. Choose and document the service settings with the DPO.
2. In the project **SQL Editor**, run **once**:
   `supabase/migrations/20261204_000001_byteclub_student_progress.sql`.
3. Confirm all four tables exist: `byteclub_progress_events`, `byteclub_topic_confidence`, `byteclub_daily_results`, `byteclub_student_settings`.
4. Run `supabase/tests/account_rls_audit.sql` to check RLS is on and anonymous grants are absent.
5. **Manually test with two separate real verified staging accounts**:
   - Account A can access only A's records.
   - Account B can access only B's records.
   - Anonymous calls cannot read or insert student rows.
   - A cannot select/insert/update/delete B's rows, and vice versa.
   - A cannot update an existing event (events are immutable).
   - Account deletion cascades to the owned progress rows without harming the other account.
6. Do NOT disable RLS, add a public/all-rows policy, or paste a service-role/secret API key into GitHub, JavaScript, a chat or a screenshot.

**Important:** database migration and policy tests have **not** been executed against a real project by this PR. Do not assume the schema is production-tested until the checks above pass.

## 5. Set up email OTP and abuse protection

1. Supabase → Authentication → Providers → Email: enable Email OTP/passwordless sign-in. Choose sign-up policy as approved.
2. Supabase → Authentication → Email Templates: change the email template to include the **`{{ .Token }}`** variable, e.g. `Your Byte Club sign-in code: {{ .Token }}`. Without it, Supabase sends a magic link instead of the code this UI expects.
3. Configure an approved SMTP provider / custom email sender, deliverability and anti-abuse quotas before wider use. The built-in sender is too limited for a public student service.
4. Configure Authentication → URL Configuration with the exact Site URL:
   `https://mrpmckenzie-cs.github.io/ByteClub/`
   Limit redirect URLs. The numeric OTP flow doesn't require users to click a return link.
5. Use Cloudflare Turnstile for Supabase Auth requests. In Supabase Authentication → Bot and Abuse Protection, enable **Turnstile** and enter its **private secret only in the Supabase dashboard**. In `byte-account-config.js`, later use the **public site key only**. You may use a suitable existing Turnstile widget authorised for `mrpmckenzie-cs.github.io`; ensure the **Supabase** server-side CAPTCHA setting is enabled before allowing email requests.
6. Review Authentication → Rate Limits, OTP expiry, session lifetime, account enumeration, email logs, SMTP quotas and operational abuse monitoring. Strongly consider shorter sessions for shared school computers.

Sources:
- https://supabase.com/docs/guides/auth/auth-email-passwordless
- https://supabase.com/docs/guides/auth/auth-captcha
- https://supabase.com/docs/guides/auth/rate-limits
- https://supabase.com/docs/guides/security/production-checklist

## 6. Deploy secure account deletion

Source: `supabase/functions/byteclub-delete-account/index.ts`.

Deploy with the official Supabase CLI in your own project after linking it:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy byteclub-delete-account
```

**Do not add `--no-verify-jwt`**. Keep authenticated JWT verification enabled, and test that the function also independently validates the caller with Supabase Auth. Confirm the function can read the managed `SUPABASE_PUBLISHABLE_KEYS` and `SUPABASE_SECRET_KEYS` environment variables. Legacy managed keys are supported as a fallback; never copy these secrets into frontend files.

The delete operation must remove only the authenticated user's Supabase Auth record. The database's `ON DELETE CASCADE` foreign keys remove the associated progress rows. The Edge Function must reject requests without a valid user JWT, without explicit confirmation, or from an unexpected browser Origin.

Test account A deleting itself while account B remains intact. Do not enable public registration until deletion, retention and privacy-rights support are working.

See: https://supabase.com/docs/guides/functions/auth and https://supabase.com/docs/guides/functions/secrets

## 7. Retention, backups and data rights

This PR does **not** automatically configure a retention job. The SQL migration includes an optional example for 365-day event deletion; decide your actual retention before enabling accounts. Apply suitable periodic deletion for event rows, Daily Byte history, and confidence data; separately review Auth email retention, inactive accounts, backup retention and requests for access/erasure.

Dashboard `Clear local data` is not a cloud erasure request when signed in. Use `byte-account.html` → **Delete all saved cloud progress** or **Delete my account permanently**.

## 8. Finally configure the public frontend

Only once the privacy/security approvals and database/auth tests pass, change **public** `byte-account-config.js`:

```js
window.BYTE_ACCOUNT_CONFIG=Object.freeze({
  enabled:true,
  privacyApproved:true,
  supabaseUrl:"https://YOUR_PROJECT.supabase.co",
  publishableKey:"sb_publishable_YOUR_PUBLIC_KEY",
  captchaSiteKey:"YOUR_PUBLIC_TURNSTILE_SITE_KEY"
});
```

A `sb_publishable_` key is intentionally public; a `sb_secret_` key, service-role token, SMTP password or Turnstile secret **must never** be included. No app or database account is created by merging the GitHub PR itself.

Frontend loads a pinned Supabase JS UMD dependency (`2.120.0`) only after configuration is approved and valid. Review the external script/CDN policy, Subresource Integrity or self-hosting, Content Security Policy, and software-update plan before production.

## 9. Test the whole user journey (adult staging accounts only)

- [ ] With config OFF: website, Daily Byte, Byte Coach, quizzes and My Byte Club work as guests; no Supabase SDK downloads or calls.
- [ ] With config ON in staging: email OTP sends, template contains six-/eight-digit code, Turnstile is enforced, wrong/expired codes fail, successful code signs in.
- [ ] On a new browser profile: sign in as A and make new quiz attempts; sync succeeds.
- [ ] On a second browser profile: sign in as A and confirm the exact course/topic results and Daily Byte history return.
- [ ] Repeat with B; no visibility of A's records, even via modified browser API requests.
- [ ] On a browser with anonymous guest work: sign in and choose **Do not import**; no guest work enters the new account.
- [ ] Repeat with guest work and choose **Import**; records appear without duplicates when you sync again.
- [ ] After switching devices, make conflicting independent attempts; sync appends each unique event ID without overwriting prior answers.
- [ ] Confidence rating changes restore to the newer saved value; prefer recent versions.
- [ ] Daily Byte scores are merged as the best score for that date.
- [ ] Sign out and verify signed-in progress metadata and cached Daily Byte history no longer appear in My Byte Club on that browser.
- [ ] Older source code/NEA drafts, if any, are **not** uploaded; clear separate browser site data on shared computers.
- [ ] Force an offline/network failure and verify local answers remain available with an error notice.
- [ ] Deleting cloud progress removes only A's rows, keeps login, and doesn't harm B.
- [ ] Deleting A's entire account removes A's Auth login and progress through the protected Edge Function; B is unaffected.
- [ ] Run mobile, keyboard, focus, colour contrast and screen-reader checks.
- [ ] Confirm rate limits and email deliverability without registering actual pupils.

## 10. Known limitations

- Progress is *not* an exact grade or full learning analytics platform; recommendations use visible on-device heuristics.
- Browser localStorage is not private against another user of the **same browser profile**. Signing out clears the account-synced metadata cache but does not erase legacy text editor drafts or all unrelated Byte Club saves. Use distinct browser profiles on shared machines and have a clear device policy.
- When an account is first used on a browser with guest work, the student must explicitly decide whether to import that work. Never auto-import on a shared computer.
- Cloud sync requires a network. Results created offline remain local until a successful sync.
- Account email and session data are managed by Supabase; Byte Club's progress tables store random user IDs and learning metadata, not the email field.
- The static website depends on a pinned external JavaScript SDK once accounts are enabled; assess CDN risks and the Supabase security-maintenance plan.
- This implementation is a **pre-production integration**, not a security audit, penetration test, DPIA, data-processing agreement, or approval to process children’s data.

Reference: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/
