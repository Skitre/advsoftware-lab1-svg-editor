import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('part 2 demo counts the full subtree and keeps queries out of undo history', () => {
  const tsx = fileURLToPath(import.meta.resolve('tsx/cli'));
  const result = spawnSync(process.execPath, [tsx, 'src/main.ts', '--config', 'examples/part2/plugins.config.json'], {
    input: readFileSync('examples/part2/demo.commands'), encoding: 'utf8',
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');

  const lines = result.stdout.split(/\r?\n/);
  assert.deepEqual(lines.filter(line => /^\d+$/.test(line)), ['4', '1', '4']);
  assert.ok(lines.includes('rect: 1  text: 1  (total 2, containers 2)'));
  const starred = lines.filter(line => line.endsWith(' *'));
  assert.equal(starred.length, 2);
  assert.match(starred[0]!, /^svg /);
  assert.match(starred[1]!, /rect#n1-rect .*fill=#b45309 \*/);
  assert.equal(lines.filter(line => line.includes('rect#n1-rect') && line.endsWith('fill=#2459b3')).length, 2);
});
