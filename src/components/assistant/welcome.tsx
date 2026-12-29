// Offer starter prompts for the current page. The composer owns the editable draft.

import {
  ArrowRightOutlined,
  BarChartOutlined,
  DownOutlined,
  RocketOutlined,
  SearchOutlined,
  ThunderboltOutlined
} from '@ant-design/icons';
import { TemplateCard } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Col, Flex, Row, Typography, theme } from 'antd';
import { useId, useState } from 'react';
import styles from './welcome.module.less';

const scenes = [
  { id: 'deploy', Icon: RocketOutlined, orgAdmin: true },
  { id: 'troubleshoot', Icon: SearchOutlined },
  { id: 'optimize', Icon: ThunderboltOutlined, orgAdmin: true },
  { id: 'resources', Icon: BarChartOutlined }
];

const moreCapabilities = [
  { id: 'benchmark', access: 'orgAdmin' },
  { id: 'trace', access: 'orgAdmin' },
  { id: 'docs' },
  { id: 'platform', access: 'platformAdmin' }
];

export default function AssistantWelcome({
  compact,
  canSeeOrgAdmin,
  canSeeAdmin,
  onChoose
}: {
  compact: boolean;
  canSeeOrgAdmin: boolean;
  canSeeAdmin: boolean;
  onChoose: (prompt: string) => void;
}) {
  const intl = useIntl();
  const t = (id: string) =>
    intl.formatMessage({ id: 'assistant.welcome.' + id });
  const {
    token: { marginXS }
  } = theme.useToken();
  const titleId = useId();
  const moreId = useId();
  const [expanded, setExpanded] = useState(false);
  const canManage = canSeeOrgAdmin || canSeeAdmin;

  return (
    <section className={styles.welcome} aria-labelledby={titleId}>
      <Flex vertical gap="middle">
        <Flex vertical gap={4}>
          <h2 id={titleId} className={styles.title}>
            {t('title')}
          </h2>
          <Typography.Text type="secondary">{t('intro')}</Typography.Text>
        </Flex>
        <Row gutter={[marginXS, marginXS]}>
          {scenes
            .filter(({ orgAdmin }) => !orgAdmin || canManage)
            .map(({ id, Icon }) => {
              const example = t(id + '.example');
              return (
                <Col key={id} span={compact ? 24 : 12}>
                  <TemplateCard
                    className={styles.scenario}
                    height="100%"
                    header={
                      <Flex
                        align="center"
                        gap="small"
                        className={styles.scenarioTitle}
                      >
                        <span className={styles.scenarioIcon}>
                          <Icon aria-hidden="true" />
                        </span>
                        <span>{t(id + '.title')}</span>
                      </Flex>
                    }
                    footer={
                      <Flex
                        align="center"
                        justify="space-between"
                        gap="small"
                        className={styles.example}
                      >
                        <span>{example}</span>
                        <ArrowRightOutlined aria-hidden="true" />
                      </Flex>
                    }
                    onClick={() => onChoose(example)}
                  >
                    <Typography.Text
                      type="secondary"
                      className={styles.description}
                    >
                      {t(id + '.description')}
                    </Typography.Text>
                  </TemplateCard>
                </Col>
              );
            })}
        </Row>
        <div>
          <Button
            type="text"
            icon={
              <DownOutlined aria-hidden="true" rotate={expanded ? 180 : 0} />
            }
            className={styles.moreButton}
            aria-expanded={expanded}
            aria-controls={moreId}
            onClick={() => setExpanded(!expanded)}
          >
            {t('more')}
          </Button>
          <div id={moreId}>
            {expanded && (
              <Flex vertical className={styles.moreList}>
                {moreCapabilities
                  .filter(({ access }) =>
                    access === 'platformAdmin'
                      ? canSeeAdmin
                      : access !== 'orgAdmin' || canManage
                  )
                  .map(({ id }) => {
                    const title = t(id + '.title');
                    const example = t(id + '.example');
                    return (
                      <Button
                        key={id}
                        aria-label={title}
                        type="text"
                        block
                        className={styles.moreRow}
                        onClick={() => onChoose(example)}
                      >
                        <Flex
                          vertical
                          align="start"
                          gap={2}
                          className={styles.moreContent}
                        >
                          <Flex
                            align="center"
                            justify="space-between"
                            gap="small"
                            className={styles.moreRowHeader}
                          >
                            <Typography.Text strong>{title}</Typography.Text>
                            <ArrowRightOutlined aria-hidden="true" />
                          </Flex>
                          <Typography.Text
                            type="secondary"
                            className={styles.moreExample}
                          >
                            {example}
                          </Typography.Text>
                        </Flex>
                      </Button>
                    );
                  })}
              </Flex>
            )}
          </div>
        </div>
      </Flex>
    </section>
  );
}
