## Goal
Make sure the website's "Download Extension" button serves the latest extension build, and add a proper GitHub repository README.

## Findings
- `public/prompt-upgrade-assistant.zip` already contains all 30 current `extension/` files and matches the latest source on disk (no files newer than the zip). I'll still rebuild it fresh as a safety step so the timestamp + contents are guaranteed in sync with the live `extension/` source the next time someone downloads it.
- `README.md` is currently the 68-byte Lovable placeholder — needs a real project README.
- The download button in `src/pages/Index.tsx` already fetches `/prompt-upgrade-assistant.zip` correctly; no code change needed there.

## Changes

### 1. Rebuild `public/prompt-upgrade-assistant.zip`
- Re-zip the current `extension/` directory so the public download exactly mirrors the latest source (manifest v1.8.0, AI provider stack, screenshot/file utils, full D2L integration, academic-integrity prompt logic).
- Verify the archive contents after building.

### 2. Write a new `README.md`
A complete GitHub-style README covering:
- Project name, one-line description, and badges (MV3, license placeholder, Lovable)
- What it is / who it's for (UArizona students, but works anywhere)
- Feature list grouped by area:
  - Prompt upgrade flow + 5 student modes (Assignment, Study, Research, Coding, Career)
  - AI Prompt Enhancer with OpenAI / Anthropic / Gemini / Perplexity providers (BYO key, stored locally)
  - Dynamic AI-generated questions with local fallback
  - File attachments + text extraction (PDF, DOCX, TXT, MD, CSV, JSON, code, images)
  - Screenshot capture
  - D2L / Brightspace import (page scrape + optional OAuth API sync of assignments and content modules)
  - Academic integrity / tutor mode when syllabus or rubric is attached
  - Send-to-AI injection for ChatGPT, Claude, Gemini, Copilot, Perplexity
  - Side panel + popup support
- Install instructions (download zip from releases or `public/`, `chrome://extensions`, Developer mode, Load unpacked)
- Build / develop instructions for the Lovable landing page (`bun install`, `bun run dev`, `bun run build`)
- Repository layout (top-level `extension/` for the Chrome extension, `src/` for the marketing site)
- Privacy statement (local-only storage, no telemetry, BYO API keys never logged)
- Academic integrity disclaimer
- Tech stack (React 18, Vite, Tailwind, shadcn/ui, Chrome MV3)
- Contributing / license placeholder
- Credits

### Out of scope
- No changes to the download button code (already correct).
- No changes to extension source — this pass is just packaging + docs.