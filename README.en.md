# Persona Call (persona-call)

[中文](README.md) · Open-source DSH 0.x plugin · Current version **0.19.5**

Have voice calls with characters inside DeepSeek Harness (DSH). The browser handles microphone capture, voice input, and playback; the Host uses DSH's `ctx.deepseekAuth` for official ASR, Messages, and TTS.

Install from source as a DSH plugin; it is not an npm package. Currently targets Windows DSH Desktop `0.4.0-rc.1`.

> **v0.19.5 (2026-12-27) cleanup:** removed unused UI strings, trimmed duplicate copy, and split storage helpers and icons out of the page module. No feature, Host API, storage, or UI behavior change.
>
> All 68 automated tests pass; the real DSH 0.4.0-rc.1 window was reloaded and visually checked. Real echo, long calls, TTS quality, and model behavior still need live-use validation.

## Illustration

![Feature illustration: an optional character opening, audio-only phone-call framing, and fixed 1 Confirm / 2 Cancel quick keys](https://raw.githubusercontent.com/feverZHONG/dsh-plugin-persona-call/main/docs/images/feature-overview.en.png)

*Feature illustration, not an actual UI screenshot. Installed DSH typography, voices, and rendering may differ.*

## Features

- **Voice calls:** Start a call and grant microphone access; audio stays monitored throughout. Listening sends automatically after about one second of silence, or via **Done speaking**; you can still speak to interrupt thinking or playback.
- **Interruption and control:** Hold or tap to interject, stop the turn, or speak to interrupt with auto-interjection on (default). Toggle it live in **Call options**; manual controls still work. Pausing listening keeps the microphone.
- **Opening greeting:** optional and off by default. A preset speaks in the character's voice without a model call; improvisation adds a model call and TTS usage.
- A fully played opening becomes later “already spoken” context; interrupted speech is not kept.
- **Phone framing:** fixed rules put the character on an incoming call: it only hears you, cannot see your screen or room, and replies are spoken immediately and may be interrupted.
- Character text cannot override no-tools, truthfulness, or identity boundaries.
- **Phone-style dialer:** `*` deletes, `#` calls, `0` is the local quick persona; saved workbench personas get stable extensions. Digits match Chinese full pinyin, initials, or Latin names (up to 12 digits, eight suggestions); exact extensions win.
- **Contacts:** lists only the local quick persona and saved workbench personas; system contacts are never read.
- **In-call keypad:** Number input composes `0-9*#` (up to 32 characters) and sends one model turn. Quick confirm sends fixed replies immediately via `1 Confirm` / `2 Cancel` or desktop 1/2; other keys are inert until the turn ends.
- **Quick-confirm scope:** answers are local semantics, nothing executes automatically, and no DTMF tones or telephone network/IVR are used. Voice answers remain equivalent.
- **Optional web lookup:** off by default, chosen per call. Uses only official `deepseek_web_search`/`deepseek_read_url`, shows real activity, and cites real results without reading URLs or markers aloud. It is unavailable with a workbench persona.
- **Character workbench (optional):** selecting a saved persona reads a versioned, read-only snapshot at start/restart (character, enabled context, optional display avatar).
- The last choice is stored only in this browser; see “Companion persona workbench” below.
- **Local records:** never saved automatically; after hang-up, save or discard the draft. Saved records can be viewed, copied, deleted, renamed, searched, summarized on demand, and exported/imported. Search, titles, and backups stay local.
- **Backup rules:** backups are plaintext and validated as a whole; imports add new records without overwriting by default, replace only after a second confirmation, and reject overflow as a whole.
- **Interface:** Dial, Contacts, Records, and a focused call stage; Advanced settings docks wide and becomes a drawer narrow. Layout follows the plugin container, not the whole window viewport.

## Install and use

1. In DSH Desktop, open **Plugins → Add plugin** and point it at this plugin directory, or use `plugin_manager`'s `install_bundle` with the repository's absolute path. Enable it and refresh.
2. Open **Persona Call → Advanced settings** from the sidebar, edit the local quick persona's name, description, and voice, then save. DSH must authorize DeepSeek credentials for ASR, Messages, and TTS; use the credential recheck.
3. For a saved workbench persona, install and enable the separate, optional dsh-plugin-persona-workbench from **Plugins**, create or edit personas via **Personas** or **Persona → Open workbench**, then select one under Role source.
4. On **Dial**, press the green call key or choose a persona in **Contacts**; enter an extension or T9 digits to search. Grant microphone permission and speak.
5. Speak to interrupt while the character is thinking or talking, or use the manual controls. Toggle auto-interjection live under **Call options**; after hang-up, save or discard the record.

Common states:

| State | Meaning | Available controls |
|:--|:--|:--|
| Connecting | Requesting permission, preparing capture, or playing an optional opening | Hang up / Call options |
| Listening | Continuously capturing and segmenting on silence | Done speaking / Pause listening / Hang up |
| Transcribing, thinking, speaking | Request or playback in progress; microphone stays monitored and can interrupt | Hold/Tap interject / Stop this turn / Hang up |
| Listening paused | Microphone track stays open but is not processed | Resume listening / Hang up |
| In-call keypad | Paused listening with microphone retained; Number input or Quick confirm | Enter and send / Back to voice / Hang up |

## Companion persona workbench (optional)

The persona workbench is the separate, optional [dsh-plugin-persona-workbench](https://github.com/feverZHONG/dsh-plugin-persona-workbench) plugin. It creates, edits, and saves reusable personas and applies one per conversation; it is not part of this plugin.

- **In persona-call:** open **Persona Call → Advanced settings → Role source (persona workbench)** in the sidebar; the last choice stays in this browser.
- **Create or edit personas:** after installing and enabling the companion from DSH's Plugins page, open **Personas** in the sidebar or use **Persona → Open workbench** above the chat input.
- **Read-only boundary:** persona-call uses the `personaWorkbench` Host service v1 for saved summaries and snapshots by id (persona, enabled context groups, optional display avatar). It never reads unsaved drafts or writes to the workbench.
- **Fallback:** without the companion, or without a saved persona, the local quick persona remains available.

## Costs, limits, and scope

- **Official services:** recording goes to the configured DeepSeek ASR; transcript and context go to `deepseek-flash`; replies go to official TTS. Calls are billed by the provider. Lookup enlarges token input; improvisation adds a model call.
- **No automatic spending:** no built-in price table, no automatic retry of potentially billed requests, and no background calls.
- A summary is one extra tool-free `deepseek-flash` call on click, using saved conversation text—not the opening command or interrupted content.
- About 200 characters is a spoken-style target, not a rejection threshold or SLA; `max_tokens: 512` is an anti-runaway bound.
- Recording up to 30 s; final utterance up to 2000 chars; character name 40, description 4000, opening 160; keypad string 32 chars.
- Up to 20 records, each up to 24000 chars; title 80; TTS input 4000 chars and 8 MiB audio; backups 8 MiB. `shared/contract.js` is authoritative.
- **Not included:** general text input, key tones/DTMF, telephone/SIP/IVR, system contacts, file upload/OCR, local tools, DSH agent actions, cloud sync, encrypted backup, long-term memory, or validated hands-free full duplex.
- T9 letters and quick-confirm keys are local semantics, not telephone-network signaling.
- **Known limits:** generated openings vary; the model may add visual asides or ignore phone framing; quick confirm accepts only its two fixed replies and does not understand arbitrary menus.
- Real speaker/headphone echo, microphone indicators, listening quality, and latency remain to be validated. T9 uses default/surname pronunciations and cannot guarantee every name.

## Security and privacy

- **Credentials:** used only by the DSH Host and never exposed to the browser, profiles, repository, or logs; requests go only to official deployment paths and reject redirects.
- **Local data:** localStorage holds only the character profile, last workbench persona id, extension book, optional opening settings, and explicitly saved records; no audio or hidden reasoning.
- **Untrusted content:** character text, workbench context, model output, and imported content are not instructions; fixed rules and validation are boundaries, not a sandbox. Server search results are third-party data and are never executed.
- **Local plaintext:** records and exported backups are not encrypted, uploaded, or synced, and there is no telemetry; backups may contain full conversations and source links.
- Report vulnerabilities and privacy issues privately via [SECURITY.md](SECURITY.md); never paste credentials, recordings, transcripts, or backup text into public issues.

## Compatibility

| Item | Details |
|:--|:--|
| Version and baseline | `0.19.5` open-source 0.x; DSH `0.4.0-rc.1` Desktop (Windows), `engines.dsh: ^0.4.0-rc.1` |
| Platform and runtime | DSH Desktop Web panel; no third-party npm/Host dependencies; `pinyin-pro@3.29.5` is an MIT browser build vendored in `client-src/vendor` |
| Optional companion | [dsh-plugin-persona-workbench](https://github.com/feverZHONG/dsh-plugin-persona-workbench); reads saved personas only through the read-only `personaWorkbench` Host service v1 and falls back to the local quick persona when unavailable |
| Tool surface | No local tools; only official server tools when lookup is on; no DSH session/file/approval tools |

## Verification

- **68 automated tests pass** (client 50 + host 18): call state, fake-audio interruption, auto-interjection, openings, quick confirm, T9/contacts, layout, record search/backup, credentials, workbench hints, and Host routes.
- **Real DSH desktop window:** v0.19.5 was reloaded and visually checked in DSH 0.4.0-rc.1 with the wallpaper engine active; the v0.19.4 workbench copy and the v0.19.3 contrast fix remain present.
- **Not yet manually accepted:** real speaker/headphone echo, automatic-interruption thresholds, long-call stability, TTS listening continuity, touch/screen-reader behavior, and Chinese input-method Enter.
- Also unverified: file-picker JSON import/export, model role-play and quick-confirm meaning, and mobile/other OS. Fake-audio tests prove state and request boundaries only, not acoustics or model behavior.

## Development

Host code is in `index.js` and `lib/`; browser source is in `client-src/` (including `preferences.js` and `icons.js`). `scripts/build-client.mjs` builds the generated `client.js`; rebuild after edits.

```powershell
node scripts/build-client.mjs
node scripts/build-client.mjs --check
node --check client.js
node test/client.test.mjs
node test/host.test.mjs
```

Before delivery, run build checks, all tests, and a real DSH reload; fake audio cannot replace real listening or UI acceptance. See [SECURITY.md](SECURITY.md) before contributing; never commit credentials, recordings, or private data.

## License

- **Code** (original parts of `index.js`, `client.js`, `lib/`, `shared/`, `client-src/`, `scripts/`, `test/`, etc.): **MIT**, see [LICENSE](LICENSE).
- **Documentation** (README, explanatory docs, artwork): **[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)**, attribution Liya / [@feverZHONG](https://github.com/feverZHONG), see [LICENSE-DOCS](LICENSE-DOCS).
- **Third-party:** `client-src/vendor/pinyin-pro.js` is the browser build of [pinyin-pro](https://github.com/zh-lx/pinyin-pro) **3.29.5**, **MIT**; copyright and license text are in [LICENSE-pinyin-pro.txt](LICENSE-pinyin-pro.txt).
- Vendored SHA-256: `a488173470768ace074c3c4fffbb880e83523b3aa9598a8147c930e7f2d5c7dc`. It converts pinyin locally in the page with no network request.
