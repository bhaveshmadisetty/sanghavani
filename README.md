# Sanghavani (संघवाणी) · குழு குரல்

**Speak the meeting. Every woman hears her own record.**

Sanghavani is a voice ledger for women's self-help group (SHG) meetings. India has more than 10 crore women in about 94 lakh SHGs under DAY-NRLM. They follow the "Panchasutra": regular meetings, regular savings, internal lending, timely repayment and up-to-date books. Today one literate member writes the books by hand, and most members cannot read their own entries. Sanghavani replaces that register with speech:

1. **Attendance by voice:** *"எல்லாரும் வந்தாச்சு, மீனா மட்டும் வரல"* ("everyone came, only Meena is absent").
2. **One sentence per member:** *"லட்சுமி சேமிப்பு நூறு, கடன் ஐநூறு"* or *"Lakshmi savings 100, loan 500"* or *"सुनीता बचत सौ, किस्त साढ़े तीन सौ"*.
3. **Read-back and confirm:** the app says the amounts and her **new balances** aloud. She says *"சரி"* / *"हाँ"* (yes), or corrects only what was wrong: *"இல்லை, சேமிப்பு நூறு"* ("no, savings 100").
4. **Seal:** each confirmed entry is hash-chained. If anyone changes an amount later, the meeting seal no longer matches.
5. **Cash check:** the leader says what is in the cash box, and the app compares it with the total collected.
6. **Share:** a WhatsApp summary goes to every member, plus a register CSV for the bookkeeper.

## Use it for a real group

- **+ New group:** set the name, village, meeting language and the group's rules (fixed savings, monthly interest, new-loan limit as a multiple of savings). Then add members with their opening savings and loan. Tap 🎤 next to a member and she says her own name, so the app learns the spelling the speech engine will hear in meetings.
- **Open ledger:** shows balances, what each member can borrow, what she owes at the next meeting, past meetings (each re-shareable on WhatsApp or as a CSV), and the group's health.
- **Show: தமிழ் / Tanglish** (top right) switches every Tamil line on screen between Tamil letters and English letters (*"latchumi semippu nooru"*), including the WhatsApp summary. Speech is unchanged.
- Books live in the browser. Use *Voice settings → Save backup* to copy them to another device.

## What makes it intelligent

All of this runs without a key:

- **Ask the ledger by voice:** *"லட்சுமிக்கு எவ்வளவு கடன்?"*, *"गीता को कितना कर्ज़ मिल सकता है?"*, *"who has not repaid?"*, *"how was the last meeting?"*. During a meeting, a member can ask *"எனக்கு எவ்வளவு கடன்?"* ("how much do I owe?") and gets her own balance before giving her entry.
- **No waiting for the read-back:** a member can tap ✓ / ✗ or the mic while Sanghavani is still speaking. The voice stops and her answer is taken at once.
- **"Same as usual":** *வழக்கம் போல* / *हमेशा जैसा* proposes her last entry, with interest recalculated on today's loan. It is still read back for her to confirm.
- **Checks before the read-back:**
  - savings five times her usual amount (*nooru* misheard as *aayiram*);
  - interest that is due but was not said;
  - fixed savings that were not said;
  - repayment larger than the loan outstanding.
- **Reminders:** members absent from two meetings in a row, borrowers who paid no instalment in their last two meetings, and members who saved less than the fixed amount.
- **Panchasutra health score:** the five DAY-NRLM norms, checked against the books. They are regular meetings, regular savings, internal lending, timely repayment and up-to-date books (sealed meeting and cash matched).

## Beyond the register: credit, debt safety and her own record

Also key-free, and computed by rules:

