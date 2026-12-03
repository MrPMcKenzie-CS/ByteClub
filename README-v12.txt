BYTE CLUB — VERSION 12
======================
This update builds on Version 11 and retains the existing GCSE and OCR A Level content.

NEW
- Daily Byte: choose GCSE Edexcel, GCSE OCR, GCSE AQA, or OCR A Level; eight questions daily, final Mega Bit, instant explanations, expandable answer review, and local result/streak.
- Daily Byte draws from the ORIGINAL questions already included in the site (50 Edexcel, 66 OCR GCSE, 64 AQA GCSE, and 72 multiple-choice A Level questions). It changes the chosen eight questions each calendar day using the visitor's local date. It does NOT generate new AI questions.
- Byte Blog: ten full original, evergreen articles about AI, cybersecurity, coding, networks, data representation and digital skills. Each contains a practical activity. Articles can be filtered and expanded.
- A Daily Byte navigation link throughout the website and homepage invitation.

GITHUB PAGES UPDATE
1. Unzip this archive.
2. Open your repository MrPMcKenzie-CS / ByteClub.
3. Upload ALL updated files into the root of the existing repository, replacing existing files with matching names. Keep the folder structure (notably assets/).
4. Commit the changes to main. GitHub Pages publishes them automatically.
5. Visit https://mrpmckenzie-cs.github.io/ByteClub/ and refresh the browser (Ctrl+F5 if cached).

NO USER ACCOUNT NEEDED
Daily Byte results are saved in localStorage on the current device/browser. They do not synchronise between devices. Date changes depend on the learner's local device clock. It is not yet an account-based leaderboard.

AI HELPER
GitHub Pages CAN serve a chatbot's HTML/CSS/JavaScript interface. A REAL AI chatbot requires a trusted backend (e.g., Cloudflare Worker + model service) to hold API keys securely, enforce safety checks and manage usage. Never embed a service API key in public repository HTML or JS. No AI chatbot is included in Version 12; decide on provider, costs, moderation and safeguarding before enabling one for pupils.

TESTING
Data structure and correct-answer indices were checked across all four existing banks, and JavaScript syntax passed node --check. Graphical browser runtime testing on the local test server was blocked by the environment; test question progression and article filters on GitHub Pages before sharing broadly.
