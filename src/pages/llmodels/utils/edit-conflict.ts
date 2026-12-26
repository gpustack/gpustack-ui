export const CONFLICT_STATUS = 409;

const VERSION_CONFLICT_CODES = [
  'model_updated_at_conflict',
  'model_configuration_changed'
];
// What a server that sends no code says.
const VERSION_CONFLICT_RE = /changed after the proposal/i;

const getFastApiDetailMessage = (detail: unknown): string | undefined => {
  if (typeof detail === 'string') {
    return detail || undefined;
  }
  if (!Array.isArray(detail) || detail.length === 0) {
    return undefined;
  }
  if (detail.every((item) => typeof item === 'string')) {
    return (detail[0] as string) || undefined;
  }
  const relevant = detail.find(
    (item: any) =>
      Array.isArray(item?.loc) && item.loc[item.loc.length - 1] !== 'type'
  ) as any;
  return (relevant ?? detail[0])?.msg;
};

/**
 * Whether a failed PUT /v2/models/{id} response indicates another edit changed
 * the deployment since it was opened (optimistic-lock conflict). Any other 409,
 * such as a duplicate name or an expired PD preview, tells itself what is wrong.
 */
export const isEditVersionConflict = (error: any): boolean => {
  if (error?.response?.status !== CONFLICT_STATUS) {
    return false;
  }
  const { reason, details, detail, message } = error.response.data ?? {};
  if (details?.code) {
    return VERSION_CONFLICT_CODES.includes(details.code);
  }
  if (reason && reason !== 'Conflict') {
    return false;
  }
  const text = message || getFastApiDetailMessage(detail);
  return !text || VERSION_CONFLICT_RE.test(text);
};

/**
 * Extracts a user-facing error message from a failed deployment edit request
 * when `skipErrorHandler: true` is set. Returns `undefined` for 401, which the
 * global request error handler redirects on its own.
 */
export const getEditErrorMessage = (error: any): string | undefined => {
  const response = error?.response;
  if (response?.status === 401) {
    return undefined;
  }
  return (
    getFastApiDetailMessage(response?.data?.detail) ||
    response?.data?.error?.message ||
    response?.data?.message ||
    error?.message ||
    undefined
  );
};
