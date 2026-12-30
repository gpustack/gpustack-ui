import { GPUStackVersionAtom } from '@/atoms/user';
import { useSourceConfigVisible } from '@/pages/_components/source-config';
import { IconFont, useIntl } from '@gpustack/core-ui';
import { request } from '@umijs/max';
import { Button, Flex, Typography } from 'antd';
import { useAtomValue } from 'jotai';
import { useEffect, useState } from 'react';
import Sources from './sources';

interface UpdateResult {
  latest_version: string;
  status?: 'current' | 'available' | 'disabled' | 'development' | 'unavailable';
}

function resultLabel({ status, latest_version }: UpdateResult) {
  if (status === 'disabled') return 'settings.updates.disabled';
  if (status === 'development') return 'settings.updates.development';
  if (latest_version) {
    if (status === 'available') return 'users.version.update';
    if (status === 'current') return 'settings.updates.current';
    // Older servers also return the running version when a check failed.
    if (!status) return 'settings.updates.unconfirmed';
  }
  return 'settings.updates.unavailable';
}

export default function Updates() {
  const intl = useIntl();
  const canManage = useSourceConfigVisible();
  const { version } = useAtomValue(GPUStackVersionAtom);
  const [fallback, setFallback] = useState<string>();
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<UpdateResult>();

  useEffect(() => {
    if (!version) {
      request<{ version: string }>('/version', {
        method: 'GET',
        skipErrorHandler: true
      })
        .then((data) => setFallback(data.version))
        .catch(() => setFallback(''));
    }
  }, []);

  const check = async () => {
    setChecking(true);
    setResult(undefined);
    try {
      setResult(
        await request<UpdateResult>('/update/', {
          method: 'GET',
          params: { refresh: true },
          skipErrorHandler: true
        })
      );
    } catch {
      setResult({ status: 'unavailable', latest_version: '' });
    } finally {
      setChecking(false);
    }
  };

  return (
    <Flex vertical gap="middle">
      <Flex
        align="center"
        justify="space-between"
        gap="small"
        wrap
        style={{
          backgroundColor: 'var(--ant-color-fill-quaternary)',
          borderRadius: 'var(--ant-border-radius-lg)',
          padding: 'var(--ant-padding-xs) var(--ant-padding)'
        }}
      >
        <Flex vertical>
          <Typography.Text strong>
            {intl.formatMessage(
              { id: 'settings.updates.version' },
              { version: version || fallback || '—' }
            )}
          </Typography.Text>
          <span role="status">
            {result && (
              <Typography.Text
                type={result.status === 'unavailable' ? 'warning' : 'secondary'}
              >
                {intl.formatMessage(
                  { id: resultLabel(result) },
                  { version: result.latest_version }
                )}
              </Typography.Text>
            )}
          </span>
        </Flex>
        {canManage && (
          <Button
            size="middle"
            onClick={check}
            loading={checking}
            icon={<IconFont type="icon-refresh" />}
          >
            {intl.formatMessage({ id: 'settings.updates.check' })}
          </Button>
        )}
      </Flex>
      {canManage && <Sources />}
    </Flex>
  );
}
