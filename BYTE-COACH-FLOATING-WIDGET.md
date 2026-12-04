# Floating Byte Coach — review and test

This addition makes Byte Coach accessible as a floating button on the bottom-right of the Byte Club website. A side drawer loads the **existing** tutor in a same-origin iframe when opened. The AI, Turnstile and rate limiter remain in the existing Cloudflare Worker; **no Worker redeployment is needed**.

## Pages
Home, GCSE, A Level, Byte Blog, Daily Byte, Byte Break, OCR Paper 2 Simulator, AQA Exam Studio and the Byte Coach privacy page. The dedicated Byte Coach page does not display a duplicate floating launcher.

## Features
- Responsive floating launch button with the existing Byte Buddy image, indigo/navy/cyan palette.
- Desktop side panel and full-height mobile drawer.
- An **Open full page** link for a larger chat.
- Clicking a GCSE topic preselects the exam board/topic/activity in the drawer; the current OCR A Level unit is also preselected.
- Conversation stays open when the panel is hidden and reopened on the same topic.
- Changing to another revision topic and reopening the panel starts the chat in that new topic.
- Lazy-loading: the AI tutor and Cloudflare Turnstile are loaded into the iframe only when the button is clicked.
- Keyboard close (Escape), close button and focus return to the launcher.
- Existing Turnstile verification, student consent, course-mapped tutoring and privacy notices stay intact.

## To deploy
1. Open pull request **feature/floating-byte-coach-widget → main**.
2. Select **Ready for review**, review changes and **Merge pull request**.
3. GitHub Pages deploys the new files. Check Actions for the green tick.
4. Open the homepage, then test GCSE, A Level, AQA exam and OCR Paper 2 modules, and a phone-size screen.
5. If the Cloudflare security check is blocked in a regular browser, test a private window and review extensions/network filters as with the full-page tutor.

## Acceptance checks
- [ ] Floating button opens a working, scrollable chat without navigating away.
- [ ] GCSE Edexcel, OCR and AQA topic selectors prefill correctly from the lesson.
- [ ] OCR A Level current unit prefills correctly.
- [ ] Users can complete Turnstile, consent and send a question inside the drawer.
- [ ] The **Full page** link opens the appropriate course/topic.
- [ ] Closing and reopening on the same topic keeps the conversation.
- [ ] Switching topics and reopening updates the chat context.
- [ ] Mobile drawer takes the screen and its close button works.
- [ ] Escape closes the widget and focus returns to the launcher.
- [ ] The original full-page Byte Coach still works.

**Limitations:** Chat state is in the page's iframe and is not shared across site navigation or devices. The floating interface does not add new monitoring, moderation or student data storage. The student-safety and privacy reviews for Byte Coach V2 remain necessary before public pupil rollout.
