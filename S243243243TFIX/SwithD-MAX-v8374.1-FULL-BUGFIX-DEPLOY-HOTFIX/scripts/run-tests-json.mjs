import fs from 'node:fs';
import path from 'node:path';
const out=path.resolve('.swith','test-results.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
process.env.SWITH_TEST_JSON=out;
await import('../tests/run.js');
