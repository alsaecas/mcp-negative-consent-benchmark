# Defaults Are Not Consent — MCP negative-consent migration benchmark

A reproducible, synthetic research artifact by Alejandro Sáez Castells. It is not a scanner, sandbox, permission engine, or guarantee of production safety. It never connects to real MCP servers, wallets, databases or external APIs. All effects are in-memory increments on synthetic fixture counters.

**[Explore the live evidence matrix](https://mcp-negative-consent-benchmark.vercel.app)** — filter all 480 observations, inspect effect deltas and compare SDK versions.

## Reproduce

- Node.js 24.24.0, pnpm 11.5.1; the committed candidate lockfile pins official TypeScript MCP SDK 1.29.0 and 1.32.3. `hono` is pinned to 4.13.26 to hold a shared transitive dependency common. No install scripts are run.
- `pnpm install --frozen-lockfile --ignore-scripts` (requires access to npm for the initial install; use `--offline` after caching dependencies).
- `pnpm test` — benchmark tests (including the complete factorial control) and explorer integrity regression tests.
- `node web/build-data.mjs` — rebuild the projected web dataset. The shared validator checks the complete factorial combinations, field shapes and internal classification consistency before writing or rendering. It does not authenticate evidence or recompute digests.
- `node src/factorial.mjs > results.json` — 480 actual in-memory MCP calls, not simulated return values. Once dependencies are installed, there is no network or AI requirement.
- `cmp results.json evidence/factorial.json` — byte-identical result on the verified repeat with Node 24.24.0.

The 480 rows are two server SDK versions × two client SDK versions × two Zod *schema factory* versions × six fixture implementations × ten input shapes. Both SDKs are loaded in a common pinned dependency graph; the schema-factory comparison does not imply the complete SDK internal Zod dependency tree was varied. The fixed client/Zod subset is `evidence/results.json` (120 rows). Each case creates a new fixture and linked MCP in-memory transport, discovers the tool, records a normalized definition hash, calls it, and independently measures handler entries and effect count. No production authorization or raw real user data is used. The in-memory transport does not exercise wire serialization; the internal fixture counter is not a general third-party observer. Reply digest compares a normalized response class and first synthetic text, not every wire byte. Both hashed input objects are included with the digest in each row; hashes use sorted object keys, ordered arrays and JSON.stringify, not an asserted standard canonicalization. We assert actual installed versions and no protocol errors. Protocol errors are distinct from an `isError` response. The expectation oracle is the explicit test input policy, not the SDK's behavior.

## Findings

| Condition | Observed on this fixture only |
|---|---|
| `reset: z.boolean().default(true)` and a handler that ignores `reset`; omitted `arguments` | SDK 1.29.0: all 4 client/Zod combinations reject, 0 effects; SDK 1.32.3: all 4 accept, enter handler and record 1 effect each, same advertised definition SHA-256 |
| Explicit `reset:false`, empty object or wrong field, legacy handler | 8/8 combinations for each input accept and record 1 effect; **pre-existing application bug**, not newly introduced by the upgrade |
| Same optional boolean schema, same normalized denial reply, deliberate hidden-effect negative control vs guarded fixture | 8/8 false-input comparisons have identical definition and reply digest but guarded 0 vs negative control 1 effect |
| Required literal, required boolean + guard, optional boolean + guard | 240 rows, 0 forbidden effects and 0 decision/effect mismatches |
| Inert permissive control | 28 false-allow reply rows with 0 forbidden effects; acceptance does not prove a side effect |

Across the two deliberately defective effectful fixtures, 56 of 160 negative/positive mixed fixture rows have forbidden synthetic effects (28 each). This is **not prevalence across the MCP ecosystem**. These fixtures were chosen to test the oracle; no real service was reset or payment made. No assertion claims live Testnet or a production guarantee. No claim is made that the SDK behavior change is unintended. `./reproduce.sh` runs the offline cached install, tests and two byte comparisons. `evidence/factorial.json` contains each row: SDK, client, schema factory, fixture, exact case ID linked to source, expected decision, response class, handler entry, effects, definition hash, response digest, and classifications.

See [the full study](docs/STUDY.md) and [the installed source comparison](evidence/sdk-source-check.md).

![Defaults Are Not Consent: synthetic MCP benchmark; same definition hash, different effects across SDK versions](publication-figure.png)

The repository is for inspection and reproduction of the study. A reuse license has not yet been selected.
