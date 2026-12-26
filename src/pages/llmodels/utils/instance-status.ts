import { InstanceStatusMap, InstanceStatusMapValue } from '../config';

type IntlLike = {
  formatMessage: (
    descriptor: { id: string },
    values?: Record<string, any>
  ) => string;
};

export const getInstanceStatusText = (state: string): string | undefined =>
  InstanceStatusMapValue[state];

export const getInstanceStatusMessage = (
  record: {
    state?: string;
    state_message?: string | null;
    download_progress?: number | null;
    sleep_status?: {
      current_level?: string | null;
      max_level?: string | null;
    } | null;
  },
  intl?: IntlLike
): string => {
  if (
    record.state === InstanceStatusMap.Downloading &&
    record.download_progress === 100
  ) {
    return '';
  }
  if (record.state_message) {
    return record.state_message;
  }
  if (record.state === InstanceStatusMap.Sleeping && intl) {
    const level =
      record.sleep_status?.current_level || record.sleep_status?.max_level;
    if (level) {
      return intl.formatMessage(
        { id: 'models.instance.status.sleeping.tips' },
        { level }
      );
    }
  }
  return '';
};