- **Voice passbook:** when the meeting closes, every member gets her own line in the meeting language: what she paid today, her total savings, the loan left, what is due next and the meeting seal. Tap ▶ to hear it, or send it to her WhatsApp.
- **Signed credit passport:** each member's record (savings, loan, meetings attended, meetings she saved at, repaid amount, last meeting seal) is signed with the group's own ECDSA P-256 key, made on the device with WebCrypto. A QR opens `verify.html`, which checks the signature on the phone. The record travels in the URL fragment, so no server receives it. Change any number and the check shows **Not genuine**; the page has a *Try to fake it* button to show this. Tampered books cannot issue a passport at all. The group key's fingerprint is shown on the ledger, so a bank can match it to the group.
- **Karz Kavach (private debt check):** a member speaks her loans from outside the group, for example *"Bandhan se 40 hazaar, hafte ka 500, do saal. Sahukar se 5000, 5 rupaye sekda mahina"*. The rules work out each loan's yearly cost (by the instalment formula, or from "₹5 per hundred a month"), what she pays out each month and how much a group loan would save her. They also give a green, amber or red signal. Red is used only for 3 or more lenders, or repayments above half her income (RBI's 2022 microfinance framework caps repayments at 50% of household income). Nothing is read aloud or saved. The group sees only the colour, and only if she chooses to share it.
- **South Indian languages, key-free:** Kannada, Telugu and Malayalam work like Tamil and Hindi. The parser reads their spoken numbers (ನೂರ ಐವತ್ತು, ఐదు వందల యాభై, നൂറ്റി അമ്പത്), payment words, yes/no, "same as usual", "everyone except…" and case endings. Every read-back, answer, passbook line, debt summary and bank-file summary has its own sentences in each language, and a name spoken in Kannada, Telugu or Malayalam script matches a roster typed in English. The **Kaveri** demo group (Mandya) plays a full Kannada meeting. With a Sarvam key, read-backs are spoken in these languages too.
- **Offline:** after one visit, a service worker keeps the whole app working without internet: typed meetings, seals, passports, the verify page, the debt check and the bank file. Voice settings can download Chrome's on-device speech pack where the browser offers it; otherwise typing continues the same meeting.
- **Bank loan file:** the last 6 months graded against the Panchasutra (meetings, attendance, savings, internal lending, repayment, sealed books, 6 months of records) with a first-year loan estimate, printable as a bank pack and answerable by voice ("bank se kitna loan milega?").
- **Off-script speech:** "Meena ko 5000 ka loan chahiye" is answered with her loan limit instead of being booked as a repayment. "Paid back", "vapas", "same as last time", "pichli baar jitna" and "Meena is absent" are understood mid-meeting.

With a Sarvam key, the rules still answer first. **Sarvam-105B** is used only as a fallback:

- `/api/ask` answers questions the rules don't cover, from a bounded summary of this group's books. The model is told never to invent numbers.
- `/api/understand` extracts amounts from a turn the rule parser could not read. Its output is cleaned on the server, and the result is marked *Understood by AI* and read back for confirmation like any other entry.

## Run it

```bash
docker compose up --build        # then open http://localhost:3000 in Chrome
```

For a local Node installation, run `npm ci` followed by `npm start`.

Click **▶ Start demo** on the home screen to play the Ujala group's full Hindi meeting by itself. Shabana is marked absent; Sunita corrects her savings while Rekha’s entry is pending; Geeta corrects her instalment; Pooja pays a fine; and the leader recounts the cash box until it matches. Playback uses the real meeting and ledger code with scripted transcripts. Read-backs are spoken when the browser has a Hindi voice and shown as text otherwise. It needs no microphone or API key, and the sample entries stay out of your saved books.

The group cards offer longer Tamil and Hindi demo meetings. Use **Start meeting** for live input, or type a turn into the same flow.

### Speech engines

| Engine | Needs | Notes |
|---|---|---|
| **Chrome built-in** (default) | Chrome or Edge, internet | Free. Recognition supports `ta-IN` and `hi-IN`. Desktop Chrome usually has a Hindi voice but no Tamil voice; Android Chrome has both. With no voice, read-backs are shown as text. |
| **Sarvam AI** | `SARVAM_API_KEY` on the server, or a key typed into *Voice settings* (kept only in that browser tab and sent per request) | Speech-to-text with `saaras:v4` and Tamil/Hindi text-to-speech with `bulbul:v3`, run through `/api/stt` and `/api/tts`. The key never reaches page scripts when it is set on the server. |

```bash
SARVAM_API_KEY=sk_... docker compose up --build
```

Optional settings: `SARVAM_STT_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TTS_SPEAKER`, `SARVAM_CHAT_MODEL` (default `sarvam-105b`), `MAX_SARVAM_REQUESTS` (server-key budget), and `KEY_FROM_UI=off` (stops browsers from supplying their own key).

## How it works

### Local AI for ledger questions

When a Sarvam key is configured, live meeting speech and typed replies go through Sarvam for interpretation before any ledger action. It receives the transcript, roster names, current member, and pending prompt. A named revision is read back and requires confirmation. The ledger validates the loan balance, appends a revision, and resumes the roster order. The scripted demo and key-free meeting mode use the built-in parser.

