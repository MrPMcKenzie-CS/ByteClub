# Byte Coach v2 — deployment, testing and student-safety checklist

## What's new
- A **course and topic selector** for Pearson Edexcel 1CP2, OCR GCSE J277, AQA GCSE 8525 (first exams 2027), and OCR A Level H446.
- **Seven tutor modes:** explain, hint, quiz, original exam practice (2/4/6-mark), review my answer, debug my code, plan revision.
- **Stuck? Ask Byte Coach** links inside GCSE and A Level topic pages, passing a validated course/topic/mode and return link.
- **Private revision priorities:** students set topic confidence (need practice / getting there / confident). Saved only in their browser; ratings aren't sent to Cloudflare.
- **Privacy notice and stronger server validation** (topic allowlists, length checks, Turnstile, rate limit, basic personal-data pattern rejection). No chat database or student accounts.

## Deployment order — important

**Do not merge the PR until Cloudflare Worker v2 is deployed and tested.** The Worker is hosted separately from GitHub Pages. Committing its file to GitHub does not deploy it to Cloudflare.

1. In Cloudflare Dashboard → Workers & Pages → `byte-coach-api`, verify **AI**, `CHAT_LIMITER`, and encrypted `TURNSTILE_SECRET` are still configured. Never paste the private secret in GitHub, a screenshot or chat.
2. Click **Edit code**. Keep a private copy of the working Worker code in case you need to roll back.
3. From **this branch's** `cloudflare/worker.js` file on GitHub, click **Copy raw file**. Replace the code in Cloudflare Editor with that contents, and click **Deploy**. Do not put the Wrangler config JSON into the JavaScript editor.
4. Open the existing live `https://mrpmckenzie-cs.github.io/ByteClub/byte-coach.html` and test basic Explain / Quiz me / Debug my code. The new backend remains compatible with these old frontend modes.
5. Only after the backend works, mark this PR **Ready for review** and **Merge** to `main`. GitHub Pages will publish the new page and contextual links.
6. Force-refresh `Ctrl + F5` and test the new **Exam practice**, **Review my answer**, **Plan revision**, **Topic confidence**, and contextual help links.

Worker URL: `https://byte-coach-api.phill-mck.workers.dev/chat` (unchanged).
Site key stays public in `byte-coach-config.js`; secret stays encrypted in Cloudflare.

## Quality assurance checks

- [ ] GCSE Edexcel: open Topic 1 and Topic 6. Click **Ask Byte Coach**, verify correct topic preselected and link back to the right module.
- [ ] OCR J277: open 1.3 Networks and 2.2 Programming, verify correct topic and exam-board terminology.
- [ ] AQA 8525: open Programming and SQL. Verify the tutor understands revised 2027 exam structure, and does **not** treat 2022–25 past papers as specification-identical.
- [ ] OCR H446: choose Algorithms & complexity, open tutor, test A Level depth and return link. Check NEA independence.
- [ ] Ask for a 4-mark original exam question. Ensure tutor asks **one question**, waits for an answer, then gives *formative* feedback rather than a definitive mark.
- [ ] In Review mode, paste a deliberately incomplete answer and check the tutor flags a misconception and proposes improvement.
- [ ] Debug mode: paste a short Python snippet with an off-by-one bug, ask for a hint, verify it does not claim to run the code.
- [ ] Mark confidence **Need practice**, switch topic, return, and check the local priority list. Clear ratings and confirm deletion.
- [ ] Try the private browser window, phone, and a school-managed device. Turnstile may be blocked by restrictive networks.
- [ ] Confirm a copied email address is rejected by the backend and that unnecessary prompts aren't printed to Cloudflare logs.
- [ ] Check request rate limit by repeated tests and review Cloudflare Workers AI usage.

## Safeguarding and privacy — required before pupil rollout

This release is a supervised pilot, **not** a certification of safety or legal compliance. AI responses may be inaccurate or inappropriate despite prompts and input checks.

- Obtain your school's safeguarding/SLT/DPO approval, and complete a child-data/privacy and supplier assessment as appropriate. The UK ICO Children's Code may apply to public services likely to be accessed by children.
- Provide a prominent age-appropriate privacy notice. This release adds `byte-coach-privacy.html` as a **draft**: verify it describes your actual Cloudflare and any other provider settings before publication.
- Review Cloudflare Workers **Observability → Logs**. The code deliberately does not log conversation text, but Cloudflare may process request metadata and service logs under your configured settings.
- Confirm acceptable-use rules, reporting and escalation arrangements, moderation approach, data retention/access, and whether public students can use the service without school oversight.
- Use the limiter and Turnstile; monitor limits, abuse, model cost and security. Basic PII regex is **not** a complete privacy or content safety filter.
- The LLM does **not** retrieve official current specifications, award grades, or execute uploaded student code. A specification heading map makes it more context aware, not independently verified on every response.
- No chat transcript is persisted by this version's custom code. Recent chat turns are still transmitted to Workers AI to provide context, and Cloudflare terms/retention remain relevant.

Official course links:
- Edexcel 1CP2: https://qualifications.pearson.com/en/qualifications/edexcel-gcses/computer-science-2020.html
- OCR J277: https://www.ocr.org.uk/qualifications/gcse/computer-science-j277-from-2020/
- AQA 8525: https://www.aqa.org.uk/subjects/computer-science/gcse/computer-science-8525/specification
- OCR H446: https://www.ocr.org.uk/qualifications/as-and-a-level/computer-science-h046-h446-from-2015/
- ICO Children and the UK GDPR: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/children-and-the-uk-gdpr/

## Limitations and next phases
- Local topic confidence is manual and device-specific, not an automatic score or cross-device account.
- AI feedback suggests misconceptions; it is not authoritative marking.
- Exam practice is original model-generated content. It is not tied to the full official mark scheme.
- There is no central teacher moderation/reporting dashboard or confirmed production content moderation layer. Add an oversight and moderation workflow before wider rollout.
- For more accurate exam-board marking, add a curated, checked question-and-marking-point bank and teacher review process.
