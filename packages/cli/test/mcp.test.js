import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMcpServer, PROTOCOL_VERSIONS } from '../src/mcp.js';
import { listSkills } from '../src/skills.js';

const server = () => createMcpServer({ skills: listSkills(), version: '9.9.9' });
const call = (s, method, params, id = 1) => s.handle({ jsonrpc: '2.0', id, method, params });

test('initialize answers with the client version when supported, and prompts and resources capabilities', () => {
  const res = call(server(), 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
  assert.equal(res.id, 1);
  assert.equal(res.result.protocolVersion, '2025-06-18');
  assert.deepEqual(res.result.serverInfo, { name: 'musyskills', version: '9.9.9' });
  assert.ok(res.result.capabilities.prompts);
  assert.ok(res.result.capabilities.resources);
});

test('initialize falls back to the newest version it supports', () => {
  const res = call(server(), 'initialize', { protocolVersion: '1999-01-01', capabilities: {} });
  assert.equal(res.result.protocolVersion, PROTOCOL_VERSIONS[0]);
});

test('notifications get no reply, ping gets an empty result', () => {
  const s = server();
  assert.equal(s.handle({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
  assert.deepEqual(call(s, 'ping').result, {});
});

test('prompts/list has one prompt per skill, with its argument hint', () => {
  const { prompts } = call(server(), 'prompts/list').result;
  assert.equal(prompts.length, listSkills().length);
  const pr = prompts.find((p) => p.name === 'pr-draft');
  assert.match(pr.description, /pull request/);
  assert.equal(pr.arguments[0].name, 'input');
  assert.equal(pr.arguments[0].required, false);
});

test('prompts/get returns the skill text without front matter, the user input, and reference files', () => {
  const res = call(server(), 'prompts/get', { name: 'security-check', arguments: { input: 'repo' } });
  const [first, ...rest] = res.result.messages;
  assert.equal(first.role, 'user');
  assert.match(first.content.text, /^# security-check/m);
  assert.doesNotMatch(first.content.text, /^---$/m);
  assert.match(first.content.text, /User input: repo/);
  const ref = rest.find((m) => m.content.type === 'resource');
  assert.equal(ref.content.resource.uri, 'musyskills://skills/security-check/REFERENCE.md');
  assert.match(ref.content.resource.text, /## Sources/);
});

test('prompts/get with an unknown name is an invalid-params error', () => {
  const res = call(server(), 'prompts/get', { name: 'nope' });
  assert.equal(res.error.code, -32602);
});

test('resources/list and resources/read serve every skill file', () => {
  const s = server();
  const { resources } = call(s, 'resources/list').result;
  const uri = 'musyskills://skills/pr-draft/SKILL.md';
  assert.ok(resources.some((r) => r.uri === uri && r.mimeType === 'text/markdown'));
  const { contents } = call(s, 'resources/read', { uri }).result;
  assert.match(contents[0].text, /name: pr-draft/);
  assert.equal(call(s, 'resources/read', { uri: 'musyskills://skills/pr-draft/../../etc/passwd' }).error.code, -32602);
});

test('an unknown method is method-not-found; a bad message is an invalid request', () => {
  const s = server();
  assert.equal(call(s, 'tools/call').error.code, -32601);
  assert.equal(s.handle({ id: 3 }).error.code, -32600);
});

test('musyskills mcp speaks newline-delimited JSON-RPC over stdio', async () => {
  const bin = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'musyskills.js');
  const child = spawn(process.execPath, [bin, 'mcp'], { stdio: ['pipe', 'pipe', 'pipe'] });
  const replies = [];
  let buffer = '';
  const done = new Promise((resolve) => {
    child.stdout.on('data', (chunk) => {
      buffer += chunk;
      let i;
      while ((i = buffer.indexOf('\n')) >= 0) {
        replies.push(JSON.parse(buffer.slice(0, i)));
        buffer = buffer.slice(i + 1);
        if (replies.length === 3) resolve();
      }
    });
  });
  const send = (m) => child.stdin.write(JSON.stringify(m) + '\n');
  send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {} } });
  send({ jsonrpc: '2.0', method: 'notifications/initialized' });
  child.stdin.write('not json\n');
  send({ jsonrpc: '2.0', id: 2, method: 'prompts/list' });
  await done;
  child.kill();
  assert.equal(replies[0].id, 1);
  assert.equal(replies[1].error.code, -32700);
  assert.ok(replies[2].result.prompts.length > 0);
});
