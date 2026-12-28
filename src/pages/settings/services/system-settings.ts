import { request } from '@umijs/max';
import type { AxiosError } from 'axios';
import { supportedSettings } from '../config/draft';
import type {
  Capability,
  GroupKey,
  Setting,
  SettingUpdate
} from '../config/types';

const path = '/system/settings';

export async function loadCatalog() {
  try {
    const result = await request<{ items: Capability[] }>(path, {
      method: 'GET',
      skipErrorHandler: true
    });
    return supportedSettings(result.items ?? []);
  } catch (error) {
    const response = settingResponse(error);
    if (
      response?.status === 404 ||
      (response?.status === 403 &&
        response.data?.error?.type === 'license_error')
    )
      return [];
    throw error;
  }
}
export function readSetting(key: GroupKey) {
  return request<Setting>(path + '/' + key, {
    method: 'GET',
    skipErrorHandler: true
  });
}
export function saveSetting(key: GroupKey, data: SettingUpdate) {
  return request<Setting>(path + '/' + key, {
    method: 'PATCH',
    data,
    skipErrorHandler: true
  });
}
export function testSetting(key: GroupKey, data: SettingUpdate) {
  return request<{ ok: boolean; message: string }>(path + '/' + key + '/test', {
    method: 'POST',
    data,
    skipErrorHandler: true
  });
}
function settingResponse(error: unknown) {
  return (
    error as AxiosError<{
      code?: number;
      reason?: string;
      message?: string;
      details?: { code?: string };
      error?: { type?: string };
    }>
  )?.response;
}

export function responseStatus(error: unknown) {
  return settingResponse(error)?.status;
}

export function isSettingKeyUnavailable(error: unknown) {
  const response = settingResponse(error);
  return (
    response?.status === 503 &&
    response.data?.details?.code === 'settings_key_unavailable'
  );
}

export function isValidationConflict(error: unknown) {
  const response = settingResponse(error);
  return (
    response?.status === 409 &&
    response.data?.details?.code === 'settings_validation_conflict'
  );
}

// Only the management API's ErrorResponse is safe to display. An Axios error
// can also contain the submitted credentials in config.data or a proxy body.
export function settingErrorMessage(error: unknown) {
  const response = settingResponse(error);
  const data = response?.data;
  return response?.status &&
    data?.code === response.status &&
    typeof data.reason === 'string' &&
    typeof data.message === 'string'
    ? data.message
    : undefined;
}
