# Architecture

The entry `index.js` imports `Root.tsx`. The registered interactive component is `com.yichuanhuang.bilibilivega.main`. A single React Native tree owns the active route, current account, preferences, library cursor and screen focus. The default language is Simplified Chinese. A saved manual choice or the explicit TV locale option takes precedence.

## Data and playback

- `api.ts` validates response envelopes and converts unknown fields to typed items and media tracks. Session verification uses the native cookie store. Signed reads reuse the upstream WBI implementation. `libraryApi.ts` handles cursor and page navigation. `preferences.ts` serializes local writes per key. The account scope separates search and playback history.
- `Library.tsx` retains one page in the route cache. Search and page effects abort on navigation. Stable card IDs restore focus when ordering changes. The grid renders at most two rows per page.
- `Player.tsx` owns one native player and an optional adaptive or progressive engine. It aborts pending requests, detaches listeners, releases the engine and deinitializes media on exit. New initialization waits for the previous release. A room, cast or part change replaces the player. Backgrounding unmounts playback. Returning to an active live room requests a fresh stream. A VOD or paused session waits for confirmation.
- `src/media/adaptive.ts` checks device codec support, chooses DASH tracks and builds a local MPD. Shaka and the six Amazon polyfills are local build inputs. The player adapter specifies the API used by the app. `progressive.ts` reads bounded ranges for local MP4 casting and caps each pending track queue.
- `liveRecovery.ts` tracks requested quality, API quality and failed hosts separately. It retries with fresh URLs, lowers the target temporarily and waits for stable playback before probing the preferred quality. A manual choice starts a new recovery cycle. The reported quality number comes from the service. Only a measured dimension or statistic is presented as a device observation.
- `playbackExtras.ts` owns subtitles, comment windows, preview sprites and optional segment lookup. `Overlay.tsx` draws the visible comments. The chat sidebar and danmaku share one room subscription. Closing the last consumer cancels the socket, heartbeat, retry and batch timers.
- The cast receiver uses native C++ for sockets and a typed TurboModule. `cast/` handles discovery, SOAP, NVA frames and session ownership. Stop clears peers, advertisements and pending progress. The receiver can remain active in the foreground independently of playback.

## Build and testing

The Docker check service mounts sources read-only and installs the lockfile in its own volume. The build service copies sources into a fresh temporary tree for each target. VPT validates and unpacks the result. The verifier checks the normalized manifest, app ID, build metadata, Hermes bytecode, native ELF header, licenses and every SHA-384 entry. A successful package and its external SHA-256 go to `dist/`.

The test loader uses Babel for both the JavaScript baseline and TypeScript modules. It substitutes platform APIs at the boundary. React tests exercise the actual component tree with synthetic input. The project uses strict TypeScript. `tools/check-types.cjs` runs full `tsc --noEmit` and allows only exact pre-existing third-party declaration diagnostics. Raw TypeScript currently reports 44 such diagnostics. Full builds resolve generated player dependencies with Metro.

## Source boundaries

The MIT-licensed Vega port is the application base. The original English and Spanish dictionaries remain JavaScript. Other JavaScript files cover the Vega bootstrap, build configurations, tests and the unused legacy browser key helper. The generated C++ bindings remain under `native/generated`. See [third-party notices](THIRD_PARTY_NOTICES.md) and [verification](docs/verification.md).

Behavior references include [NeoBV v0.5.3](https://github.com/b1ackmarket/NeoBV/tree/v0.5.3) for preview, speed and fallback, and [bili-webos v2.9.0](https://github.com/asdf17128/bili-webos/tree/v2.9.0) for playback health, progress and repeated messages. The implementation uses Vega APIs and its own TV controls.
