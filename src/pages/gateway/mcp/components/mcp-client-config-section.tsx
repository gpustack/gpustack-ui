import {
  AlertBlockInfo,
  CardWrapper,
  CopyButton,
  IconFont
} from '@gpustack/core-ui';
import { useIntl, useNavigate } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Button, Flex, Spin, Tabs } from 'antd';
import { createStyles } from 'antd-style';
import { useEffect, useState } from 'react';
import { queryMcpClientConfig } from '../apis';
import { getMcpPublicUrl } from '../config/mcp-display';
import type { McpClientConfig } from '../config/types';
import McpCodeBlock from './mcp-code-block';

const useStyles = createStyles(({ css }) => ({
  subTitle: css`
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-medium);
    color: var(--ant-color-text);
    margin-block: 24px 16px;
  `
}));

interface McpClientConfigSectionProps {
  id: number;
  // Origin-qualified URL to display and copy. Falls back to the path in the
  // client-config response when the caller has not resolved one yet.
  path?: string;
  // Members without an API key need a way to create one; the management page
  // keeps its existing presentation.
  showApiKeyLink?: boolean;
  showTitle?: boolean;
}

const McpClientConfigSection: React.FC<McpClientConfigSectionProps> = ({
  id,
  path,
  showApiKeyLink = false,
  showTitle = true
}) => {
  const intl = useIntl();
  const navigate = useNavigate();
  const { styles } = useStyles();
  const [config, setConfig] = useState<McpClientConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState('claude');

  const loadConfig = useMemoizedFn(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setConfig(await queryMcpClientConfig(id));
    } catch (error) {
      // The request layer already showed the error toast; the section keeps
      // an inline state so the user can retry in place.
      setConfig(null);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  });

  useEffect(() => {
    loadConfig();
  }, [id]);

  const publicUrl = path ?? getMcpPublicUrl(config?.path);
  const configValue =
    tab === 'claude'
      ? config?.claude
      : tab === 'codex'
        ? config?.codex
        : config?.cursor;

  return (
    <Spin spinning={loading}>
      {showTitle && (
        <div className={styles.subTitle}>
          {intl.formatMessage({ id: 'mcp.detail.clientConfig.title' })}
        </div>
      )}
      {failed ? (
        <AlertBlockInfo
          type="danger"
          message={
            <Flex align="center" justify="space-between" gap={12}>
              <span>
                {intl.formatMessage({ id: 'mcp.detail.clientConfig.failed' })}
              </span>
              <Button
                type="link"
                size="small"
                loading={loading}
                onClick={loadConfig}
              >
                {intl.formatMessage({ id: 'common.button.retry' })}
              </Button>
            </Flex>
          }
        />
      ) : (
        <CardWrapper>
          <Flex align="center" gap={4} style={{ marginBottom: 8 }}>
            <span>
              {intl.formatMessage({ id: 'mcp.detail.clientConfig.path' })}:{' '}
              {publicUrl ?? '-'}
            </span>
            {publicUrl && <CopyButton text={publicUrl} />}
          </Flex>
          <div style={{ marginBottom: 8 }}>
            {intl.formatMessage({
              id: 'mcp.detail.clientConfig.keyPlaceholder'
            })}
          </div>
          {showApiKeyLink && (
            <Button
              type="link"
              size="small"
              style={{ paddingInline: 0, marginBottom: 8 }}
              onClick={() => navigate('/access-control/api-keys')}
            >
              {intl.formatMessage({
                id: 'mcp.detail.clientConfig.createApiKey'
              })}
              <IconFont type="icon-external-link" className="font-size-14" />
            </Button>
          )}
          <Tabs
            activeKey={tab}
            onChange={setTab}
            items={[
              { key: 'claude', label: 'Claude' },
              { key: 'codex', label: 'Codex' },
              { key: 'cursor', label: 'Cursor' }
            ]}
          />
          <McpCodeBlock value={configValue} />
        </CardWrapper>
      )}
    </Spin>
  );
};

export default McpClientConfigSection;
