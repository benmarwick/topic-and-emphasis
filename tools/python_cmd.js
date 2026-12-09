// The command that runs Python 3 here, for the tests that call Python scripts.
// python3 first. On Windows it may be missing, or be the Microsoft Store stub (exit 9009), so then py and python.
const { spawnSync } = require('child_process');
const works = c => { const r = spawnSync(c, ['-c', 'import sys; assert sys.version_info[0] == 3'], { encoding: 'utf8' }); return !r.error && r.status === 0; };
module.exports = ['python3', 'py', 'python'].find(works) || 'python3';
