# Local source corroboration

Published package versions (npm registry): [@modelcontextprotocol/sdk 1.29.0](https://www.npmjs.com/package/@modelcontextprotocol/sdk/v/1.29.0) and [1.32.3](https://www.npmjs.com/package/@modelcontextprotocol/sdk/v/1.32.3). The lockfile pins resolved dependencies; the runner explicitly asserts installed name/version for both aliases and both Zod schema factories.

The installed `dist/esm/server/mcp.js` source has the following difference in `validateToolInput`:
- 1.29.0 line 174: `const parseResult = await safeParseAsync(schemaToParse, args);` — SHA-256 of installed source: `a5caaddfa0f6aadea64604aa57136bab6540298b846bbe861a80bf7392ae5aad`.
- 1.32.3 line 228: `const parseResult = await safeParseAsync(schemaToParse, args ?? {});` — SHA-256: `ff9037a1f78433963c41af740f02b5f493e980ae24ac7259dbbb338ea78bc257`.

This change is consistent with the controlled observation that an omitted object now receives defaults in the selected fixture. It may be intentional or specification-compatible. We have not bisected or established a library defect. The unsafe application habit is to treat consent as a default and ignore the resulting argument. The same application already accepts an empty object, wrong field or `false` on both tested SDK releases. No wire-level test is claimed.
