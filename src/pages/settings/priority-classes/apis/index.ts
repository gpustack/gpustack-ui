import { request } from '@umijs/max';
import { FormData, ListItem } from '../config/types';

export const PRIORITY_CLASS_API = '/request-priority-classes';

export async function queryPriorityClasses(
  params: Global.SearchParams,
  options?: any
) {
  return request<Global.PageResponse<ListItem>>(PRIORITY_CLASS_API, {
    method: 'GET',
    params,
    cancelToken: options?.token
  });
}

export async function createPriorityClass(params: { data: FormData }) {
  return request<ListItem>(PRIORITY_CLASS_API, {
    method: 'POST',
    data: params.data
  });
}

// The whole row, name and value included: a built-in class keeps its name and
// takes a changed value or description, and the server is the one that says
// so. ``is_default`` is sent only to make a class the default.
export async function updatePriorityClass(params: {
  id: number;
  data: FormData;
}) {
  return request<ListItem>(`${PRIORITY_CLASS_API}/${params.id}`, {
    method: 'PUT',
    data: params.data
  });
}

export async function deletePriorityClass(id: number) {
  return request(`${PRIORITY_CLASS_API}/${id}`, {
    method: 'DELETE'
  });
}
