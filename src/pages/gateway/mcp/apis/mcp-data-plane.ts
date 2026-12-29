import type { McpTool, McpToolCallResult } from '../config/types';

// The MCP data-plane client the playground uses: JSON-RPC over the gateway
// path (/mcp/{owner}/{slug}) with the caller's session cookie, exactly as an
// external MCP client reaches it. Going through the gateway rather than the
// control-plane REST route means the playground exercises ext-auth, the
// mcp-provider plugin and data-plane usage metering — the same path a client
// tests against, so what the playground shows is what a client gets.

const PROTOCOL_VERSION = '2025-03-26';
const REQUEST_TIMEOUT_MS = 35000;

interface RpcOutcome {
  payload: any;
  sessionId: string | null;
}

// A Streamable HTTP response is either a JSON object or an SSE stream whose
// ``data:`` lines carry the JSON-RPC messages. Pull the payload out of either.
const parsePayload = (text: string, contentType: string | null): any => {
  if (contentType && contentType.includes('text/event-stream')) {
    const dataLines = text
      .split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())
      .filter(Boolean);
    // The answer is the last data line carrying a JSON-RPC result or error;
    // earlier lines may be notifications or keep-alives.
    for (let i = dataLines.length - 1; i >= 0; i -= 1) {
      try {
        const parsed = JSON.parse(dataLines[i]);
        if (parsed && (parsed.result || parsed.error)) return parsed;
      } catch {
        // A non-JSON keep-alive line; skip it.
      }
    }
    throw new Error('Empty MCP response');
  }
  return JSON.parse(text);
};

let rpcId = 0;

const rpc = async (
  path: string,
  method: string,
  params: Record<string, unknown>,
  sessionId?: string | null
): Promise<RpcOutcome> => {
  rpcId += 1;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream'
  };
  if (sessionId) headers['Mcp-Session-Id'] = sessionId;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let resp: Response;
  let text: string;
  try {
    resp = await fetch(path, {
      method: 'POST',
      credentials: 'include',
      headers,
      signal: controller.signal,
      body: JSON.stringify({ jsonrpc: '2.0', id: rpcId, method, params })
    });
    // Read the body under the same timer: an SSE upstream can send the
    // headers and then hang, and the abort only covers what is awaited
    // before the timer is cleared.
    text = await resp.text();
  } finally {
    clearTimeout(timer);
  }
  const sid = resp.headers.get('Mcp-Session-Id');
  if (!resp.ok) {
    let message = `HTTP ${resp.status}`;
    try {
      const body = JSON.parse(text);
      message = body?.message ?? body?.error?.message ?? message;
    } catch {
      // A non-JSON error body; keep the status line.
    }
    throw new Error(message);
  }
  return {
    payload: parsePayload(text, resp.headers.get('content-type')),
    sessionId: sid
  };
};

// initialize must succeed before anything else is sent on the session: a
// JSON-RPC error (or an HTTP-200 error body) leaves no usable session, so
// surface its message instead of letting tools/list or tools/call fail
// downstream with a confusing "no session" error.
const initialize = async (path: string): Promise<RpcOutcome> => {
  const outcome = await rpc(path, 'initialize', {
    protocolVersion: PROTOCOL_VERSION,
    capabilities: {},
    clientInfo: { name: 'gpustack-playground', version: '1.0' }
  });
  if (outcome.payload?.error || !outcome.payload?.result) {
    throw new Error(
      outcome.payload?.error?.message ?? 'initialize failed: no result'
    );
  }
  return outcome;
};

// tools/list over the data plane: the tools the caller can actually see, as a
// client discovers them (filtered by the gateway's tool policy).
export const listToolsViaDataPlane = async (
  path: string
): Promise<McpTool[]> => {
  const init = await initialize(path);
  const { payload } = await rpc(path, 'tools/list', {}, init.sessionId);
  if (payload.error) {
    throw new Error(payload.error.message ?? 'tools/list failed');
  }
  return payload.result?.tools ?? [];
};

// tools/call over the data plane: initialize for a session, then call. The
// duration is measured client-side — the latency a real client experiences,
// gateway and upstream included.
export const callToolViaDataPlane = async (
  path: string,
  name: string,
  args: Record<string, unknown>
): Promise<McpToolCallResult> => {
  const start = performance.now();
  const init = await initialize(path);
  const { payload } = await rpc(
    path,
    'tools/call',
    { name, arguments: args },
    init.sessionId
  );
  const durationMs = Math.round(performance.now() - start);
  if (payload.error) {
    throw new Error(payload.error.message ?? 'tools/call failed');
  }
  const result = payload.result ?? {};
  return { result, is_error: !!result.isError, duration_ms: durationMs };
};
