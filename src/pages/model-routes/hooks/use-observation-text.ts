import { useIntl } from '@umijs/max';

export function useObservationText() {
  const intl = useIntl();
  return (key: string, values?: Record<string, number | string>) =>
    intl.formatMessage(
      {
        id: 'routes.observe.' + key,
        defaultMessage: key.replaceAll('_', ' ')
      },
      values
    );
}
