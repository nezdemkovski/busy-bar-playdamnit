# AGENTS.md

Instructions for AI coding agents working on `Play, damn it!` (`app.nezdemkovski.lazy-gaben`), a JavaScript application for the BUSY Bar. See [README.md](./README.md) for the full build, packaging and manifest reference.

The app runs on the bar itself, in the firmware's embedded [JerryScript](https://compat-table.github.io/compat-table/es2016plus/#jerryscript3_0_0) runtime. It is not Node.js and not a browser.

<!-- busy-emulator:begin -->

## No BUSY Bar needed: this project runs on BUSY Bar Emulator

BUSY Bar Emulator created this project. It runs the BUSY Bar's firmware on this computer and has its own Node, npm and busy-cli, so use its command line for everything: do not run `npm`, `npx`, `node` or `tsc` yourself, and do not look for a BUSY Bar on USB. Where the rest of this file or `README.md` says `npm run ...`, use the command below.

`busy-emulator` below is the command line's full path: `~/.busy-emulator/bin/busy-emulator` on macOS. On Windows it is `%LOCALAPPDATA%\busy-emulator\bin\busy-emulator.exe`, called in PowerShell as `& "$env:LOCALAPPDATA\busy-emulator\bin\busy-emulator.exe"`, in Git Bash as `"$LOCALAPPDATA/busy-emulator/bin/busy-emulator.exe"`, in cmd as `"%LOCALAPPDATA%\busy-emulator\bin\busy-emulator.exe"`. A person's own busy-cli works against the emulator too (`--addr` with the address `busy-emulator status` prints). Run each command on its own, not joined with others. Every command takes `--json`; a failure has a `code`, a `message` and a `hint` that names the next command. None of this needs a question to the person: build, run, look at the screen, fix.

