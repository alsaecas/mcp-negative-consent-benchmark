import { runBenchmark } from './benchmark.mjs';
const report=await runBenchmark();
console.log(JSON.stringify(report,null,2));
