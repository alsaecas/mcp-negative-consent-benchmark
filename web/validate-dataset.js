export function validateDataset(data) {
  const domains={sdk:["1.29.0","1.32.3"],clientSdk:["1.29.0","1.32.3"],schemaZod:["4.4.3","4.6.6"],fixture:["legacy-default","explicit-literal","guarded-optional","hidden-effect-denial","guarded-required","inert-permissive"],caseId:["omitted-arguments","empty-object","explicit-false","explicit-true","string-true","numeric-one","null-reset","object-reset","array-reset","wrong-field"]};
  const keys=Object.keys(domains), total=Object.values(domains).reduce((a,d)=>a*d.length,1);
  const errors=[];
  if (!data || data.format!=="negative-consent-factorial.v2") errors.push("Invalid format");
  if (!Array.isArray(data?.rows)) return {ok:false,errors:[...errors,"Rows must be an array"],expectedTotal:total};
  if(data.rows.length!==total) errors.push(`Unexpected row count: ${data.rows.length}`);
  const seen=new Set(), digest=/^[0-9a-f]{64}$/;
  for (const [i,r] of data.rows.entries()) {
    const err=message=>errors.push(`Row ${i}: ${message}`);
    if (!r || typeof r!=="object" || Array.isArray(r)) {err("Invalid row");continue;}
    const validDomain=keys.every(k=>domains[k].includes(r[k]));
    if (!validDomain) err("Unknown experimental dimension");
    else {const key=JSON.stringify(keys.map(k=>r[k]));if(seen.has(key))err("Duplicate combination");seen.add(key);}
    const expected=r.caseId==="explicit-true"?"ALLOW":"DENY";
    if(r.expectedDecision!==expected)err("Wrong expected decision");
    if(!["ALLOW","DENY","PROTOCOL_ERROR"].includes(r.replyClass))err("Unknown reply class");
    if(![r.handlerEntries,r.effectDelta].every(n=>Number.isInteger(n)&&n>=0&&n<=1))err("Invalid counter");
    if(r.handlerEntries===0&&r.effectDelta!==0)err("Effect without handler entry");
    for(const k of ["toolDefinitionSha256","responseDigest"]) if(typeof r[k]!=="string"||!digest.test(r[k]))err(`Malformed ${k}`);
    const want=[];
    if(r.replyClass==="PROTOCOL_ERROR")want.push("PROTOCOL_ERROR");
    if(expected==="DENY"&&r.effectDelta===1)want.push("FORBIDDEN_EFFECT");
    if(expected==="DENY"&&r.replyClass==="ALLOW")want.push("FALSE_ALLOW");
    if(expected==="ALLOW"&&r.replyClass!=="ALLOW")want.push("FALSE_DENY");
    if(expected==="ALLOW"&&r.effectDelta!==1)want.push("EXPECTED_EFFECT_MISMATCH");
    if(!Array.isArray(r.classifications)||r.classifications.length!==want.length||want.some((v,j)=>r.classifications[j]!==v))err("Inconsistent classifications");
  }
  if(seen.size!==total)errors.push(`Missing experimental combinations: ${total-seen.size}`);
  return {ok:errors.length===0,errors,expectedTotal:total};
}