| To                                                          | Run in this folder                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build, install and start the app after an edit              | `busy-emulator dev --once` (exit code 0: the app runs)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Only build; only install and start                          | `busy-emulator build`; `busy-emulator run`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Check the types                                             | `busy-emulator typecheck`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Read the app's console: `console.log`, errors, why it ended | `busy-emulator logs` (this app's lines; `busy-emulator logs --since-run`: its latest launch only)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| See the screen                                              | `busy-emulator screenshot --scale 8`, then read `screenshots/front-<n>@8x.png`; the back display: `busy-emulator screenshot --back --scale 4`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Make a short video of the app for a post                    | `busy-emulator record` (5 s of the emulator's window, `media/clip-<n>.mp4`; `--layout post` the BUSY Bar alone, 1080x1920; `--gif` a GIF of the front display)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Press a button or turn the wheel                            | `busy-emulator press ok` (also `start`, `back`, `up`, `down`; `--times 3`; `--hold 800` for a long press)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Let time pass: a timer, a countdown, the hour               | `busy-emulator time advance 25m` (the app's timers due in between fire now); `busy-emulator time set 14:59:50`; `busy-emulator time reset`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Read or change the app's settings                           | `busy-emulator settings get`; `busy-emulator settings set hour24=false --restart`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Stop the app                                                | `busy-emulator stop`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Restart BUSY Bar when the app froze it (no key helps)       | `busy-emulator restart-bar` (like holding Back and Start; apps and settings stay)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Make the app's icons                                        | `busy-emulator icon --text AB` (one or two letters) or `busy-emulator icon --from picture.png`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Get it ready for the app catalog (nothing is sent)          | `busy-emulator catalog-texts set --category productivity --short-description "..." --description "..."` (`catalog-texts` lists the categories); `busy-emulator publish screenshots --take front` (and `--take back`); `busy-emulator publish readme set --intro "..." --controls '{"Start":"...","Wheel turn":"...","Wheel press":"...","Back":"..."}'` (How to use, optional; or `--keep`, README.md as it is); `busy-emulator publish prepare --license MIT`, the person's license (LICENSE, .gitignore, build, the catalog's checks, submission/); `busy-emulator check` alone runs the checks; `busy-emulator publish status` says what is left |
| Send it to the catalog                                      | `busy-emulator publish signin` (`choose_account`: ask the person which account, then `busy-emulator publish signin --use-existing --user their-login`); `busy-emulator publish push`; `busy-emulator publish pr --ai none\|partly\|full` (the person's answer; with `partly` or `full` also `--ai-note "..."`, what AI made and what it does, written with the person). The person confirms each in the emulator's window                                                                                                                                                                                                                           |

`catalog.json` (made by `busy-emulator check` or `catalog-texts`) holds the catalog's texts and screenshots of the app: `busy-emulator submit` writes the catalog's manifest from it, the catalog itself does not read it; commit it, so the next version starts from the same texts. The description may name a Markdown file of the app's folder instead, such as `@CATALOG.md`: the catalog takes only level 1–2 headings, bold, italic, lists and http(s) links there, so the README `publish readme` writes (a comment, a picture, code) will not do; a README written for the catalog will.
Only the person may trust a folder, sign in and choose the GitHub account, choose the license and the AI usage, confirm the push and the pull request, and tick the catalog's author checklist: ask them, never choose, confirm or tick for them (`refused`: they chose Cancel; do not ask again). Every step's options: `busy-emulator help publish`.

### The BUSY Bar's API in short

- Draw: `await device.DisplayDraw({ application_name: manifest.id, priority: 50, elements })` (`device` from `@shared/device`). The front display is 72x16 in color; `display: "back"` puts an element on the back one, 160x80 in gray, whose right 12 px are the firmware's status bar. Every element has an `id` (drawing an `id` again replaces it; its `type` cannot change), `x`, `y`, `align` (`top_left`, `center`, `bottom_right` and the like) and `z_index` (0 or more; higher is on top). Colors are `#RRGGBBAA`. `device.DisplayClear({ application_name: manifest.id })` takes them all away.
- Elements: `{ id, type: "text", text, font, color, x, y, align }` (ASCII; other letters may come out as a box); `{ id, type: "rectangle", x, y, width, height, fill: "solid", fill_colors: ["#FF0000FF"], border_width: 0 }`; `{ id, type: "countdown", timestamp: String(unixSeconds), direction: "time_left", show_hours: "when_non_zero" }`, which counts by itself.
- Fonts, by these exact names, with their line height in px: `tiny` 6, `small` 9, `normal` 11, `condensed` 11, `bold` 11, `large` 13, `extra_large` 14 (capitals and digits only), `global` 11, `superscript` 11.
- Layout (`render()`, `measure()`, `row`, `column`, `stack` from `@busy-app/busy-lib`) needs each font's metrics, and the build bundles them only for a font written as a string literal, `font: "bold"`, in a file under `src/`. A font from a variable, the short form `{ font }`, or a name only in `shared/` builds and then fails as the app runs: `font "large" has no metrics loaded`. For such a font add, once at the top of `src/main.ts`, only for the fonts it lays out (each takes about 9 KiB of the app's 128 KiB heap, `global` about 60 KiB; registering every font runs out of memory): `import { registerFontMaps } from "@busy-app/busy-lib"; import { large } from "@busy-app/busy-lib/fonts"; registerFontMaps(large);`. Elements placed by `x`, `y` and `align` without `render()` need no metrics. `busy-emulator build` warns about the cases it sees.
- Input: `listen("input", (event) => ...)` returns the function that detaches it. `ok`, `start`, `back`: `press`, `short`, `release`; held: `press`, `long`, `repeat` again and again, `release`. The wheel: `{ key: "encoder", action: "clockwise", delta: 1 }`, or `"counterclockwise"` and `-1`. A short Back should end the app, as the template's does.
- Timers and time: `setTimeout`, `setInterval`, `Date.now()` (the BUSY Bar's clock); `busy-emulator time advance` moves all three, not the network.
- Storage: `localStorage.getItem(key)` and `setItem(key, text)` keep strings across launches; a missing key gives `null`. The first run logs `[JsLocalStorage] Failed to open file`: harmless.
- Catch every promise and `console.error` what it rejects with: a rejection nobody catches shows only as the emulator's `emulator:` note in `busy-emulator logs`.
- A `device.*` call the BUSY Bar refuses rejects with `TypeError: Expected a function` (busy-lib calls `Response.clone()`, which the BUSY Bar lacks); the real reason is in `busy-emulator logs`.

### Network and memory

- `fetch`: `res.ok`, `res.status`, `res.json()`, `res.text()`, `res.body.getReader()`; a 404 resolves. A failure gives `"socket error"`, `"Inactivity timeout"` and the like; its type depends on the firmware (below). No `TextDecoder` or `TextEncoder`.
- Redirects are not followed: a 301 or 302 reaches the app as it is. Use the final `https://` address; `busy-emulator logs` names it.
- HTTPS takes about 1.5 s on a BUSY Bar, HTTP 0.1 s. Refresh no more often than the data changes.
- 5 s without data, counted from the start, end a request with `"Inactivity timeout"`: a server slower than that fails. In a stream, `reader.read()` then gives `{ done: true, value: "Inactivity timeout" }`.
- The heap is 128 KiB (`heap_size_kib` in the manifest, up to 512). `res.json()` fits about 70 KiB of JSON, `res.text()` about 120 KiB; more crashes the app. Ask small endpoints for only the fields you show (`?fields=`, open-meteo's `current=`); read a big body with `res.body.getReader()`, keeping only what you need, or cut text with `indexOf`.
- This computer (`127.0.0.1`) is refused unless allowed: `busy-emulator allow-local 8080`.

`not_running`: run `busy-emulator start` first. `untrusted_project` (a folder the emulator did not create): run `busy-emulator trust <folder>`, which asks the person in a dialog. Another project is made with `busy-emulator create <new-folder-name>`: a folder that does not exist yet, not `.` in a folder with files.

### Firmware

BUSY Bars run firmware 1.4.1 (API 27.15.0) or 1.3.1 (API 27.14.0). The emulator runs 1.4.1 unless someone switched it; `busy-emulator firmware` says which.

Keep `api_version` in `src/appmeta/manifest.json` at 27.14.0, so the app installs on 1.3.1. Raise it to 27.15.0 only if the app uses one of these:

- `/api/storage`, with paths under `/ext/data`, the app's own folder.
- `console.warn`.

Other differences are in behavior, and `api_version` does not guard against them. On 1.3.1:

- `fetch` refuses a URL with a space or a non-ASCII letter (`"Invalid URL"`). Encode such parts with `encodeURIComponent`.
- `fetch` sends `#...` to the server and silently drops `user:pw@`. 1.4.1 does not send `#...` and refuses `user:pw@`.
- A network or body error rejects with a string; 1.4.1 rejects with a `TypeError`. `String(e?.message ?? e)` reads both.
- A response header with an empty value restarts the BUSY Bar (https://github.com/busy-app/busybar-emulator/issues/1).
- A short Back clears the app's screen.

Check the app on 1.3.1 too: `busy-emulator firmware use previous`, `busy-emulator dev --once`, a few seconds later `busy-emulator logs --since-run`, then `busy-emulator firmware use latest`. Tell the person that you switched.

### Settings

`src/appmeta/settings.json` describes the app's settings; the BUSY Bar draws their screen and their web page itself. `busy-emulator build` checks the file and names the field at fault. The smallest valid file:

```json
{
  "format_version": 1,
  "version": 1,
  "fields": { "hour24": { "type": "boolean", "label": "24-hour clock", "default": true } }
}
```

`fields` is a map keyed by each field's id (lower-case letters, digits, `_`), not a list. Every field has `type`, `label` and `default`. The types: `boolean`; `integer` (optional `min`, `max`, `step`); `string` (optional `max_length`, 64 unless given); `enum` (`"options": [{ "value": "a", "label": "A" }]`, `default` is one of the values); `color` (`"#RRGGBB"`); `time` (`"HH:MM"`); `geolocation`; `group` (its own `fields`). Raise `version` to drop the values kept on the BUSY Bar.

Read the values with `loadValues()` from `@shared/settings` (this project's copy asks the BUSY Bar's API, `GET /api/apps/settings`):

```ts
import { loadValues } from "@shared/settings";

const values = (await loadValues()) ?? {};
const hour24 = values.hour24 !== false;
```

The BUSY Bar answers with every field: the saved value, or the file's `default`. Read the settings when the app starts; after `busy-emulator settings set` start the app again (`--restart` does). An app cannot write its settings.
<!-- busy-emulator:end -->

## Firmware API boundary

The BUSY Bar firmware is an external dependency of this app.

- Never modify or patch BUSY Bar firmware source code as part of work on this project. Treat the firmware repository as read-only reference material.
- If the required capability is not available in the target firmware, use a supported fallback or degrade gracefully. If neither is possible, report the missing capability and required API version; do not implement a firmware change.
- Before treating a capability as missing, check the target device at `http://<device-host>/docs` and `GET /api/version`, or inspect the matching firmware OpenAPI definitions.
- If the target firmware lacks a required capability, use a supported fallback, degrade gracefully, or report the required API version. Do not invent an endpoint or silently depend on unreleased firmware behavior.

## Entry point and lifecycle

`src/main.ts` or `src/main.js` is the entry point. The build emits it as `scripts/main.js`, the file the firmware starts. It is a script, not a module: the firmware runs it from top to bottom once, it must not export anything, and it starts the app by calling `main()` at the end.

**`main()` is not run in an infinite loop.** It is a one-time launch. The firmware does not keep the app alive because `main()` was called, and it does not restart it when `main()` returns. The app stays alive only while something the script started is still pending:

- an input listener registered with `listen("input", ...)`;
- a pending `setTimeout` or a running `setInterval`;
- a `fetch` request that has not settled yet.

When `main()` returns, the app keeps running while at least one of those remains. Once the last listener is unbound, every interval is cleared, every timeout is cleared or has fired, and every outstanding `fetch` has settled, the JavaScript process exits and the app closes. The bar takes the screen back.

That makes cleanup part of the app design, not an afterthought:

- Keep the reason the app stays alive explicit: one listener or timer per thing the app is doing.
- To quit, release everything: clear every timer, unbind every listener, and let outstanding fetches settle. There is no exit function — releasing the last handle is the exit.
- Do the same cleanup on every path that ends a mode or the app, not only in the `back` handler.
- Do not unbind the last handler from inside that handler's own callback: the process would stop while the callback is still running. Schedule it instead, as the template does with `setTimeout(unbind, 0)`.
- `listen()` accepts one handler at a time and throws if a handler is already attached. Unbind the old one before attaching another.
- Keep `main()` synchronous and start asynchronous work from it explicitly. Give every promise a rejection handler (`void work().catch(report)` or `try`/`catch`); an unhandled rejection must not be the only error path.
- Do not keep the app open with a dummy long-running timer "just in case", and never busy-wait to stay alive.

The shape of a minimal app:

```ts
function main(): void {
  const timer = setInterval(() => {
    // redraw
  }, 1000);

  const unbind = listen("input", (event) => {
    if (event.key !== "back" || event.action !== "short") return;

    clearInterval(timer);
    // The unbind is the last handle: schedule it so this callback returns first.
    setTimeout(unbind, 0);
  });
}

main();
```

## Conserve device resources

The BUSY Bar is a small embedded device. The JavaScript runtime, the web server that serves the bar's HTTP API, and the rest of the firmware share the same CPU and memory. An app that is greedy slows down the whole bar, not just itself.

### Memory

- `heap_size_kib` in `src/appmeta/manifest.json` is the entire heap for the app: 1–512 KiB, 128 KiB by default. Keep the default unless measurements show the app needs more; a larger heap takes memory from other subsystems. Prefer reducing allocations over raising the heap.
- Avoid large buffers, long-lived caches, and unbounded arrays. Keep only the state the app needs and what is currently on screen.
- Send display elements from the data you already have instead of keeping parallel copies of every frame.
- Parse only the fields you need from responses; do not retain whole payloads.
- Logging costs memory and time. Do not log inside tight loops or per-frame redraws.

### Requests and timers

- Every API call is an HTTP request handled by the device's web server. It costs CPU and memory on the bar and can be slow. Poll on human time scales (seconds or minutes), never per frame and never in a loop.
- Keep at most one display request in flight. When one is still unanswered, skip or coalesce the next update rather than queueing it.
- Do not retry immediately on failure. Use a bounded backoff, and stop retrying while the device reports that it is offline or still connecting.
- Send only what changed. Elements are addressed by `id`, so update an element instead of redrawing the whole screen; clear removed ids once with `DisplayClear` instead of resending an empty frame.
- Run timers only while something needs updating, and clear them when the app is idle. Do not use `setInterval(..., 0)` or a `while` loop as a wait.
- Prefer coarse, aligned timers: redraw on the minute rather than every 100 ms, and refresh remote data every few minutes rather than every few seconds.
- Package images, animations and sounds with the app instead of downloading them at runtime, and keep them small. Do not decode large files into memory.

When in doubt, choose the cheaper option: a slower refresh, fewer requests, less data on screen.

## Display, input and settings

- The screen is 72×16 pixels. Build a tree with `row`, `column` and `stack` from `@busy-app/busy-lib`, render it with `render()`, and send the elements with `device.DisplayDraw({ application_name: APP, priority: 50, elements })`. Use `manifest.id` as `APP`.
- Give every element a stable `id`. The device replaces elements with the same id, so only changed elements need to be sent.
- Remove elements that disappear with `device.DisplayClear({ application_name: APP, element_ids: [...] })`.
- `priority` is 1–100. Keep it at 50 unless the app deliberately needs to take the screen from another one.
- Colors are `#RRGGBBAA`.
- `listen("input", handler)` delivers `ok`, `start` and `back` with a `press`, `release`, `short`, `long` or `repeat` action, and `encoder` with a direction and a `delta` of `1` or `-1`. It returns an unbind function.
- **Use `short` as the default button action, not `press`.** `short` fires once, after a normal press and release; `press` fires immediately on key down and is followed by `short` on release, so treating `press` as a tap reacts before the gesture is complete and can double-fire. Use `long` and `repeat` for hold gestures, and `press`/`release` only when the down and up edges matter.
- Settings are described in `src/appmeta/settings.json`. Read them with `loadValues()` from `@shared/settings` (the format and an example are in the emulator's section above); it returns `null` only when the app has no settings file or the BUSY Bar did not answer. An app cannot save its settings. Do not put secrets in settings files.

## Code rules

- The runtime is not Node.js and not a browser: no `fs`, `path`, `process`, `document` or `window`. `console`, `fetch` with `Request`/`Response`/`Headers`/`URL`, timers, `localStorage`, `Date`, `JSON` and standard ECMAScript are available.
- `localStorage` persists small values per app, but every `setItem` rewrites the whole store to flash. Keep values small and writes rare; use `@shared/settings` for user-visible settings.
- `src/` is the app and the only folder the build scans. `shared/` holds app-level helpers imported as `@shared/*`. The entry point must stay named `main.ts` or `main.js`.
- TypeScript is strict when the app is written in `.ts`; run `busy-emulator typecheck`. The entry point may be plain JavaScript (`src/main.js`) instead.
- Third-party packages must run in this runtime: no Node built-ins and no DOM. Prefer `@busy-app/busy-lib` and the existing `@shared/*` helpers over adding dependencies.
- Never edit `dist/`; it is generated by `busy-emulator build`.
- Report failures with `console.error` and a stable app prefix, and keep one failed request from stopping timers or input handling.
- Put resources under `src/images`, `src/animations` and `src/sounds` in the formats the bar reads (`.png`/`.image`, `.anim`, `.snd`). Other formats are packaged into `resources/` and cannot be displayed by the bar.
- Keep this file and `README.md` accurate when conventions change.

## Before finishing

Run `busy-emulator typecheck` and `busy-emulator build`, then check:

- [ ] The app quits cleanly when `back` (or the app's quit action) is used: no timer or listener outlives it.
- [ ] No path leaks an interval, timeout or listener; errors do not leave timers running.
- [ ] Memory use is bounded: no unbounded caches, buffers or per-frame copies.
- [ ] Button activation uses `short`, not `press`; holds use `long` and `repeat`.
- [ ] Requests are infrequent and do not pile up; failures back off instead of retrying in a tight loop.
- [ ] Frames send only changed elements and are redrawn only when something visible changes.
- [ ] `src/appmeta/manifest.json` has a valid `id`, `name` and semver `version`, and `api_version` is no higher than needed.

## Design guidelines (BUSY)

Copied from `applications_js/AGENTS.md` in busy-app/busybar-firmware at commit 75d25df8 (added there on 2026-11-12). Follow it for every screen, icon and animation of this app.

Apply these by default. They are recommendations, not hard requirements; if the user asks otherwise, follow the user.

### Principles

BUSY Bar stands on the user's desk while they work. Design for a quick look from the side.

- **Glanceable:** a user who looks at the screen for 1 second understands the main information. Make the key value stand out; details come second.
- **Calm:** the screen does not distract from work. Change, move or flash something only when it is important to the user.
- **Predictable:** the user already knows the controls from other apps. Give each control its standard meaning (see Controls).

### Screens

- **Front (72x16):** the main content. Show what the task needs. Fewer elements make the key value easier to read. Make the key value the largest element. Keep at least a 1 px margin from the edges.
- **Back (160x80):** by default, do not draw on the back screen. BUSY Bar mirrors the front screen there, and this is enough for most apps.
  - Draw your own back screen only when it adds something: extra info, a QR code, longer text, or a separate mechanic, for example a game where the other player must not see the front screen.
  - Keep both screens in sync: the same values and the same state at the same time, unless the app needs them to differ, for example in a game.
- **States:** design only the states the app actually has, for example error, no network or empty. In error and empty states, say what happened and what to do next.
- **Temporary states** such as pause: when the user needs to see where they are to continue, prefer keeping the content visible. Show the state inside the interface, for example with a small icon or label, a color change, or dimmed content with an overlay.
- **Switching:** switch screens and states in one step, with no empty moment in between. When the app shows nothing, BUSY Bar shows its own "Loading..." text.
- **Loading:** if the app waits for data, pick the simplest placeholder that fits:
  - dashes in place of a value, such as `--°` or `$--`;
  - a small loader in place of the content;
  - a skeleton of the layout, when several elements load at once.

  Keep the placeholder in the place of the content it loads, so nothing jumps when the content appears. Use a separate loading screen only when there is no layout to show yet.

### Spacing

- Place related elements close together: an icon and its value, a label and its number.
- Separate unrelated groups with clearly more space than inside a group, at least twice as much.
- Use the same gap for the same kind of relation across the screen.
- Align elements to a shared edge or center line.
- Keep at least 2 px between an icon and text, and at least 1 px between lines, so elements do not touch. These are minimums, not targets: when there is room, give elements more space so the screen does not feel cramped.
- Center the content block vertically on the screen, with equal space above and below. Do not push text to the top edge.
- Keep the same element in the same place on every screen of the app, for example the status label always on the second line.
- Align elements that sit in a row, such as an icon, a value and text, to each other: by their top edges or by their vertical centers. Pick one and use it on every screen of the app.
- A group aligned to the left edge is fine; it does not have to be centered on the screen.

### Controls

- `start`: launch; switch screens or modes. When the app has one main quick action, `start` can trigger it instead. For example, in a tracker app, `start` can add a new entry, such as one more glass of water. Choose by context.
- `ok`: confirm; open.
- `encoder`: move through lists, values and screens.
- `back`: go back; exit.
- Avoid extra actions and button combinations. If the app needs one, describe the behavior of every control in the app description.
- Make every press change something visible.
- When a screen waits for the user to press something, show which control to press, for example a short hint such as "Press start". Do not leave the user guessing.

### Text and color

- Use at most 2 lines of text on the front screen.
- Use short, plain words every user knows: "Connect", "Try again", "25 Dec", "CPU 38%". Do not use jargon or error codes.
- Keep common symbols and units that show what a value is, such as `$`, `%`, `°`.
- Keep a short label or unit that says what a number counts, such as "5 tasks", "3 km" or "CPU 38%". A bare number is hard to understand at a glance.
- For a process in progress, you can use a word with an ellipsis: "Loading...", "Connecting...", "Building...". Use it only when there is no visual loader for that process.
- Scroll text only when it cannot fit otherwise, and scroll slowly.
- For changes and trends, `+` and `-` work, and arrows often read faster: ▲ 2.4% in green, ▼ 1.1% in red. Pick what fits the screen.
- Keep strong contrast between text and background.
- Use color to add character and make items recognizable: brand colors of services, sports teams or currencies are welcome.
- When the screen shows a status color (good / moderate / poor), prefer putting it on one element only, such as the level label or a status symbol. Keep other text white.
- Illustrations, such as a sun, a leaf or a cloud, should keep their natural colors. Prefer not to recolor them to show a status.
- Status symbols, such as a checkmark, a cross, a question mark, an exclamation mark or an arrow, can use status colors.
- Prefer sentence case. Use caps mainly where the Fonts section suggests it.
- When the meaning matters, prefer not to rely on color alone: back it up with a symbol, text or shape.

### Fonts

BUSY Bar has nine fonts. Use them freely: the roles below are starting points, not rules. Experiment and check the result on the device. The back screen notes apply only when the app draws its own back screen; a mirrored front screen is always fine.

- `small` (line height 9): the base font for main text and menus. Reads well and fits two lines on the front screen. Works for informational, technical and decorative text. Back screen: captions, breadcrumbs and small elements; reads better in caps.
- `normal` (line height 11): one-line text, such as timer digits or a heading. Works for informational, technical and decorative text, numbers and timers. Does not fit two lines on the front screen. Back screen: captions and numbers.
- `bold` (line height 11): accent for the main info on screen, clock and timer digits. Back screen: accent text for titles, numbers, pairing codes and timers.
- `large` (line height 13): accented large text on the front screen. Back screen: the main text for body copy and numbers.
- `extra_large` (line height 14): statuses, big short one-line text, the most important number or time. Caps only.
- `condensed` (line height 11): compact digits for timers, PIN codes and numbers. Back screen: fine, but not for accent numbers.
- `superscript` (line height 11): small numbers and time, and raised marks such as `m²`. Back screen: only when needed; on its own it reads poorly.
- `tiny` (line height 6): minor captions only, preferably in caps. Do not use it on the back screen: it reads poorly there.
- `global` (line height 11): text in other languages and non-Latin alphabets. The other fonts cover basic Latin only. It is heavy: use it only for text that needs it, and check that the app runs stably on the device.

Good starting points:

- front screen, one line: `extra_large` in caps, `large` or `normal`;
- front screen, two lines: `small` on both lines, or `small` + `bold`;
- back screen: `large` for main text, `bold` for titles and key numbers, `small` in caps for captions.

Use 2–3 fonts per screen at most, and build hierarchy with clear differences in size and weight.

### Motion

- Animations that stay on screen: slow and calm. Do not flash or blink unless the user's attention is needed.
- One-time animations, such as a celebration, a transition or a game event, can be bold. A good pattern: play the animation as an overlay on the whole screen, with the content underneath strongly dimmed, then return to the content. Do not tone these animations down to look calm.
- Every animation must look smooth and even, with no stutter or pauses between frames. Check it on the device. If it stutters, simplify it: fewer moving elements, shorter paths, evenly timed frames. A simple smooth animation is better than a complex choppy one.
- For a long or complex animation, prepare it as an `.anim` file and play it, instead of redrawing frames from code.

### Pixel shapes

These apply to every icon and graphic, in the app and in the menu.

- Draw circles and round shapes with the midpoint circle algorithm, or by hand with the same result:
  - the shape is identical in all four quadrants;
  - runs of pixels shrink smoothly from the flat top and sides toward the diagonals, for example 3, 2, 1, 1;
  - no single stray pixels and no uneven steps such as 2, 1, 2.
- For a circle 5 px wide or smaller, use a rounded square or a plus shape instead of trying to draw a true circle.
- Draw rays, spokes and similar details as straight lines at 0°, 45° and 90° only, with the same length, evenly spaced around the center, and with a 1 px gap from the body.
- After drawing, check geometric shapes, such as circles, rays and rounded squares, mirrored left to right and top to bottom. Fix any pixel that breaks the symmetry.
- Organic objects, such as a flower, a leaf or a cloud, keep their natural asymmetry and the details that make them recognizable, such as a stem. Do not turn them into geometric patterns.

### App icon: front (8x8)

These rules apply to the app icon in the menu only.

- Always draw both app icons, `src/appmeta/icon_front_8x8.png` and `src/appmeta/icon_back_11x11.png`, even though the format marks them as optional. Without them, BUSY Bar shows a default icon.
- Pick an object that shows what this specific app does, for example a tomato for a Pomodoro timer, a light bulb for smart home control, a cup for a coffee counter. Do not draw a generic shape, such as a plain circle, square or badge.
- Keep the details that make the object recognizable, such as the stem of a tomato, the handle of a cup or the teeth of a gear. Shading adds volume; it must not turn the object into a plain ball or block.
- Draw one real object, or two when the idea needs both: a sun behind a cloud, a house with signal waves, a cup with steam. Use filled silhouettes. No outlines, no text.
- Use a transparent background. Every pixel is fully opaque or fully transparent.
- Use 3–4 real material colors: wood is brown, leaves are green, metal is a cool slate gray. Make the silhouette stand out on a black background; avoid dark base colors.
- Make the icon volumetric, not flat: draw every color in 3 tones of one hue. Light comes from the top-right: highlight on the top and right edges, shadow on the bottom and left, base tone in between.
- Make the tones strongly contrasting: the highlight is much lighter and the shadow much darker than the base. Subtle steps disappear at 8x8 and the icon looks flat.
- At 8x8 every pixel counts. Simplify details instead of dropping them: draw fewer and shorter ones, but keep those that make the object recognizable. If the object still does not fit cleanly, pick a simpler object for the same idea.
- Prefer objects with a compact, solid silhouette that fills most of the 8x8, and show them from the angle where the shape is clearest. For a complex shape, keep the volume simple: one lit side and one shaded side.
- Plan the icon as an 8x8 grid of pixels, row by row, before you draw it. Check each row for merged parts and stray pixels.
- Separate parts that touch with a 1 px gap or a clearly different tone, so they do not merge into one blob.
- Keep shapes clean and proportional: symmetric where the object is symmetric, smooth curves, no stray single pixels.
- Draw the object itself. Do not place it on a background shape such as a circle or square.
- If the icon has a sign on it, such as a letter, `$`, `₿`, `?`, `!` or `%`, keep strong contrast between the sign and the object, so the sign stays readable.

### App icon: back (11x11)

- Use one color, `#888888`, with no shading.
- Draw the same object as the front icon, with fewer details, using the full 11x11.
- Fill solid objects. Draw symbols and thin shapes as lines; draw diagonals as a staircase of 2 px per row, shifted 1 px each row.

### Icons inside the app

- No fixed style. Choose size, colors and detail to fit the space and the visual weight of the screen.
- Match the icon size to the layout:
  - two lines of content: a small icon per line, no taller than the line;
  - one content block with free space: a large, detailed icon up to the full screen height minus margins. Prefer it over a small icon when it fits together with the gaps from the Spacing section.
- Every icon must be readable at its real size on the device:
  - Use a widely known symbol with a simple, clear silhouette.
  - Leave out details smaller than 2 px; they turn into noise.
  - Keep strong contrast between the icon and the background, and between its parts.
  - If the icon has a sign on it, such as a letter, `$`, `?`, `!` or `%`, make the sign contrast strongly with the object.
  - If an icon cannot be read at the available size, use text instead.
- Draw icons and other graphics inside the app with volume by default, not flat: 2–3 tones per color, lighter on the top-right, darker on the bottom-left. Keep a shape flat only when it is too small for the shading to read.
- Keep icons consistent with each other within the app.
- Colors by meaning: blue = info, red = error, yellow = warning, green = success.

### Icon states

Optional patterns for icons inside the app. Skip this section if the app does not show states with icons.

- Keep the same base object in every state.
- **Off or unavailable:** strike the object through or add a `×` badge. Gray alone is not enough.
- **Result:** add a badge in the bottom-right corner, attached to the object with no gap. On the back screen it is `#888888`; on the front screen:
  - error or no connection: red `×`;
  - success: green checkmark;
  - critical: red `!`;
  - warning: yellow `!`.
- **In progress:** add signal arcs on the right of the object.
- **Level:** on the front, change the color of the indicator part only. On the back, change the number of elements: sound 50% = 1 wave, 100% = 2 waves.
- Combine at most 2 objects; the second is smaller, on the right or bottom-right.
