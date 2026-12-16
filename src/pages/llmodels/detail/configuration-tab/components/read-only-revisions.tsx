import useUserSettings from '@/hooks/use-user-settings';
import { ReloadOutlined } from '@ant-design/icons';
import { GSDrawer, HighlightCode, useBodyScroll } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import {
  Button,
  Descriptions,
  Divider,
  Flex,
  Select,
  Spin,
  Tooltip,
  Typography
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useRef } from 'react';
import type { ListItem } from '../../../config/types';
import { dumpDeploymentConfig } from '../../../utils/deployment-yaml';
import type useReadOnlyRevisions from '../hooks/use-read-only-revisions';

export function ReadOnlyRevisionActions({
  history
}: {
  history: ReturnType<typeof useReadOnlyRevisions>;
}) {
  const intl = useIntl();
  const t = (key: string) =>
    intl.formatMessage({ id: `modelMonitoring.${key}` });
  const latest = history.list?.data?.items[0];
  const pending = !history.list || history.list.loading;

  return (
    <Flex gap={8} wrap align="center">
      <Button
        type="link"
        size="small"
        style={{ paddingInline: 0 }}
        disabled={!latest || pending}
        onClick={() => latest && history.select(latest.revision)}
      >
        {intl.formatMessage({ id: 'models.revisions.title' })}
      </Button>
      <Divider orientation="vertical" style={{ marginInline: 0 }} />
      <Tooltip title={t('refresh')}>
        <Button
          type="text"
          size="small"
          style={{ color: 'var(--ant-color-text-secondary)' }}
          icon={<ReloadOutlined spin={pending} aria-hidden="true" />}
          aria-label={t('refresh')}
          aria-busy={pending}
          disabled={pending}
          onClick={() => void history.reload()}
        />
      </Tooltip>
    </Flex>
  );
}

export default function ReadOnlyRevisions({
  model,
  history,
  showActions = true
}: {
  model: ListItem;
  history: ReturnType<typeof useReadOnlyRevisions>;
  showActions?: boolean;
}) {
  const intl = useIntl();
  const { isDarkTheme } = useUserSettings();
  const { saveScrollHeight, restoreScrollHeight } = useBodyScroll();
  const drawerOpen = history.selected != null;
  const scrollSavedRef = useRef(false);
  useEffect(() => {
    if (drawerOpen && !scrollSavedRef.current) {
      saveScrollHeight();
      scrollSavedRef.current = true;
    } else if (!drawerOpen && scrollSavedRef.current) {
      restoreScrollHeight();
      scrollSavedRef.current = false;
    }
    return () => {
      if (scrollSavedRef.current) {
        restoreScrollHeight();
        scrollSavedRef.current = false;
      }
    };
  }, [drawerOpen, restoreScrollHeight, saveScrollHeight]);
  const t = (key: string) =>
    intl.formatMessage({ id: `modelMonitoring.${key}` });
  const latest = history.list?.data?.items[0];
  const pending = !history.list || history.list.loading;
  const unavailable = t('metadataUnavailable');
  const errorStatus = (
    history.list?.error as { response?: { status?: number } } | null
  )?.response?.status;
  const unavailableReason =
    !pending && !latest
      ? intl.formatMessage({
          id:
            errorStatus === 401 || errorStatus === 403
              ? 'models.revisions.readDenied'
              : history.list?.error
                ? 'models.revisions.failed'
                : 'models.revisions.empty'
        })
      : null;
  const revisionLabel = (revision: number) =>
    intl.formatMessage({ id: 'models.revisions.target' }, { revision });
  const snapshotYaml = history.detail?.data
    ? dumpDeploymentConfig(history.detail.data.spec)
    : '';
  return (
    <>
      <Descriptions
        size="small"
        column={1}
        colon={false}
        styles={{
          label: {
            alignItems: 'center',
            minHeight: 28,
            maxWidth: '45%',
            overflowWrap: 'anywhere'
          },
          content: {
            alignItems: 'center',
            justifyContent: 'flex-end',
            minWidth: 0,
            overflowWrap: 'anywhere',
            textAlign: 'end'
          }
        }}
        items={[
          {
            key: 'revision',
            label: t('configurationRevision'),
            children: pending ? (
              <span aria-busy="true">—</span>
            ) : latest ? (
              revisionLabel(latest.revision)
            ) : (
              unavailable
            )
          },
          {
            key: 'created',
            label: t('revisionCreated'),
            children: latest?.created_at
              ? dayjs(latest.created_at).format('YYYY-MM-DD HH:mm:ss')
              : '—'
          }
        ]}
      />
      {history.list?.stale && (
        <Typography.Text type="warning">{t('stale')}</Typography.Text>
      )}
      {unavailableReason && (
        <Typography.Text type="secondary" role="status">
          {unavailableReason}
        </Typography.Text>
      )}
      {showActions && (
        <div style={{ marginTop: 8 }}>
          <ReadOnlyRevisionActions history={history} />
        </div>
      )}
      <GSDrawer
        title={intl.formatMessage(
          { id: 'models.revisions.titleWithName' },
          { name: model.name }
        )}
        open={drawerOpen}
        onClose={history.clear}
        destroyOnHidden
        styles={{
          wrapper: { width: 840, maxWidth: '100vw' },
          body: { paddingInline: 'var(--ant-padding-lg)' }
        }}
      >
        <Flex vertical gap={16}>
          <Typography.Text type="secondary">
            {intl.formatMessage(
              { id: 'modelMonitoring.loadedRevisions' },
              { count: history.list?.data?.items.length || 0 }
            )}
          </Typography.Text>
          {history.list?.stale && (
            <Typography.Text type="warning">{t('stale')}</Typography.Text>
          )}
          <Flex gap={8} wrap>
            <Select
              aria-label={t('configurationRevision')}
              value={history.selected}
              options={(history.list?.data?.items || []).map((item) => ({
                value: item.revision,
                label: `${revisionLabel(item.revision)} · ${dayjs(item.created_at).format('YYYY-MM-DD HH:mm:ss')}`
              }))}
              onChange={history.select}
              style={{ flex: '1 1 240px' }}
            />
            <Button
              loading={history.list?.loading}
              onClick={() => void history.reload()}
            >
              {t('refresh')}
            </Button>
          </Flex>
          {!history.detail || history.detail.loading ? (
            <Spin />
          ) : history.detail.error || !history.detail.data ? (
            <Typography.Text type="secondary">{unavailable}</Typography.Text>
          ) : (
            <HighlightCode
              code={snapshotYaml}
              copyValue={snapshotYaml}
              lang="yaml"
              copyable
              theme={isDarkTheme ? 'dark' : 'light'}
              height="65vh"
              xScrollable
            />
          )}
        </Flex>
      </GSDrawer>
    </>
  );
}