The group page can answer free-form questions using a local Qwen3-1.7B model through llama.cpp. The model receives the selected group's balances, rules and up to four recent meetings. Answers are read-only. Preset lookups still use the ledger functions.

On the development laptop, start the installed CPU model from the project directory in PowerShell:

```powershell
& '..\.runtime\sanghavani-ai\runner\llama-server.exe' -m '..\.runtime\sanghavani-ai\qwen.gguf' --alias ledger --host 127.0.0.1 --port 18181 -c 4096 -np 1 --reasoning off
```

Set `LOCAL_MODEL_URL=http://127.0.0.1:18181` in the app's `.env` and start Sanghavani in a second terminal. A fresh checkout requires a [llama.cpp CPU runner](https://github.com/ggml-org/llama.cpp/releases) and [Qwen3-1.7B Q4_K_M weights](https://huggingface.co/unsloth/Qwen3-1.7B-GGUF). Without the optional setting, the app uses its built-in answers and any configured Sarvam fallback.

| File | What it does |
|---|---|
| `public/parser.js` | Reads spoken amounts in Tamil (script and romanised, including joined forms such as *நூற்றி ஐம்பது* = 150 and *ஆயிரத்து ஐநூறு* = 1,500), Hindi (*साढ़े तीन सौ* = 350, *डेढ़ हज़ार* = 1,500) and English. It handles amounts said before or after the keyword, fuzzy member names in any script, yes/no answers, and attendance. Two amounts in a row stay separate. |
| `public/ledger.js` | Balances, totals, the SHA-256 seal chain, the CSV and the WhatsApp summary. |
| `public/i18n.js` | Everything the app says, in Tamil and Hindi, with an English gloss on screen. |
| `public/speech.js` | Tap the mic to start and tap again to submit. Both Chrome recognition and Sarvam recording keep the turn open through pauses. |
| `public/insights.js` | Dues, loan limits, "the usual", entry checks, reminders and the Panchasutra health score. |
| `public/translit.js` | Tamil script to Tanglish, following spoken sounds (க is k or g, த is th or dh, ட்ட is tt, ற்ற is tr). |
| `public/assistant.js` | Answers spoken questions from the books in Tamil, Hindi and English, and builds the grounded context sent to the LLM fallback. |
| `public/app.js` | Groups, the ledger page, the group editor and backup, plus the meeting flow: attendance → entries → cash → seal. It also picks the recognition alternative that yields the most ledger information. |
| `http-server.mjs`, `sarvam.mjs` | Static server with a CSP, and the key-safe Sarvam proxy. Sarvam's error details are never passed to the browser. |

## Tests

```bash
npm test               # 80 unit and server tests (including Kannada, Telugu, Malayalam, bank file and offline): numbers, entries, off-script speech, insights, questions, seal chain, passport signing, debt check, passbook, exports, Sarvam proxy and AI routes
npm run test:browser   # real Chromium: Tamil demo meeting, ledger page and a question, a new group with a typed meeting, a Hindi meeting and the ledger on a phone
npm run test:features  # real Chromium: passport QR and signing key, verify page (genuine, faked, Hindi), Karz Kavach storing only the colour, voice passbook
```

`public/vendor/qrcode.js` is [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 by Kazuhiko Arase, MIT licence (notice kept in the file), vendored so QR codes work offline.

## Limits (honest)

- Demo data only. There is no login, no multi-device sync and no direct LokOS integration yet; the CSV is register-shaped so it can be mapped to LokOS fields.
- The Chrome engine sends audio to Google, and Sarvam receives audio through the server. A production version needs member consent and speech that runs on the device or on an approved server.
- Group rules (1% a month, a loan limit of 2× savings) are editable defaults, not NRLM-mandated values.
- The Sarvam path (speech and the LLM fallback) is covered by tests against a simulated API. It has not been run against the real service in this repository's tests.
- Recognition accuracy for rural speech in noisy meetings has not been measured.
- The credit passport proves the numbers match what the group's key signed. It does not prove the group recorded the truth, and no bank accepts it yet. The signing key lives in the browser and the backup file; losing both means a new key.
- Karz Kavach shows a yearly cost only when the tenure or rate is said. It does not guess, and its thresholds are guidance, not credit advice.
