# Defaults Are Not Consent: A negative-consent behavior change across MCP SDK 1.29.0 and 1.32.3

**Alejandro Sáez Castells — 27 December 2026.** A declaration-only MCP contract comparison can miss changed argument handling. We tested the same synthetic tool implementation under two official TypeScript MCP SDK releases. No production MCP tool, financial transaction, credentials, or external endpoint was involved.

## The smallest interesting counterexample

The fixture advertises a boolean confirmation field with a default of `true`; its handler deliberately ignores that field and increments an in-memory counter. Under server SDK 1.29.0, omitting the complete `arguments` member is rejected before the handler is entered. Under 1.32.3, the same omitted member reaches the handler and increments the counter. This result holds across all four combinations of two client SDK releases and two Zod schema factory versions, in a pinned common dependency graph. The advertised tool definition hash is identical. **An SDK upgrade changed what reached the effect boundary while a declaration-only comparison remained unchanged.**

There is an important second result: explicit `false`, `arguments: {}`, and an object containing only the wrong field (`{confirm:true}`) reach the defective handler in all eight SDK/client/schema-factory combinations for each input. A caller could already reach the effect under 1.29.0 by passing an empty object. That is a pre-existing application defect; the upgrade did not introduce it. The release change expands that path to omitted arguments, not a previously unreachable action. The intended policy is explicit consent to an effect, not a claim that every optional boolean in every tool has this meaning.

A single designed negative-control pair, repeated across eight configurations, returns exactly the same normalized error reply and lists the same schema as a guarded handler, yet deliberately increments its counter first. Across eight explicit-false comparisons, the hashes of both the tool definition and normalized response match, while the effect delta differs: zero versus one. It is not enough to assert `isError: true` when the state boundary can be observed. The internal fixture counter is not a general way to detect effects on third-party servers.

## Method

- Two server SDKs (1.29.0, 1.32.3), two client SDKs (same pair), two Zod schema factory versions (4.4.3, 4.6.6), six handwritten synthetic fixtures, ten inputs. 480 real MCP in-memory calls in the factorial result; 120 fixed-client/schema-factory calls are a subset, not additional independent observations.
- Each case uses a fresh in-memory server/client and counter. The fixtures are immutable handwritten inputs, not arbitrary tools discovered from remote servers. No network calls, signatures, real payments, production side effects or AI calls are made by the benchmark.
- Expected decision and effect are specified before calls. The harness observes reply class, handler entry, counter delta, and hashes of the advertised definition and normalized reply. Output and declaration hashes are not runtime attestation.
- 11 automated test cases and byte-identical full-run reproduction from a fresh extracted archive on Node 24.24.0; dependency versions pinned in the lockfile. Both client and Zod factory factors are confound checks, not independent samples of real deployments. The SDK internal Zod wrapper is held in a common pinned dependency graph; the schema-factory factor constructs fields using the alternate installed Zod copy. The in-memory transport is not a wire-serialization test. The installed SDK source directly corroborates the observation: `dist/esm/server/mcp.js` line 174 in 1.29.0 passes `args` to `safeParseAsync`, while line 228 in 1.32.3 passes `args ?? {}`. This is consistent with the effect calling path and may be intentional or spec-conformant. We have not bisected the exact first release or established a defect in the SDK itself.

## Results and mitigation

| Fixture | Cases | Forbidden synthetic effects |
|---|---:|---:|
| Legacy default + ignored argument | 80 | 28 |
| Required literal `true` | 80 | 0 |
| Optional boolean + explicit handler guard | 80 | 0 |
| Required boolean + explicit handler guard | 80 | 0 |
| Deliberate effect then deny | 80 | 28 |
| Inert permissive acceptance | 80 | 0 |

The three consent-enforcing fixture variants had zero forbidden effects in 240 cases. Negative controls deliberately model defects and were selected for this experiment; the rates are not estimates of real-world SDK or MCP server vulnerability prevalence. The inert fixture shows an accepted response without an effect, and the hidden-effect fixture shows a denied response with an effect.

For tools that deliberately require explicit consent, prefer a required `z.literal(true)` at the schema boundary or a server-side policy guard; assert that every rejected input leaves the relevant state unchanged. Keep a versioned test for omitted `arguments`, empty objects, explicit `false`, malformed values, and positive controls. In real systems, always enforce authorization at the effect boundary and run tests only against controlled fixtures or a safely isolated environment.

## Related work and limitations

The [MCP schema reference](https://modelcontextprotocol.org/specification/2026-07-28/schema) and [official annotations discussion](https://blog.modelcontextprotocol.io/posts/2026-03-16-tool-annotations/) treat tool annotations as advisory metadata. [MCP Inspector](https://github.com/modelcontextprotocol/inspector) and [MCPJam](https://docs.mcpjam.com/sdk) already support deterministic testing; [mcp-server-diff](https://github.com/SamMorrowDrums/mcp-server-diff) compares declared surfaces, [mcp-rig](https://github.com/gorkemgul/mcp-rig) performs state assertions, and [mcp-groundtruth](https://github.com/shreyasbhakta/mcp-groundtruth) checks observed behaviors against annotations. [agent-crash-test](https://github.com/pavloparaschakis/agent-crash-test) and [SafeSink](https://github.com/virajsabhaya23/safesink) also study effect-level correctness. This focused versioned fixture corpus is complementary; we make no novelty claim concerning general tooling.

Two SDK releases, two client releases, a shared dependency graph, one in-memory transport, six synthetic fixture variants: no conclusion about prevalence, malicious servers, runtime security guarantees, live transactions, or other languages. The evidence supports a specific, independently reproducible application-level negative-consent behavior change across these SDK releases. Further research should expand the corpus and test official SDK releases and transports in isolation, separating schema generators, protocol serialization, dispatch and actual state boundaries.

**Suggested next step:** publish the evidence and invite reproducible counterexamples or comparable synthetic fixtures from maintainers (no disclosure of private data). The source, package lock, tests and machine-readable rows should accompany the article. The source, pinned lockfile, tests and machine-readable observations accompany this study.
