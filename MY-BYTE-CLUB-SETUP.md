# My Byte Club — personalised revision dashboard (pilot)

## Overview

A private dashboard at `my-byte-club.html`, linked from the Byte Club homepage, navigation and existing revision pages. Students do **not** need an account. It reads anonymous-by-design progress event metadata held in the current browser.

New files:

- `my-byte-club.html` — dashboard, course selector, progress metrics, recommendations, 15-minute revision routine, topic map and export/clear controls.
- `my-byte-club.css` / `my-byte-club.js` — responsive styles and accessible front-end controls.
- `byte-progress.js` — local-only records, course validation, stats and transparent recommendation scoring.
- `my-byte-home.css` / `my-byte-home.js` — homepage preview using existing local records.

Updates to existing files integrate activity tracking and navigation, including a horizontally scrollable menu on small screens.

## What is recorded automatically

| Activity | Stored evidence | Used in objective accuracy? |
|---|---|---|
| GCSE Edexcel, OCR and AQA unit knowledge checks | Correct/incorrect question result and topic | Yes |
| OCR A Level short knowledge checks | Correct/incorrect question result and unit | Yes |
| OCR A Level V10 automatically checked question bank | Correct/incorrect MC answer and unit | Yes |
| Daily Byte (all four courses) | Correct/incorrect answer with matched unit/topic | Yes |
| Edexcel Unit 6, OCR and AQA Python test runs | Pass/fail of full test suite and topic | No — coding practice, not MC accuracy |
| Original GCSE and OCR A Level written-answer review | Topic practised; no text, marks or answer | No — self-reviewed, not objectively scored |

Events have only timestamp, qualification, topic ID, activity type, correct bit for objective results and source. The dashboard **never records answer text, code snippets, passwords, names, email addresses, or AI messages**.

A previous quiz result that was stored before this upgrade is **not invented or retroactively converted** into a dated score. Earlier Daily Byte results are displayed separately from their existing browser history.

## Recommendations

Each qualification has its own course/topic map (6 Edexcel GCSE topics, 11 OCR GCSE topics, 8 AQA GCSE topics, and 12 OCR A Level units). Suggestions are **on-device heuristics**, not AI predictions or a validated measure of mastery:

- Incorrect or low-accuracy recent responses receive priority.
- The student's self-rating (*Need practice*, *Getting there*, *Confident*) adjusts priority; ratings can be updated directly from a topic card or from Byte Coach.
- Revisit prompts are scheduled for approximately 1 day after a struggling topic, 3 days for developing responses, and 7 days after strong responses.
- Topics with no recorded attempts are rotated into the recommendations to encourage coverage.
- Each suggestion links to the relevant course module, its quiz/question bank and Byte Coach for guided support.

The topic accuracy bar represents recently recorded objective responses (up to 12), **not** an exam grade or proportion of the full syllabus completed. Completed/visited topics are defined by recorded practice, not teacher-assessed mastery.

## Privacy and device considerations

- LocalStorage keys: `byteclub-progress-v1` (rolling maximum 600 events, up to 365 days); `byteclub-coach-confidence-v1` (existing Byte Coach ratings); `byteclub-my-course-v1` (course preference).
- `Clear dashboard data` clears only these dashboard event records and Byte Coach topic confidence, not existing saved Daily Byte streak history or other older local score records. An export creates a JSON copy of recorded events only.
- No new backend or login service. Cloudflare Worker, Turnstile and Byte Coach chats are **unchanged**.
- The dashboard itself has no network request; existing third-party services loaded elsewhere on the site retain their own privacy characteristics.
- This is a **per-device browser record**, not student-specific access control. Shared computers or school profiles may expose progress to the next person using that browser profile. Clearing browser site data also removes dashboard progress.
- School DPO/safeguarding review is still required before a pupil-wide rollout. Avoid presenting the heuristic recommendations as grades, or promising them as a comprehensive learning analytics system.

## Acceptance test checklist

1. Open the homepage. Confirm *My Byte Club* is visible in the navigation and the homepage promo, without changing the **From My Desk** note.
2. Open `my-byte-club.html`. Select Edexcel; expect zero results if you've never used the new tracking on this browser.
3. Select one topic, set confidence to *Need practice*, return to the dashboard and verify it moves up the recommended list.
4. Take an Edexcel topic quiz, deliberately get one correct and one incorrect, revisit the dashboard: expect 1/2 accuracy and a topic practice record.
5. Repeat with OCR and AQA unit quizzes. Confirm topic counts don't leak into other qualifications.
6. Complete Daily Byte for each course, check that the eight answers contribute to topic-based progress and previous Daily history is still separately displayed.
7. Attempt OCR A Level V10 questions. Confirm first attempts are counted and reopening a previously answered question does not create extra events.
8. Use Edexcel Unit 6 / OCR / AQA full Python checker. Confirm coding activity is recorded **separately** from question accuracy.
9. Review a written question. Confirm practice is recorded but self-awarded marks are not treated as objective accuracy.
10. Test recommendations: a topic with weak recent answers should appear above untouched topics, and manual confidence should affect priority.
11. Refresh, revisit the page and open a new tab: data persists in the same browser. Test private browsing separately to confirm it does not share ordinary-window progress.
12. Export progress; inspect JSON for **metadata only**. Clear dashboard; confirm current topic scores/ratings disappear while historic Daily scores remain.
13. Test mobile layout, topic filters, keyboard focus, nav scrolling and the floating Byte Coach widget.
14. Check no new runtime errors in DevTools, and the normal Byte Coach AI still answers questions.
15. Check school privacy, safeguarding and shared-device procedures before sharing with students.

## Deployment

GitHub-only. No Cloudflare Worker changes required.

1. Review and merge the **My Byte Club dashboard** pull request.
2. Check GitHub Actions / Pages deployment for a green tick.
3. Force-refresh the homepage and open `https://mrpmckenzie-cs.github.io/ByteClub/my-byte-club.html`.
4. Test tracked activities before advertising the feature to pupils.

## Future improvements

The next substantial leap would be opt-in cross-device accounts, staff view, teacher-checked misconceptions and a curated exam-marking bank. These would require authentication, additional data handling and safeguarding work, and are **not part of this release**.
