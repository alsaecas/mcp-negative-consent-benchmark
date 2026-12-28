import {readFileSync,writeFileSync} from 'node:fs';
import {validateDataset} from './validate-dataset.js';
const evidence=JSON.parse(readFileSync(new URL('../evidence/factorial.json',import.meta.url),'utf8'));
const validation=validateDataset(evidence);
if(!validation.ok)throw new Error(validation.errors.join('\n'));
const rows=evidence.rows.map(({sdk,clientSdk,schemaZod,fixture,caseId,expectedDecision,replyClass,handlerEntries,effectDelta,toolDefinitionSha256,responseDigest,classifications})=>({sdk,clientSdk,schemaZod,fixture,caseId,expectedDecision,replyClass,handlerEntries,effectDelta,toolDefinitionSha256,responseDigest,classifications}));
writeFileSync(new URL('./data.json',import.meta.url),JSON.stringify({format:evidence.format,rows}));
