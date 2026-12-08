import useUserSettings from '@/hooks/use-user-settings';
import { YamlDiffEditor } from '@gpustack/core-ui/yaml-editor';
import { useIntl } from '@umijs/max';
import { Alert, Flex, Spin } from 'antd';
import classNames from 'classnames';
import diffStyles from '../../../style/import-yaml-drawer.module.less';
import { dumpDeploymentConfig as dump } from '../../../utils/deployment-yaml';
import PDPlanArtifacts from '../../pd/plan-artifacts';
import type { RollbackReview } from './config/types';
import styles from './revision-history-drawer.module.less';

export default function RollbackPreviewPanel({
  review
}: {
  review: RollbackReview;
}) {
  const intl = useIntl();
  const { isDarkTheme } = useUserSettings();
  const { preview } = review;
  const text = (key: string, values?: Record<string, any>) =>
    intl.formatMessage({ id: `models.revisions.${key}` }, values);

  return (
    <Flex vertical className={styles.snapshot}>
      {review.error && <Alert type="error" showIcon title={review.error} />}
      {preview && !preview.changed && (
        <Alert type="info" showIcon title={text('unchanged')} />
      )}
      {preview?.target_plan ? (
        <Alert
          type="info"
          showIcon
          title={text('pd.rollbackStoredPlan', {
            revision: preview.target_revision
          })}
          description={
            preview.plan_changed ? text('pd.planChanged') : undefined
          }
        />
      ) : preview?.plan_changed ? (
        <Alert type="info" showIcon title={text('pd.planChanged')} />
      ) : null}
      {preview &&
      (preview.current_plan ||
        preview.target_plan ||
        (preview.target_plan === null && preview.desired.disaggregation)) ? (
        <Flex gap="large" wrap>
          <PDPlanArtifacts
            title={text('pd.currentPlan')}
            plan={preview.current_plan}
          />
          <PDPlanArtifacts
            title={text('pd.targetPlan')}
            plan={preview.target_plan}
          />
        </Flex>
      ) : null}
      {preview ? (
        <YamlDiffEditor
          readOnly
          original={dump(preview.current)}
          modified={dump(preview.desired)}
          isDarkTheme={isDarkTheme}
          height="100%"
          header={
            <div
              className={classNames(diffStyles.diffPanes, styles.paneHeaders)}
            >
              <Flex align="center">{text('current')}</Flex>
              <Flex align="center">
                <span className={styles.paneVersion}>
                  {text('target', { revision: preview.target_revision })}
                </span>
              </Flex>
            </div>
          }
        />
      ) : review.loading ? (
        <Flex justify="center" align="center" className={styles.placeholder}>
          <Spin size="middle" />
        </Flex>
      ) : null}
    </Flex>
  );
}
