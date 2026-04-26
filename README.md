# Prompt Upgrade Assistant

A student-focused Chrome (Manifest V3) extension that turns weak prompts into
stronger, structured prompts for ChatGPT, Claude, Gemini, Copilot, and
Perplexity — with first-class support for **D2L Brightspace** at the
University of Arizona.

This repo contains both:

- **`extension/`** — the Chrome MV3 extension source
- **`src/`** — the marketing / download landing page (React + Vite + Tailwind)
  built and hosted on [Lovable](https://lovable.dev)

Live site: <https://promptpaluofa.lovable.app/>

---

## ✨ Features

### Prompt upgrade flow
- Type any rough prompt → answer 3–5 multiple-choice questions → get a
  polished, role-aware, ready-to-paste prompt.
- **5 student modes** with tuned question sets:
  - 📝 Assignment — essays, discussion posts, reflections, homework
  - 📚 Study — flashcards, study guides, practice quizzes, tutoring
  - 🔬 Research — outlines, theses, annotated bibliographies
  - 💻 Coding — debugging, explanations, pseudocode, test cases
  - 💼 Career — resumes, cover letters, LinkedIn, internship emails
- General free-form upgrade tab with automatic category detection
  (writing / coding / studying / business / general).

### AI Prompt Enhancer (optional, BYO key)
- Plug in your own API key for **OpenAI, Anthropic, Google Gemini, or
  Perplexity** to have the final prompt rewritten by a model.
- Or use the built-in **Lovable AI Gateway** — no key required.
- **Dynamic question generator** uses the AI to ask the most relevant
  clarifying questions for each prompt, with a deterministic local fallback
  when no provider is available.
- Keys are stored in `chrome.storage.local`, never logged, never sent
  anywhere except the provider you choose.

### File attachments & screenshots
- Attach **PDF, DOCX, TXT, MD, CSV, JSON, code files, or images**.
- Text is extracted client-side and embedded directly in the prompt so the
  target AI can use the contents even when the platform doesn't accept
  uploads.
- One-click **screenshot capture** of the current tab to attach visual
  context.

### D2L / Brightspace integration
- One-click **"Import This D2L Assignment"** button on any D2L page —
  scrapes the assignment title, instructions, due date, points possible,
  submission type, and rubric.
- Also reads from D2L **Content modules** (for professors who post work
  there instead of the Assignments tab).
- Optional **OAuth API sync** for the D2L Valence API to pull all upcoming
  assignments and content for your enrolled courses (configure in Settings;
  no credentials shipped — bring your own client ID / secret).
- Imports are saved locally and sorted by **Due Today / Tomorrow / This
  Week / Upcoming**.
- Works on `d2l.arizona.edu` and any `*.brightspace.com` / `*.d2l.com`
  instance.

### Academic integrity & learning mode
When a syllabus, rubric, or assignment context is attached, the generated
prompt automatically includes guardrails that tell the target AI to:

- Never violate any rubric criterion or syllabus / AI-use policy.
- Refuse to produce a finished, submission-ready answer.
- Act as a **tutor**: explain concepts, use Socratic questions, work
  *analogous* (not identical) examples, and review the student's own draft.
- End every response with a "Your next step" section so the student knows
  what to try on their own.

### Send-to-AI
- One click injects the upgraded prompt directly into the active tab on
  ChatGPT, Claude, Gemini, Copilot, or Perplexity.
- Auto-copy to clipboard as a fallback.

### Side panel + popup
- Use as a popup from the toolbar, or open as a Chrome side panel for a
  larger, persistent workspace.

---

## 📦 Install

**Option A — download from the landing page**

1. Visit <https://prompt-grow-guide.lovable.app> and click
   **Download Extension**.
2. Unzip the file.
3. Open `chrome://extensions` in Chrome (or Edge / Brave / Arc / Opera).
4. Toggle **Developer mode** on (top-right).
5. Click **Load unpacked** and select the unzipped `extension/` folder.
6. Pin the extension and open any AI tool or D2L page.

**Option B — from this repo**

```bash
git clone https://github.com/<your-org>/<your-repo>.git
cd <your-repo>
# Either load the extension/ folder directly as "unpacked"
# or grab the prebuilt zip:
ls public/prompt-upgrade-assistant.zip
```

Then follow steps 3–6 above, pointing at the `extension/` folder.

---

## 🛠 Develop the landing page

The marketing site uses React 18 + Vite 5 + TypeScript + Tailwind +
shadcn/ui.

```bash
bun install         # or: npm install
bun run dev         # local dev server
bun run build       # production build into dist/
bun run preview     # preview the production build
```

The downloadable zip is built from the `extension/` folder and committed
to `public/prompt-upgrade-assistant.zip`. Re-zip after extension changes:

```bash
rm -f public/prompt-upgrade-assistant.zip
zip -r public/prompt-upgrade-assistant.zip extension -x "*.DS_Store"
```

---

## 🗂 Repository layout

```
.
├── extension/                    # Chrome MV3 extension source
│   ├── manifest.json
│   ├── popup.html / popup.js / popup.css
│   ├── background.js             # service worker
│   ├── content.js                # AI-platform content script
│   ├── d2lContent.js             # D2L page content script
│   ├── platforms.js              # ChatGPT / Claude / Gemini / etc. adapters
│   ├── logic.js                  # prompt builder, history, settings
│   ├── questions.js              # multiple-choice question sets
│   ├── context/                  # academic context store
│   ├── integrations/
│   │   ├── ai/                   # provider clients + dynamic questions
│   │   └── d2l/                  # parser, selectors, OAuth, API sync
│   └── utils/                    # storage, file extract, screenshots, deadlines
├── public/
│   └── prompt-upgrade-assistant.zip   # downloadable build
├── src/                          # landing page (React + Vite)
└── README.md
```

---

## 🔒 Privacy

- All data — prompts, history, attachments, D2L imports, API keys — is
  stored **locally** in `chrome.storage.local`.
- **No backend, no telemetry, no analytics, no account.**
- Your API keys are sent only to the provider you configured (OpenAI,
  Anthropic, Google, Perplexity, or the Lovable AI Gateway), never to us.
- Prompt history is capped at the last 3 entries and can be cleared at any
  time from the Recent tab.

---

## 🎓 Academic integrity

This tool is designed to help students **learn faster and write more
clearly**, not to bypass coursework.

- When you attach a syllabus or rubric, the generated prompt explicitly
  tells the AI to act as a tutor and to refuse submission-ready answers.
- Always review and edit AI output to match your own voice.
- Always follow your instructor's stated AI-use policy and your school's
  academic integrity rules.

---

## 🧱 Tech stack

- **Extension:** Chrome Manifest V3, vanilla JS, `chrome.storage.local`,
  `chrome.sidePanel`, `chrome.scripting`, `chrome.identity`
- **Landing page:** React 18, Vite 5, TypeScript 5, Tailwind CSS v3,
  shadcn/ui, Lovable
- **AI providers (optional):** OpenAI, Anthropic, Google Gemini,
  Perplexity, Lovable AI Gateway

---

## 🤝 Contributing

Issues and PRs are welcome. Please:

1. Open an issue describing the change first.
2. Keep extension code beginner-readable and modular — most files are plain
   JS with no build step on purpose.
3. Don't add telemetry or remote calls without an explicit, documented
   opt-in.

---

## 📄 License

MIT — see `LICENSE` (add one if you fork this).

---

## 🙌 Credits

Built for University of Arizona students, but works anywhere D2L
Brightspace and the major AI assistants are used. Made with ❤️ on
[Lovable](https://lovable.dev).
