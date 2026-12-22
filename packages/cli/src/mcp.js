// A Model Context Protocol server over stdio, with no dependencies. It serves
// every skill as an MCP prompt, and every skill file as a resource, so MCP
// clients without a skills folder can still use the skills.
//
// Transport: newline-delimited JSON-RPC 2.0 on stdin and stdout. Nothing else
// may be written to stdout.
import { createInterface } from 'node:readline';
import { readSkillFiles } from './skills.js';

/** Protocol versions this server speaks, newest first. */
export const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

const SCHEME = 'musyskills://skills/';

class RpcError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

/** The text after a skill's front matter. */
function body(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  const match = /^---\n[\s\S]*?\n---\n?/.exec(normalized);
  return (match ? normalized.slice(match[0].length) : normalized).trim();
}

/**
 * @param {{ skills: { name: string, description: string, path: string }[], version: string }} options
 * @returns {{ handle(message: any): any }} handle returns the reply, or null for notifications.
 */
export function createMcpServer({ skills, version }) {
  const byName = new Map(skills.map((s) => [s.name, s]));
  const filesOf = (skill) => readSkillFiles(skill.path);
  const hintOf = (skill) => /^argument-hint:\s*(.*)$/m.exec(filesOf(skill)['SKILL.md'] ?? '')?.[1]?.trim();

  const methods = {
    initialize(params = {}) {
      const asked = params.protocolVersion;
      return {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { prompts: { listChanged: false }, resources: { listChanged: false, subscribe: false } },
        serverInfo: { name: 'musyskills', version },
        instructions:
          'Each prompt is a Musyskills skill: a workflow with pre-flight checks, steps, and rules. Follow the prompt text as written, and read the attached reference files when it says to.',
      };
    },
    ping: () => ({}),
    'prompts/list': () => ({
      prompts: skills.map((s) => ({
        name: s.name,
        description: s.description,
        arguments: [{ name: 'input', description: hintOf(s) || 'What to work on', required: false }],
      })),
    }),
    'prompts/get'(params = {}) {
      const skill = byName.get(params.name);
      if (!skill) throw new RpcError(-32602, `Unknown prompt: ${params.name}`);
      const files = filesOf(skill);
      const input = params.arguments?.input;
      const messages = [
        {
          role: 'user',
          content: { type: 'text', text: body(files['SKILL.md']) + (input ? `\n\nUser input: ${input}` : '') },
        },
      ];
      for (const [file, text] of Object.entries(files)) {
        if (file === 'SKILL.md') continue;
        messages.push({
          role: 'user',
          content: { type: 'resource', resource: { uri: `${SCHEME}${skill.name}/${file}`, mimeType: 'text/markdown', text } },
        });
      }
      return { description: skill.description, messages };
    },
    'resources/list': () => ({
      resources: skills.flatMap((s) =>
        Object.keys(filesOf(s)).map((file) => ({
          uri: `${SCHEME}${s.name}/${file}`,
          name: `${s.name}/${file}`,
          mimeType: 'text/markdown',
        })),
      ),
    }),
    'resources/templates/list': () => ({ resourceTemplates: [] }),
    'resources/read'(params = {}) {
      const uri = String(params.uri ?? '');
      const rest = uri.startsWith(SCHEME) ? uri.slice(SCHEME.length) : '';
      const slash = rest.indexOf('/');
      const skill = byName.get(rest.slice(0, slash));
      const file = rest.slice(slash + 1);
      const text = skill && slash > 0 ? filesOf(skill)[file] : undefined;
      if (text === undefined) throw new RpcError(-32602, `Unknown resource: ${uri}`);
      return { contents: [{ uri, mimeType: 'text/markdown', text }] };
    },
  };

  function handle(message) {
    if (Array.isArray(message)) {
      const replies = message.map(handle).filter(Boolean);
      return replies.length ? replies : null;
    }
    const isRequest = message && typeof message === 'object' && 'id' in message;
    if (!message || typeof message !== 'object' || typeof message.method !== 'string') {
      return isRequest || !message ? { jsonrpc: '2.0', id: message?.id ?? null, error: { code: -32600, message: 'Invalid request' } } : null;
    }
    if (!isRequest) return null; // notifications, such as notifications/initialized
    const reply = { jsonrpc: '2.0', id: message.id };
    const method = Object.hasOwn(methods, message.method) ? methods[message.method] : null;
    if (!method) return { ...reply, error: { code: -32601, message: `Method not found: ${message.method}` } };
    try {
      return { ...reply, result: method(message.params) };
    } catch (e) {
      return { ...reply, error: { code: e instanceof RpcError ? e.code : -32603, message: e.message } };
    }
  }

  return { handle };
}

/** Serves MCP on a stream pair until the input closes. */
export function serveStdio(server, input, output) {
  const rl = createInterface({ input, crlfDelay: Infinity });
  rl.on('line', (line) => {
    if (!line.trim()) return;
    let reply;
    try {
      reply = server.handle(JSON.parse(line));
    } catch {
      reply = { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } };
    }
    if (reply) output.write(JSON.stringify(reply) + '\n');
  });
  return new Promise((resolve) => rl.on('close', resolve));
}
