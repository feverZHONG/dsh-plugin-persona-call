# Persona Call (persona-call)

[中文](README.md) · Open-source DSH 0.x plugin · Current version **0.19.4**

Have voice calls with characters inside DeepSeek Harness (DSH). The browser handles microphone capture, voice input, and playback; the Host uses DSH's `ctx.deepseekAuth` to call the official ASR, Messages, and TTS services. Not an npm package: install it as a DSH plugin from source. Currently targets Windows DSH Desktop `0.4.0-rc.1`.

> **v0.19.4 (2026-12-27) workbench documentation**: the UI hints and README now explain that the persona workbench comes from the separate, optional `dsh-plugin-persona-workbench` plugin and point to the existing entries: **Personas** in the sidebar and **Persona → Open workbench** above the chat input. No button, Host API, or storage change. All 68 automated tests pass. Real echo, long calls, TTS listening quality, and model behavior still need live-use validation.

## Illustration

![Feature illustration: an optional character opening, audio-only phone-call framing, and fixed 1 Confirm / 2 Cancel quick keys](https://raw.githubusercontent.com/feverZHONG/dsh-plugin-persona-call/main/docs/images/feature-overview.en.png)

*Feature illustration, not an actual UI screenshot. Installed DSH typography, voices, and rendering may differ.*

## Features

- **Voice calls:** after starting a call and granting microphone permission, the plugin acquires one microphone track for the call until hang-up, leaving the panel, or recovery failure. It keeps listening while transcribing, thinking, and speaking; normal listening sends automatically after about 1 second of silence, or via **Done speaking**.
- **Interruption and control:** while thinking or speaking, Hold to interject, Tap to interject, Stop this turn, or simply speak to interrupt automatically. Automatic interjection is on by default and can be turned off or back on live from **Call options** without hanging up. Hold/Tap still work when automatic is off. Pausing listening does not release the microphone track.
- **Telephone openings:** optional and off by default. A fixed preset is spoken in the current character voice without calling the model. Character improvisation generates one or two short sentences from the role profile and phone framing, which adds first-audio latency, model input, and TTS usage. Each local or workbench character has its own local preset; the workbench is never written. A fully spoken opening becomes already-spoken context on later turns; interrupted, stopped, or hung-up speech is not retained, and only an explicitly saved record with real user turns can keep it as the leading assistant line.
- **Phone framing:** fixed system rules put the character in the act of answering the user's call—they can only hear the caller, cannot see their screen, face, room, or surroundings, every output is spoken immediately and may be interrupted mid-sentence, and they usually ask one short question at a time. When interrupted they respond to what they actually heard; when unclear they ask the caller to repeat. Character text never overrides no-tools, truthfulness, or identity boundaries.
- **Phone-style dialer and Contacts:** large digits with conventional `ABC…WXYZ` legends; `*` deletes, `#` calls, `0` is the local quick character. Saved workbench characters get stable local extensions. Typing digits can find the current character by Chinese full pinyin/initials or Latin letters (for example 莉娅 at `54`/`59`; up to 12 digits and eight suggestions). Choosing a suggestion only fills the extension and previews the target; the green call key or `#` dials. An exact extension wins and `#` never guesses. Contacts lists only the local quick character and saved workbench characters—never system contacts.
- **In-call keypad and quick confirmation:** the top **Keypad** button opens the in-call keypad. **Number input** composes one string of `0-9*#` (up to 32 characters) and sends one model turn. **Quick confirm** mode makes the large `1 Confirm` / `2 Cancel` keys or desktop keys 1/2 immediately send predefined structured replies with no Send press; other keys are inert in that mode, and the character must have finished its turn. Voice answers remain equivalent. No action is performed automatically; there are no DTMF tones or telephone network/IVR.
- **Optional web lookup:** off by default and explicitly chosen per call. Uses only the official server-side `deepseek_web_search` / `deepseek_read_url` tools, shows real activity while running, and extracts sources only from real results; URLs and citation markers are not read aloud. A selected workbench character's saved context cannot be combined with lookup.
- **Character workbench (optional):** explicitly selecting a saved `dsh-plugin-persona-workbench` character fetches a versioned read-only snapshot at the start/restart (character, enabled context, optional display avatar). It never reads unsaved drafts or writes the workbench. The last selected character id is kept only in this browser.
- **Local records:** never saved automatically. After hang-up, a draft can be saved or discarded; saved records can be viewed, copied, deleted, renamed, searched, summarized with an explicit button, and exported/imported as a backup. All occur locally; text import is plaintext, strictly validated as a whole, merges only missing IDs without overwriting, needs a second confirmation to replace, and rejects overflow instead of truncating.
- **Interface:** Dial / Contacts / Records plus a focused call stage; the right Advanced settings rail docks when wide and becomes a drawer when narrow. Layout follows the plugin's actual container, not whole-window viewport units.

## Install and use

1. In DSH Desktop, open **Plugins → Add plugin** and point it at this plugin directory, or use `plugin_manager`'s `install_bundle` with the repository's absolute path. Enable it and refresh.
2. Open **Persona Call** in the left sidebar → **Advanced settings**, edit the local quick character's name, description, and voice, then save. To use a saved workbench character, first install and enable the separate, optional dsh-plugin-persona-workbench from DSH's Plugins page; create, edit, and save personas via **Personas** in the sidebar or **Persona → Open workbench** above the chat input, then select one explicitly here. DSH must authorize DeepSeek credentials for ASR, Messages, and TTS; use the credential recheck. Enable lookup only if you want web lookup for a local character.
3. On **Dial**, press the green call key or choose a character in **Contacts**; enter an extension or T9 digits to search. Grant microphone permission and speak.
4. While the character speaks you can interrupt by voice or manually; use **Call options → Auto interject** to toggle automatic interruption live. On hang-up choose to save or discard the record.

| State | Meaning | Available controls |
|:--|:--|:--|
| Connecting | Requesting permission, preparing capture, or playing an optional opening | Hang up / Call options |
| Listening | Continuously capturing and segmenting on silence | Done speaking / Pause listening / Hang up |
| Transcribing, thinking, speaking | Request or playback in progress; microphone stays monitored and can interrupt | Hold/Tap interject / Stop this turn / Hang up |
| Listening paused | Microphone track stays open but is not processed | Resume listening / Hang up |
| In-call keypad | Paused listening with microphone retained; Number input or Quick confirm | Enter and send / Back to voice / Hang up |

## Companion persona workbench (optional)

The persona workbench is the separate, optional [dsh-plugin-persona-workbench](https://github.com/feverZHONG/dsh-plugin-persona-workbench) plugin. It creates, edits, and saves reusable personas and applies one per conversation; it is not part of this plugin.

- **Choose a persona in persona-call:** open **Persona Call → Advanced settings → Role source (persona workbench)** in the sidebar. The last selection stays in this browser.
- **Create or edit personas:** after installing and enabling the companion from DSH's Plugins page, open **Personas** in the sidebar, or use **Persona → Open workbench** above the chat input.
- **Read-only boundary:** persona-call uses the `personaWorkbench` Host service v1 to read saved summaries and the current snapshot by id (persona, enabled context groups, optional display avatar). It never reads unsaved drafts or writes to the workbench. Without the plugin, or without a saved persona, the local quick persona remains available.

## Costs, limits, and scope

- **Audio and text go to official services:** recording is sent to the ASR of the configured DSH DeepSeek deployment; transcript and context go to `deepseek-flash`; replies go to official TTS. These calls are billed under the provider's rules. Web lookup can enlarge model input and token usage. A generated opening adds a model call; a preset adds only TTS. No built-in price table, no automatic retry of potentially billed requests, no background calls.
- A summary is one extra tool-free `deepseek-flash` call only on click, using saved conversation text—not the opening command or interrupted content. The ~200-character target is a spoken-style guideline, not a rejection threshold or SLA; `max_tokens: 512` is an anti-runaway bound.
- Example limits: recording up to 30 s; final utterance up to 2000 chars; character name 40, description 4000, opening 160 chars; keypad string 32 chars; up to 20 records with up to 24000 chars of conversation each, title 80; TTS input 4000 chars and 8 MiB audio; backups 8 MiB. `shared/contract.js` is authoritative.
- **Not included:** general text chat input, key tones/DTMF, real telephone/SIP/IVR, system contacts, file upload/OCR, local tools or real DSH agent actions, cloud sync, encrypted backup, long-term memory, or an acoustically validated reliable hands-free full-duplex mode. T9 letters and quick-confirm keys are local semantics, not telephone-network signaling.
- **Known limits:** generated openings vary; the model may still slip into visual asides or ignore phone framing; quick confirm accepts only the two preset structured replies and does not understand arbitrary numbered menus; real speaker/headphone echo, system microphone indicators, listening quality, and latency remain to be validated. T9 uses the library's default/surname pronunciations and cannot guarantee every polyphonic name reading.

## Security and privacy

- **Credentials stay in the DSH Host:** `ctx.deepseekAuth` supplies authorization bound to the configured origin. Browser, profiles, repository, and logs contain no API key. Requests go only to official paths on the configured deployment, reject redirects, and never proxy arbitrary URLs.
- **Local data:** localStorage holds only the character profile, last workbench character id, extension book, optional local opening settings, explicitly saved records, and small UI preferences. It does not hold audio, hidden reasoning, or raw lookup replay blocks. During a call, messages, opening text, and runtime context exist only in page/Host memory and are released on refresh, hang-up, or leaving. Only **Save record** writes `dsh.persona-call.records.v1`; no automatic upload or sync. No telemetry.
- **Prompts are boundaries, not a sandbox:** character descriptions, workbench context, and imported titles are untrusted text. Fixed rules come first and delimit them, but model interpretation can never be guaranteed. Unexpected tool or content blocks are rejected and never spoken or added to history. Server search results are third-party content and never executed; `safety_check: high` is provider risk control, not a privilege sandbox.
- **Backups are plaintext:** exported JSON contains only saved records (full conversation and source links) and is not encrypted; store it safely. Import validates the whole file, treats HTML-like text as data, keeps URL validation for sources, and triggers no model/TTS/call.
- Report vulnerabilities and privacy issues privately as described in [SECURITY.md](SECURITY.md); never paste credentials, recordings, transcripts, or backup text into public issues.

## Compatibility

| Item | Details |
|:--|:--|
| Package id | `@feverZHONG/dsh-plugin-persona-call` (code plugin: Host ESM + Web Client) |
| Version | `0.19.4`, open-source 0.x; the npm-style id is a DSH package identifier, not an npm release |
| Tested baseline | DSH `0.4.0-rc.1` Desktop (Windows), `engines.dsh: ^0.4.0-rc.1` |
| Platform | Targets the DSH Desktop Web panel; other browsers/mobile unverified |
| Optional companion | [dsh-plugin-persona-workbench](https://github.com/feverZHONG/dsh-plugin-persona-workbench); persona-call reads saved personas only through the read-only `personaWorkbench` Host service v1 and falls back to the local quick persona when unavailable |
| External services | The configured DSH deployment's DeepSeek ASR, Messages (`deepseek-flash`), TTS; optional official server-side search/read |
| Runtime dependencies | No third-party npm/Host dependencies; `pinyin-pro@3.29.5` is an MIT browser build vendored in `client-src/vendor` |
| Host routes | Owner-only: `GET /persona-call/state`, `POST /persona-call/{transcribe,chat,speak,summarize}` |
| Tool surface | No local tools; only official server tools when lookup is on; no DSH session/file/approval tools |

## Verification

- **68 automated tests pass** (client 50 + host 18): call state machine and fake-audio interruption, live automatic-interjection switch, preset/generated opening/context, quick-confirm keys, T9 pinyin/contacts, window sizes, record search/title/backup import safety, credential boundaries, workbench hints, and Host routes.
- **Real DSH desktop window:** v0.19.4 was reloaded in DSH 0.4.0-rc.1 with the wallpaper engine active; the advanced settings showed the new persona-workbench explanation and its existing entry points clearly, and the v0.19.3 brand-tinted control contrast fix remains effective.
- Development probes used real DSH-authorized official ASR/Messages/TTS, lookup, and summary calls; those are historical diagnostics, not a continuous availability promise, and raw responses are not retained in this public repository.
- **Not yet manually accepted:** real speaker/headphone echo and automatic-interruption thresholds, long-call stability, TTS listening continuity, touch and screen-reader behavior, Chinese input-method Enter, file-picker JSON import/export, model role-play and key interpretation, mobile/other OS. Fake-audio tests prove state and request boundaries only, not acoustics or model beliefs.

## Architecture

- **Host** (`index.js`, `lib/`): a narrow official client using `ctx.deepseekAuth.authorize`; `lib/sse.js` parses streams, `lib/wav.js` validates WAV, `lib/http.js` provides bounded requests and owner-only NDJSON; `shared/contract.js` centralizes limits, replay validation, source extraction, and display-avatar validation.
- **Client** (`client-src/` → generated `client.js`): `engine.js` owns call/interruption/playback/history/keypad/opening state; `audio.js` queues PCM; `records.js` handles local records, search, backup; `keypad.js` handles keys/extensions/T9 mapping; `t9.js` is local pinyin matching; `api.js` calls the Host; `call-view.js` maps phases; `page.js`/`locale.js` provide the bilingual UI and container adaptation.
- **Build:** `node scripts/build-client.mjs` bundles `client-src/` with the shared contract into `client.js`; pinyin-pro's MIT notice is in `LICENSE-pinyin-pro.txt`.

## Development

```powershell
node scripts/build-client.mjs
node scripts/build-client.mjs --check
node --check client.js
node test/client.test.mjs
node test/host.test.mjs
```

Rebuild `client.js` after editing `client-src/`. Before delivery check generated consistency, all tests, and a real DSH reload; fake audio cannot replace real listening or interaction acceptance. See [SECURITY.md](SECURITY.md) before contributing; never commit credentials, recordings, private character data, or a generated artifact that diverges from source.

## License

- **Code** (original parts of `index.js`, `client.js`, `lib/`, `shared/`, `client-src/`, `scripts/`, `test/`, etc.): **MIT**, see [LICENSE](LICENSE).
- **Documentation** (README, explanatory docs, artwork): **[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)**, attribution Liya / [@feverZHONG](https://github.com/feverZHONG), see [LICENSE-DOCS](LICENSE-DOCS).
- **Third-party:** `client-src/vendor/pinyin-pro.js` is the browser build of [pinyin-pro](https://github.com/zh-lx/pinyin-pro) **3.29.5**, **MIT**; copyright and license text are in [LICENSE-pinyin-pro.txt](LICENSE-pinyin-pro.txt); SHA-256 `a488173470768ace074c3c4fffbb880e83523b3aa9598a8147c930e7f2d5c7dc`. It converts pinyin locally in the page with no network request.
