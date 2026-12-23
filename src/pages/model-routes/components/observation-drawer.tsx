import { ReloadOutlined } from '@ant-design/icons';
import { GSDrawer, useBodyScroll } from '@gpustack/core-ui';
import { Alert, Button, Flex, Segmented, Spin, Typography } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { observe } from '../apis/observations';
import {
  observationWindows,
  type ObservationWindow,
  type RouteDetails
} from '../config/observations';
import { useObservation } from '../hooks/use-observation';
import { useObservationText } from '../hooks/use-observation-text';
import { CapacityCell, StateCell } from './observation-cells';
import UsageDetails from './usage-details';

export default function ObservationDrawer({
  routeId,
  name,
  modelList,
  onClose
}: {
  routeId: number;
  name?: string;
  modelList: Global.BaseOption<number>[];
  onClose: () => void;
}) {
  const t = useObservationText();
  const { saveScrollHeight, restoreScrollHeight } = useBodyScroll();
  useEffect(() => {
    saveScrollHeight();
    return () => {
      restoreScrollHeight();
    };
  }, []);
  const [minutes, setMinutes] = useState<ObservationWindow>(15);
  const { data, error, loading, load } = useObservation<RouteDetails>(
    JSON.stringify([routeId, minutes]),
    (signal, manual) =>
      observe<RouteDetails>('/' + routeId, signal, {
        window_minutes: minutes,
        ...(manual && { retry_timeout: true })
      }),
    60000,
    (value) => value.usage?.status === 'limited'
  );
  return (
    <GSDrawer
      open
      onClose={onClose}
      keyboard
      size={680}
      styles={{ body: { paddingInline: 'var(--ant-padding-lg)' } }}
      title={
        <Flex align="center" gap="small">
          <span
            style={{
              minWidth: 0,
              whiteSpace: 'normal',
              overflowWrap: 'anywhere'
            }}
          >
            {t('details')} · {name || '#' + routeId}
          </span>
          <Button
            type="text"
            size="small"
            style={{ flexShrink: 0, marginInlineEnd: 'var(--ant-margin-sm)' }}
            loading={loading}
            icon={<ReloadOutlined />}
            aria-label={t('refresh')}
            title={t('refresh')}
            onClick={load}
          />
        </Flex>
      }
    >
      <Flex vertical gap="middle">
        <Flex align="center" justify="space-between" gap="small" wrap>
          <Segmented<ObservationWindow>
            size="middle"
            aria-label={t('window')}
            value={minutes}
            options={observationWindows.map((value) => ({
              value,
              label: t('minutes', { count: value })
            }))}
            onChange={setMinutes}
          />
          {data && !error && (
            <Typography.Text type="secondary">
              {data.usage?.start ? (
                <>
                  {dayjs(data.usage.start).format('YYYY-MM-DD HH:mm:ss')}
                  {' – '}
                  {dayjs(data.usage.end).format('YYYY-MM-DD HH:mm:ss')}
                </>
              ) : (
                t('asOf', {
                  time: dayjs(data.usage?.end || data.as_of).format(
                    'YYYY-MM-DD HH:mm:ss'
                  )
                })
              )}
            </Typography.Text>
          )}
        </Flex>
        {error ? (
          <Alert showIcon type="warning" title={t('unavailable')} />
        ) : !data ? (
          <Spin />
        ) : (
          <>
            <StateCell ob={data} />
            <CapacityCell control={data.control} />
            <UsageDetails
              data={data}
              modelList={modelList}
              minutes={minutes}
              onWindowChange={setMinutes}
            />
          </>
        )}
      </Flex>
    </GSDrawer>
  );
}
