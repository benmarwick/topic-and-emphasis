/* Reads one JSON request on standard input and writes one JSON answer on standard output. Used by the Python package when it runs the bundle with Node.js. */
'use strict';
const TE = require('./topic-emphasis.bundle.js');
let s = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', d => { s += d; });
process.stdin.on('end', () => {
  try {
    const q = JSON.parse(s);
    const out = q.op === 'schema' ? { fields: TE.fields, datapackage: TE.datapackage(q.options || {}), version: TE.version } : TE.batch(q.docs, q.options || {});
    process.stdout.write(JSON.stringify(out));
  } catch (e) { process.stderr.write(String(e && e.stack || e)); process.exit(1); }
});
