# ClassRescue

A clash-verified, AI-assisted college timetable disruption recovery web app built for **AIgnite 2026** (ACES, JSPM's RSCOE, Pune).

## How It Works

ClassRescue uses a **neuro-symbolic split** so the AI can never hallucinate replacements or double-book a class:

1. **Natural Language Parser (`POST /api/parse` + `lib/parser.ts`):**
   - Uses **Gemini** (`@google/genai`, default `gemini-3.8-flash`) with strict JSON schema output when `GEMINI_API_KEY` is configured on the server.
   - Automatically falls back to a built-in **deterministic regex parser** when no API key is set or if the API call fails—so the app works 100% offline/keyless.
   - Strictly validates all names and slots in code, and asks for clarification instead of guessing when a message is vague or unknown.
2. **Pure TypeScript Repair Engine (`lib/engine.ts`):**
   - Keeps the original timetable, current timetable, and cumulative unavailability records.
   - Solves all affected (and previously unresolved) classes jointly with **backtracking**, maximizing the number of fixed classes and minimizing moved slots.
   - Enforces lab-to-lab matching, original-slot retention, listed free periods, and tie-breaks by fewest classes today then alphabetical.
   - Flags when a new disruption breaks an earlier fix and repairs it automatically.
3. **Independent Clash Verifier (`findClashes`):**
   - Runs deterministically on every proposed timetable to ensure no teacher, class, or room is double-booked in the same slot.
4. **Template Student Notice:**
   - Generates a short (<60 words/class), WhatsApp-ready notice directly from verified data—never from the AI.

## Local Setup

```bash
npm install
npm test
npm run dev
```

On Windows PowerShell (if script execution is restricted), use `npm.cmd` instead of `npm`.

### Optional Environment Variables

Copy `.env.example` to `.env.local` if you want to enable Gemini parsing:

```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.8-flash
```

Leave `GEMINI_API_KEY` blank to run completely with the built-in deterministic parser.

## Demo & Acceptance Test Messages

Run these from a fresh day (`Reset day`) unless marked as chained:

1. `Patil sir is on leave after 11` (and `Patil sir won't be there post 11`)  
   → Only `SY-B DSA` (`11–12`) affected; `Deshmukh` takes it in `Room 302`. `SY-A DSA` (`10–11`) stays untouched.
2. *(After #1)* `Lab 2 PCs are down today`  
   → `SY-A DBMS Lab` moves from `11–12` to `12–1` in `Lab 1` with `Kulkarni`. The `Deshmukh` fix stays. `0 clashes`.
3. *(After #1)* `Deshmukh sir is not available`  
   → Reports *"The earlier fix for SY-B DSA no longer works"* and reassigns `SY-B DSA` to `Joshi` in `Room 302`.
4. *(After #1)* `Joshi and Deshmukh are absent today`  
   → `SY-B DSA` (`11–12`) marked **UNRESOLVED** (no invented replacement); `SY-B Maths` (`12–1`) goes to `Kulkarni`.
5. `Room 302 is not available today`  
   → Both `SY-B` classes move to `Room 303`.
6. `Patil sir is absent today`  
   → `Joshi` takes `SY-A DSA` (`10–11`); `Deshmukh` takes `SY-B DSA` (`11–12`).
7. `Sir is on leave`  
   → Asks who is unavailable and changes nothing.

## Deploy to Vercel

1. Push this folder to GitHub or run `npx vercel`.
2. (Optional) Add `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.8-flash` in Vercel Project Environment Variables.
3. Redeploy if env vars are added.
