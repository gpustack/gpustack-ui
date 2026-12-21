import { request } from '@umijs/max';
import type {
  McpAccessData,
  McpAuth,
  McpClientConfig,
  McpFormData,
  McpProbeResult,
  McpServerItem,
  McpToolsResult,
  McpTransport
} from '../config/types';

export const MCP_SERVERS = '/mcp-servers';

export async function queryMcpServers(
  params: Global.SearchParams,
  options?: any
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

export async function discoverMcpTools(id: number) {
  return request<McpToolsResult>(`${MCP_SERVERS}/${id}/tools/discover`, {
    method: 'POST'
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
  upstream_path?: string;
  auth?: McpAuth;
}) {
  return request<McpProbeResult>(`${MCP_SERVERS}/probe`, {
    method: 'POST',
    data: params
  });
}
