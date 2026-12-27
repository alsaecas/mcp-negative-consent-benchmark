import {readFileSync,writeFileSync} from 'node:fs';
const evidence=JSON.parse(readFileSync(new URL('../evidence/factorial.json',import.meta.url),'utf8'));
if(evidence.rows.length!==480)throw new Error('Unexpected dataset size');
const rows=evidence.rows.map(({sdk,clientSdk,schemaZod,fixture,caseId,expectedDecision,replyClass,handlerEntries,effectDelta,toolDefinitionSha256,responseDigest,classifications})=>({sdk,clientSdk,schemaZod,fixture,caseId,expectedDecision,replyClass,handlerEntries,effectDelta,toolDefinitionSha256,responseDigest,classifications}));
writeFileSync(new URL('./data.json',import.meta.url),JSON.stringify({format:evidence.format,rows}));
