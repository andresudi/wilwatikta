# Browser harness testing

Wilwatikta browser evidence uses a fresh deterministic URL for every case.
The query contract is a registered `scenario`, a non-negative safe-integer
`seed`, and `harness=1`. Registered scenarios are `paddies`, `village`,
`market-peak`, `gate`, `petirtaan`, and `full-loop`. Invalid scenario or seed
values resolve to `paddies` and `1365`, and `world.scenarioFallback` reports
that fallback in `state-*.json`.

`render_game_to_text()` is always available as concise read-only state.
Deterministic time mutation is installed only in a development build whose URL
contains `harness=1`; it is absent from the production build and ordinary
development URLs.

## Exact start, act, inspect, and reset loop

1. Start the development server:

   ```bash
   npm run dev -- --host 127.0.0.1
   ```

2. In another terminal, run the repository wrapper from the repository root.
   It executes the installed skill client unchanged while resolving this
   repository's Playwright installation. Use
   `--click-selector "#start-button"` and pass exactly one checked-in action
   JSON:

   ```bash
   node scripts/run-web-game-client.mjs \
     --url 'http://127.0.0.1:5173/?scenario=market-peak&seed=1365&harness=1' \
     --actions-file tests/harness/actions/market-walk.json \
     --click-selector '#start-button' \
     --iterations 3 \
     --pause-ms 250 \
     --screenshot-dir output/web-game/market-peak
   ```

3. Inspect every `output/web-game/market-peak/state-*.json`. Confirm `mode`,
   scenario, numeric player position, expected zone, visible landmarks, crowd
   activity, seed, and fallback state.

4. Inspect `errors-*.json` if one exists. Fix the first reported page or
   console error before investigating later errors, then rerun the same fresh
   URL.

5. Open the newest `shot-*.png` at original resolution. Confirm it is
   non-empty and correctly lit, and that the expected route, landmark, and
   volumetric crowd are visibly present.

6. Reset before the next case by invoking the client again with a fresh
   scenario URL and a new screenshot directory. Do not reuse a page or output
   directory across scenarios.

The four walking bursts live in `tests/harness/actions/`. They use only the
installed client's supported `up`, `left`, and `right` button names, with
empty-frame pauses after movement or turning. Capture `village` and
`full-loop` with an empty short action payload when a movement burst is not
required.
