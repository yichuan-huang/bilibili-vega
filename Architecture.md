# Architecture

The entry `index.js` imports `Root.tsx`. The registered interactive component is `com.yichuanhuang.bilibilivega.main`. A single React Native tree owns the active route, current account, preferences, library cursor and screen focus. The default language is Simplified Chinese. A saved manual choice or the explicit TV locale option takes precedence.

## Library and session

- `api.ts` validates response envelopes and converts unknown fields to typed items and media tracks. Session verification uses the native cookie store. Signed reads reuse the upstream WBI implementation. `libraryApi.ts` handles cursor and page navigation. `preferences.ts` serializes list updates per key. The account scope separates search and playback history.
- `Library.tsx` retains one page in the route cache. Search and page effects abort on navigation. Stable card IDs restore focus when ordering changes. A held OK opens the card menu on release, so its first button cannot receive the original press. The grid renders at most two rows per page. Opening a cached Continue Watching card rechecks progress by account and part.
- `api.ts` reuses the public episode fields of one season for up to two minutes. Large directories bypass this cache. A late or canceled response cannot refill it after an account change, memory warning or Home. Playback requests still verify access and fetch fresh media addresses.

## Playback lifetime

- `Player.tsx` owns one native player and an optional adaptive or progressive engine. On ordinary exit it aborts pending requests, detaches listeners and releases both players. `src/media/lifetime.ts` serializes native initialization and release across source changes. On Home the background callback detaches an active surface, pauses playback, clears the source and calls `deinitializeSync` on the native owner. This also covers a pending initialization or an adapter that is already closing. Later cleanup skips that native handle. See [Vega background resource reclamation](https://developer.amazon.com/docs/vega/2.0/acr-summary-report).
- `Root.tsx` then uses the latest event samples to save a single account-scoped return record through `src/media/resume.ts`. A cold launch consumes it after session verification. An explicit link or active cast takes precedence. Cold live recovery expires after 30 minutes, video recovery after 24 hours. The record excludes cast sessions, media addresses and queues. An active live room reconnects. VOD and paused live playback wait for confirmation.
- `src/media/adaptive.ts` checks device codec support, chooses DASH tracks and builds a local MPD. Shaka and the six Amazon polyfills are local build inputs. Adaptive loads share a single disposal promise and ignore callbacks after release. Live playlist requests get up to two five-second attempts within a twelve-second per-line watchdog. Local HLS casts allow slow segments to finish within a separate bounded retry window.

## Progressive MP4

- `progressive.ts` reads HTTP MP4 casts in 256 KiB ranges. The blob URL setter consumes the Vega media source registry entry. Cleanup detaches the source buffers and revokes the URL. The reader caps queued segments by bytes and count.
- For normal playback and isolated jumps the MP4 reader targets ten seconds ahead. A second seek within ten seconds can reduce this window to six through ten seconds, estimated from a 10 MiB budget and average source rate. This estimate excludes fragment boundaries, decoded pictures and queues. The full window returns ten seconds after the last seek. Unknown rates keep the full window.
- `progressiveSeek.ts` waits for 350 ms of quiet after a sender position change. The local remote can seek immediately. If the native decoder is busy, only the latest target waits, for up to eight seconds. Replacing, suspending or closing the player cancels pending work. This guard applies to local HTTP MP4 playback.
- A seek can reuse buffered data only if the target falls inside the last continuous range of every track. A preceding range can end at a gap. Even 67 ms before the first video frame can leave Vega waiting on a seek. The 100 ms tolerance applies only to estimating read-ahead.
- On a miss the reader cancels the request, waits for both source buffers and rechecks the latest target. It removes both tails, including any range crossing the target. This prevents buffered audio alone from blocking video reads. It discards partial fragments, realigns the tracks at a random access point and releases samples even when moving backwards.
- After 32 discontinuities in one HTTP MP4 session, the next miss replaces the native decoder and its video surface. The threshold comes from [repeated simulator seeks](docs/verification.md#native-delay-during-a-longer-seek-session). Continuous playback and in-buffer seeks keep the same decoder. The player preserves the latest requested position and pause state while the old decoder closes. It invalidates the previous surface handle before mounting the new view so either the decoder or the view can initialize first.

## Live playback and controls

- `liveRecovery.ts` tracks requested quality, API quality and failed hosts separately. A 35-second startup window covers fresh URLs, alternate lines and HLS format fallback. Active playback samples progress and buffering once per second. Ten seconds without movement or at least nine waits in sixteen observations trigger recovery. Pausing clears the observation window. A manual quality change starts a new recovery cycle.
- A temporarily lower stream keeps playing while the app checks the preferred tier after 45 stable seconds. A refused or failed probe doubles the interval up to five minutes. A confirmed upgrade reuses that response. Chat end notifications and periodic room checks can stop a feed that still advances after broadcast end. A failed status check leaves the player alone.
- Player controls use the latest playhead and buffer sample from media events. A hidden live clock advances without rendering the full player each second. `src/media/statistics.ts` keeps the highest valid observed drop count per decoder and combines completed intervals. Source frame rate and bandwidth are declared values. Missing measurements stay unknown.
- `playbackExtras.ts` owns subtitles, comment windows, preview sprites and optional segment lookup. It requests chapter and track metadata when a user opens controls, or at startup for saved subtitles or active danmaku masks. `Overlay.tsx` draws the visible comments. The chat sidebar and danmaku share one room subscription. Closing the last consumer cancels the socket, heartbeat, retry and batch timers.

## Cast and replay

- The cast receiver uses native C++ for sockets and a typed TurboModule. `cast/` handles discovery, SOAP, NVA frames and session ownership. A transport Stop clears the media key, position, duration and duplicate-start guard. The receiver can remain active in the foreground. Closing the receiver additionally releases peers and stops advertising.
- At the end of the last VOD part, the player either repeats, opens the next item or keeps an idle end screen. In the last case the media effect releases its decoder. Late clock and pause events cannot overwrite completion. The sender may still replay the loaded URI. A post-completion seek prepares the requested time, and Play can arrive before the new decoder. A new source applies the selected speed at metadata load. The temporary OK hold owns the rate only until release or loss of focus.

## Build and testing

The Docker check service mounts sources read-only and installs the lockfile in its own volume. The build service copies sources into a fresh temporary tree for each target. VPT validates and unpacks the result. The verifier checks the normalized manifest, app ID, build metadata, Hermes bytecode, native ELF header, licenses and every SHA-384 entry. A successful package and its external SHA-256 go to `dist/`.

The test loader uses Babel for both the JavaScript baseline and TypeScript modules. It substitutes platform APIs at the boundary. React tests exercise the actual component tree with synthetic input. The project uses strict TypeScript. `tools/check-types.cjs` runs full `tsc --noEmit` and allows only exact pre-existing third-party declaration diagnostics. Raw TypeScript currently reports 44 such diagnostics. Full builds resolve generated player dependencies with Metro.

## Source boundaries

The MIT-licensed Vega port is the application base. The original English and Spanish dictionaries remain JavaScript. Other JavaScript files cover the Vega bootstrap, build configurations, tests and the unused legacy browser key helper. The generated C++ bindings remain under `native/generated`. See [third-party notices](THIRD_PARTY_NOTICES.md) and [verification](docs/verification.md).

Behavior references include [NeoBV v0.5.3](https://github.com/b1ackmarket/NeoBV/tree/v0.5.3) for preview, speed and fallback, and [bili-webos v2.9.0](https://github.com/asdf17128/bili-webos/tree/v2.9.0) for playback health, progress and repeated messages. The implementation uses Vega APIs and its own TV controls.
