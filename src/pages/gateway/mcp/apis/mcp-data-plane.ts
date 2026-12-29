import type { McpTool, McpToolCallResult } from '../config/types';

// The MCP data-plane client the playground uses: JSON-RPC over the gateway
// path (/mcp/{owner}/{slug}) with the caller's session cookie, exactly as an
// external MCP client reaches it. Going through the gateway rather than the
// control-plane REST route means the playground exercises ext-auth, the
// mcp-provider plugin and data-plane usage metering — the same path a client
// tests against, so what the playground shows is what a client gets.

const PROTOCOL_VERSION = '2025-03-26';
const REQUEST_TIMEOUT_MS = 35000;
const CLOSE_TIMEOUT_MS = 5000;

interface RpcOutcome {
  payload: any;
  sessionId: string | null;
}

class RpcHttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Active Streamable HTTP sessions keyed by data-plane path. Only populated
// when the server returns an `Mcp-Session-Id` header on initialize; servers
// that return no session id stay stateless with no entry here and no DELETE
// on teardown. An epoch per path ensures an in-flight initialize that finishes
// after a close/switch/refresh immediately terminates its orphaned session.
const activeSessions = new Map<string, string>();
const sessionEpochs = new Map<string, number>();

const terminateSession = async (
  path: string,
  sessionId: string
): Promise<void> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLOSE_TIMEOUT_MS);
  try {
    await fetch(path, {
      method: 'DELETE',
      credentials: 'include',
      keepalive: true,
      headers: {
        'Mcp-Session-Id': sessionId
      },
      signal: controller.signal
    });
  } catch {
    // Best-effort teardown: servers that do not support DELETE or already
    // expired the session may reject or fail; do not block the UI.
  } finally {
    clearTimeout(timer);
  }
};

// Terminate any held session for `path` with the spec's DELETE + Mcp-Session-Id
// request, and bump the path's epoch so an in-flight initialize cannot land
// after teardown. A no-op (with no network call) for stateless servers.
export const closeDataPlaneSession = (path: string): Promise<void> => {
  sessionEpochs.set(path, (sessionEpochs.get(path) ?? 0) + 1);
  const sessionId = activeSessions.get(path);
  if (!sessionId) {
    return Promise.resolve();
  }
  activeSessions.delete(path);
  return terminateSession(path, sessionId);
};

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
    throw new RpcHttpError(resp.status, message);
  }
  return {
    payload: parsePayload(text, resp.headers.get('content-type')),
    sessionId: sid
  };
};

// Required by the MCP Streamable HTTP spec after a successful initialize and
// before any tools/list or tools/call request; strict servers reject requests
// that arrive without it.
const sendInitializedNotification = async (
  path: string,
  sessionId: string | null
): Promise<void> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream'
  };
  if (sessionId) headers['Mcp-Session-Id'] = sessionId;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    await fetch(path, {
      method: 'POST',
      credentials: 'include',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'notifications/initialized'
      })
    });
  } catch {
    // Servers that do not require or handle the notification; ignore.
  } finally {
    clearTimeout(timer);
  }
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

// Open a session on `path`, complete the notifications/initialized handshake,
// and cache the returned `Mcp-Session-Id` for reuse while the path's epoch
// stays current. If `closeDataPlaneSession(path)` ran while the handshake was
// in flight, terminate the orphaned session immediately and report `stale`.
const openSession = async (
  path: string
): Promise<{ sessionId: string | null; stale: boolean }> => {
  const epoch = sessionEpochs.get(path) ?? 0;
  const init = await initialize(path);
  if ((sessionEpochs.get(path) ?? 0) !== epoch) {
    if (init.sessionId) {
      void terminateSession(path, init.sessionId);
    }
    return { sessionId: null, stale: true };
  }
  await sendInitializedNotification(path, init.sessionId);
  if ((sessionEpochs.get(path) ?? 0) !== epoch) {
    if (init.sessionId) {
      void terminateSession(path, init.sessionId);
    }
    return { sessionId: null, stale: true };
  }
  if (init.sessionId) {
    const existing = activeSessions.get(path);
    if (existing && existing !== init.sessionId) {
      void terminateSession(path, init.sessionId);
      return { sessionId: existing, stale: false };
    }
    activeSessions.set(path, init.sessionId);
  }
  return { sessionId: init.sessionId, stale: false };
};

// tools/list over the data plane: the tools the caller can actually see, as a
// client discovers them (filtered by the gateway's tool policy). Opens a
// session (and caches its Mcp-Session-Id when stateful) so subsequent tool
// calls on the same path reuse it instead of opening fresh sessions.
export const listToolsViaDataPlane = async (
  path: string
): Promise<McpTool[]> => {
  const { sessionId, stale } = await openSession(path);
  if (stale) return [];
  try {
    const { payload } = await rpc(path, 'tools/list', {}, sessionId);
    if (payload.error) {
      throw new Error(payload.error.message ?? 'tools/list failed');
    }
    return payload.result?.tools ?? [];
  } catch (error) {
    // Do not leave a freshly opened session hanging if discovery itself fails.
    if (sessionId && activeSessions.get(path) === sessionId) {
      void closeDataPlaneSession(path);
    }
    throw error;
  }
};

// tools/call over the data plane: reuse the held session for `path` when the
// upstream returned an Mcp-Session-Id (re-initializing once if the server
// reports HTTP 404 for an expired session), or run statelessly when the server
// issues no session id. The duration is measured client-side — the latency a
// real client experiences, gateway and upstream included.
export const callToolViaDataPlane = async (
  path: string,
  name: string,
  args: Record<string, unknown>
): Promise<McpToolCallResult> => {
  const start = performance.now();
  const cachedSessionId = activeSessions.get(path) ?? null;
  let outcome: RpcOutcome;
  if (cachedSessionId) {
    try {
      outcome = await rpc(
        path,
        'tools/call',
        { name, arguments: args },
        cachedSessionId
      );
    } catch (error) {
      // Per MCP Streamable HTTP spec, HTTP 404 on a session-carrying request
      // means the server expired/terminated the session: start a fresh one
      // and retry once.
      if (error instanceof RpcHttpError && error.status === 404) {
        if (activeSessions.get(path) === cachedSessionId) {
          activeSessions.delete(path);
        }
        const reopened = await openSession(path);
        if (reopened.stale) {
          throw new Error('MCP session closed');
        }
        outcome = await rpc(
          path,
          'tools/call',
          { name, arguments: args },
          reopened.sessionId
        );
      } else {
        throw error;
      }
    }
  } else {
    const opened = await openSession(path);
    if (opened.stale) {
      throw new Error('MCP session closed');
    }
    outcome = await rpc(
      path,
      'tools/call',
      { name, arguments: args },
      opened.sessionId
    );
  }
  const durationMs = Math.round(performance.now() - start);
  const { payload } = outcome;
  if (payload.error) {
    throw new Error(payload.error.message ?? 'tools/call failed');
  }
  const result = payload.result ?? {};
  return { result, is_error: !!result.isError, duration_ms: durationMs };
};
