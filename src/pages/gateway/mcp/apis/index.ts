import { request } from '@umijs/max';
import type { CancelToken } from 'axios';
import type {
  McpAccessData,
  McpAuth,
  McpClientConfig,
  McpFormData,
  McpProbeResult,
  McpServerItem,
  McpServerPublic,
  McpToolAccessData,
  McpToolCallResult,
  McpToolItem,
  McpToolSyncResult,
  McpTransport
} from '../config/types';

export const MCP_SERVERS = '/mcp-servers';
export const MY_MCP_SERVERS = '/my-mcp-servers';
export const MCP_TOOLS = '/mcp-tools';
export const MY_MCP_TOOLS = '/my-mcp-tools';

// The governed catalog is read in one page for the expanded sub-table and the
// detail table, which render the whole list without paging. A server exposing
// more tools than this is truncated; the detail page is the place to search.
export const MCP_TOOLS_PAGE_SIZE = 500;

// A list request's only option: the cancel token the table fetch revokes on
// unmount or when a newer request supersedes it.
export interface ListRequestOptions {
  token?: CancelToken;
}

export async function queryMcpServers(
  params: Global.SearchParams,
  options?: ListRequestOptions
) {
  return request<Global.PageResponse<McpServerItem>>(MCP_SERVERS, {
    params,
    method: 'GET',
    cancelToken: options?.token
  });
}

export async function queryMcpServerDetail(id: number) {
  return request<McpServerItem>(`${MCP_SERVERS}/${id}`, { method: 'GET' });
}

// The member-facing list: only servers the caller can actually use.
export async function queryMyMcpServers(
  params: Global.SearchParams,
  options?: ListRequestOptions
) {
  return request<Global.PageResponse<McpServerPublic>>(MY_MCP_SERVERS, {
    params,
    method: 'GET',
    cancelToken: options?.token
  });
}

// Every server the caller can use, paged in. The playground lists them all
// (to group the hub's flat tool list and to pick a direct provider), so the
// page loop lives here once rather than in each hook. The page bound is a
// safety net against a broken pagination contract, not a feature limit.
const MY_MCP_SERVERS_MAX_PAGES = 20;
const MY_MCP_SERVERS_PAGE_SIZE = 100;

export async function queryAllMyMcpServers(): Promise<McpServerPublic[]> {
  const servers: McpServerPublic[] = [];
  for (let page = 1; page <= MY_MCP_SERVERS_MAX_PAGES; page += 1) {
    const res = await queryMyMcpServers({
      page,
      perPage: MY_MCP_SERVERS_PAGE_SIZE
    });
    servers.push(...(res.items ?? []));
    if (page >= (res.pagination?.totalPage ?? 1)) break;
  }
  return servers;
}

export async function queryMyMcpServerDetail(id: number) {
  return request<McpServerPublic>(`${MY_MCP_SERVERS}/${id}`, {
    method: 'GET'
  });
}

export async function createMcpServer(params: { data: McpFormData }) {
  return request<McpServerItem>(MCP_SERVERS, {
    method: 'POST',
    data: params.data
  });
}

export async function updateMcpServer(params: {
  id: number;
  data: McpFormData;
}) {
  return request<McpServerItem>(`${MCP_SERVERS}/${params.id}`, {
    method: 'PUT',
    data: params.data
  });
}

export async function deleteMcpServer(id: number) {
  return request(`${MCP_SERVERS}/${id}`, { method: 'DELETE' });
}

export async function queryMcpServerAccess(id: number) {
  return request<McpAccessData>(`${MCP_SERVERS}/${id}/access`, {
    method: 'GET'
  });
}

export async function updateMcpServerAccess(params: {
  id: number;
  data: McpAccessData;
}) {
  return request<McpAccessData>(`${MCP_SERVERS}/${params.id}/access`, {
    method: 'PUT',
    data: params.data
  });
}

export async function callMcpTool(
  id: number,
  data: { name: string; arguments?: Record<string, any> }
) {
  return request<McpToolCallResult>(`${MCP_SERVERS}/${id}/tools/call`, {
    method: 'POST',
    data
  });
}

export async function queryMcpClientConfig(id: number) {
  return request<McpClientConfig>(`${MCP_SERVERS}/${id}/client-config`, {
    method: 'GET'
  });
}

export async function probeMcpServer(params: {
  endpoint_url: string;
  transport: McpTransport;
  auth?: McpAuth;
}) {
  return request<McpProbeResult>(`${MCP_SERVERS}/probe`, {
    method: 'POST',
    data: params
  });
}

// The governed catalog of one server (database rows with governance state).
// The built-in helper's tools are real catalog rows too, seeded by the
// platform, so every server reads its tools from here.
export async function queryMcpServerTools(
  id: number,
  params?: Global.SearchParams
) {
  return request<Global.PageResponse<McpToolItem>>(
    `${MCP_SERVERS}/${id}/tools`,
    { method: 'GET', params }
  );
}

// Every governed tool of one server, paged in: the expanded sub-table and the
// governance table render the whole catalog without paging, so a server with
// more tools than one page must not be silently truncated. The page bound is
// a safety net against a broken pagination contract, not a feature limit.
const MCP_TOOLS_MAX_PAGES = 40;

export async function queryAllMcpServerTools(
  id: number
): Promise<McpToolItem[]> {
  const tools: McpToolItem[] = [];
  for (let page = 1; page <= MCP_TOOLS_MAX_PAGES; page += 1) {
    const res = await queryMcpServerTools(id, {
      page,
      perPage: MCP_TOOLS_PAGE_SIZE
    });
    tools.push(...(res.items ?? []));
    if (page >= (res.pagination?.totalPage ?? 1)) break;
  }
  return tools;
}

// dry_run previews the diff; dry_run=false applies it.
export async function syncMcpTools(id: number, dryRun: boolean) {
  return request<McpToolSyncResult>(`${MCP_SERVERS}/${id}/tools/sync`, {
    method: 'POST',
    data: { dry_run: dryRun }
  });
}

export async function queryMcpTools(
  params: Global.SearchParams,
  options?: ListRequestOptions
) {
  return request<Global.PageResponse<McpToolItem>>(MCP_TOOLS, {
    params,
    method: 'GET',
    cancelToken: options?.token
  });
}

export async function queryMyMcpTools(
  params: Global.SearchParams,
  options?: ListRequestOptions
) {
  return request<Global.PageResponse<McpToolItem>>(MY_MCP_TOOLS, {
    params,
    method: 'GET',
    cancelToken: options?.token
  });
}

export async function patchMcpTool(params: {
  id: number;
  data: {
    display_name?: string;
    enabled?: boolean;
    access_policy?: McpAccessData['access_policy'] | null;
  };
}) {
  return request<McpToolItem>(`${MCP_TOOLS}/${params.id}`, {
    method: 'PATCH',
    data: params.data
  });
}

export async function queryMcpToolAccess(id: number) {
  return request<McpToolAccessData>(`${MCP_TOOLS}/${id}/access`, {
    method: 'GET'
  });
}

export async function updateMcpToolAccess(params: {
  id: number;
  data: McpToolAccessData;
}) {
  return request<McpToolAccessData>(`${MCP_TOOLS}/${params.id}/access`, {
    method: 'PUT',
    data: params.data
  });
}
