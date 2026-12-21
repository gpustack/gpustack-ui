import {
  CheckCircleFilled,
  CloseCircleFilled,
  CloseOutlined,
  ExclamationCircleFilled,
  InfoCircleFilled,
  LoadingOutlined
} from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Flex, Typography } from 'antd';
import React, { useCallback, useMemo } from 'react';
import type { PDDeploymentResolution } from '../../apis/pd-deployments';
import { PDPreviewSummary } from '../../forms/pd-preview-result';
import {
  getPDResolutionReasons,
  isEngineValidationWarning
} from '../../utils/pd-resolution-reason';

export type EvaluationSeverity =
  | 'error'
  | 'warning'
  | 'success'
  | 'loading'
  | 'info';

export interface PDEvaluationState {
  visible: boolean;
  severity: EvaluationSeverity;
  savedRevisionConflict?: boolean;
  checking?: boolean;
  legacy?: boolean;
  failed?: boolean;
  resolution?: PDDeploymentResolution;
  fingerprint?: string;
  onRetry?: () => void;
  onDismiss?: () => void;
  onOpenDetails?: () => void;
}

export interface ResourceWarningStatus {
  show: boolean;
  title?: string;
  isHtml?: boolean;
  type?: Global.MessageType;
  message: string | string[];
}

interface DeploymentEvaluationPanelProps {
  pdEvaluation?: PDEvaluationState | null;
  warningStatus?: ResourceWarningStatus;
  onCloseWarning?: () => void;
}

const severityRank: Record<EvaluationSeverity, number> = {
  error: 3,
  warning: 2,
  success: 1,
  loading: 0,
  info: 0
};

const wrapText = { minWidth: 0, overflowWrap: 'anywhere' } as const;
const safeLinkReg = /<a\s+href="(https?:\/\/[^"]+)"[^>]*>([^<]+)<\/a>/gi;

function warningSeverity(type?: Global.MessageType): EvaluationSeverity {
  if (type === 'danger') return 'error';
  if (type === 'success') return 'success';
  if (type === 'transition') return 'loading';
  return 'warning';
}

function higherSeverity(
  first?: EvaluationSeverity,
  second?: EvaluationSeverity
): EvaluationSeverity {
  if (!first) return second ?? 'info';
  if (!second) return first;
  return severityRank[first] >= severityRank[second] ? first : second;
}

function sectionIcon(severity: EvaluationSeverity) {
  if (severity === 'error') {
    return (
      <CloseCircleFilled
        style={{
          color: 'var(--ant-color-error)',
          fontSize: 16,
          lineHeight: '22px',
          flexShrink: 0
        }}
      />
    );
  }
  if (severity === 'warning') {
    return (
      <ExclamationCircleFilled
        style={{
          color: 'var(--ant-color-warning)',
          fontSize: 16,
          lineHeight: '22px',
          flexShrink: 0
        }}
      />
    );
  }
  if (severity === 'success') {
    return (
      <CheckCircleFilled
        style={{
          color: 'var(--ant-color-success)',
          fontSize: 16,
          lineHeight: '22px',
          flexShrink: 0
        }}
      />
    );
  }
  if (severity === 'loading') {
    return (
      <LoadingOutlined
        spin
        style={{
          color: 'var(--ant-color-primary)',
          fontSize: 14,
          lineHeight: '22px',
          flexShrink: 0
        }}
      />
    );
  }
  return (
    <InfoCircleFilled
      style={{
        color: 'var(--ant-color-info)',
        fontSize: 16,
        lineHeight: '22px',
        flexShrink: 0
      }}
    />
  );
}

function cardSurfaceStyle(severity: EvaluationSeverity): React.CSSProperties {
  const borderColor =
    severity === 'error'
      ? 'var(--ant-color-error-border)'
      : severity === 'warning'
        ? 'var(--ant-color-warning-border)'
        : severity === 'success'
          ? 'var(--ant-color-success-border)'
          : 'var(--ant-color-border)';

  const background =
    severity === 'error'
      ? 'var(--ant-color-error-bg)'
      : severity === 'warning'
        ? 'var(--ant-color-warning-bg)'
        : severity === 'success'
          ? 'var(--ant-color-success-bg)'
          : 'var(--ant-color-bg-container)';

  return {
    border: `1px solid ${borderColor}`,
    background,
    borderRadius: 'var(--ant-border-radius-lg)'
  };
}

const DeploymentEvaluationPanel: React.FC<DeploymentEvaluationPanelProps> = ({
  pdEvaluation,
  warningStatus,
  onCloseWarning
}) => {
  const intl = useIntl();
  const label = (key: string) =>
    intl.formatMessage({ id: `models.form.pd.preview.${key}` });

  const hasPD = Boolean(pdEvaluation?.visible);
  const hasResource = Boolean(
    warningStatus?.show &&
    (Array.isArray(warningStatus.message)
      ? warningStatus.message.length > 0
      : Boolean(warningStatus.message))
  );

  const handleLinkMessage = useCallback((msg: string): React.ReactNode => {
    if (!msg) return null;
    safeLinkReg.lastIndex = 0;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match = safeLinkReg.exec(msg);
    while (match !== null) {
      if (match.index > lastIndex) {
        parts.push(msg.slice(lastIndex, match.index));
      }
      const [, href, text] = match;
      parts.push(
        <a
          key={`${match.index}-${href}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {text}
        </a>
      );
      lastIndex = match.index + match[0].length;
      match = safeLinkReg.exec(msg);
    }
    if (parts.length === 0) {
      return msg;
    }
    if (lastIndex < msg.length) {
      parts.push(msg.slice(lastIndex));
    }
    return <>{parts}</>;
  }, []);

  const resourceMessageNode = useMemo(() => {
    if (!hasResource || !warningStatus) return null;
    const { message, isHtml } = warningStatus;
    const renderMessage = (text: string) =>
      isHtml ? handleLinkMessage(text) : text;
    if (typeof message === 'string') {
      return renderMessage(message);
    }
    if (Array.isArray(message)) {
      return (
        <Flex vertical gap={4}>
          {message.map((item, index) => (
            <div key={index}>{renderMessage(item)}</div>
          ))}
        </Flex>
      );
    }
    return null;
  }, [hasResource, warningStatus, handleLinkMessage]);

  if (!hasPD && !hasResource) {
    return null;
  }

  const merged = hasPD && hasResource;
  const pdSev = hasPD ? pdEvaluation!.severity : undefined;
  const resSev = hasResource ? warningSeverity(warningStatus?.type) : undefined;
  const overallSeverity = higherSeverity(pdSev, resSev);

  const handleCloseAll = () => {
    if (hasPD) pdEvaluation?.onDismiss?.();
    if (hasResource) onCloseWarning?.();
  };

  const canClose =
    pdEvaluation?.resolution?.can_commit !== false &&
    !getPDResolutionReasons(pdEvaluation?.resolution).some(
      isEngineValidationWarning
    ) &&
    (!hasResource || Boolean(onCloseWarning)) &&
    ((hasPD && Boolean(pdEvaluation?.onDismiss)) ||
      (hasResource && resSev !== 'loading'));

  const closeButton = canClose ? (
    <Button
      type="text"
      size="small"
      icon={<CloseOutlined />}
      aria-label={intl.formatMessage({ id: 'common.button.close' })}
      style={{ width: 22, height: 22, minWidth: 22, flexShrink: 0 }}
      onClick={handleCloseAll}
    />
  ) : null;

  const renderPDSection = () => {
    if (!pdEvaluation) return null;
    const {
      savedRevisionConflict,
      checking,
      legacy,
      failed,
      resolution,
      onRetry,
      onOpenDetails
    } = pdEvaluation;

    const showCloseHere = Boolean(closeButton);
    const closeOnConflict = showCloseHere && Boolean(savedRevisionConflict);
    const closeOnChecking =
      showCloseHere && !savedRevisionConflict && Boolean(checking);
    const closeOnLegacy =
      showCloseHere && !savedRevisionConflict && !checking && Boolean(legacy);
    const closeOnFailed =
      showCloseHere &&
      !savedRevisionConflict &&
      !checking &&
      !legacy &&
      Boolean(failed);
    const closeOnResolution =
      showCloseHere &&
      !savedRevisionConflict &&
      !checking &&
      !legacy &&
      !failed &&
      Boolean(resolution);

    return (
      <Flex vertical gap={6} style={{ padding: '6px 12px' }}>
        {savedRevisionConflict && (
          <Flex gap={10} align="start">
            <div style={{ paddingTop: 2 }}>{sectionIcon('warning')}</div>
            <Typography.Text style={{ ...wrapText, flex: '1 1 0' }}>
              {label('savedRevisionChanged')}
            </Typography.Text>
            {closeOnConflict ? closeButton : null}
          </Flex>
        )}
        {checking && (
          <Flex gap={10} align="center" role="status" data-status="loading">
            {sectionIcon('loading')}
            <Flex
              gap="small"
              align="center"
              wrap
              style={{ flex: '1 1 0', minWidth: 0 }}
            >
              <Typography.Text strong>{label('title')}</Typography.Text>
              <Typography.Text type="secondary">
                {label('checking')}
              </Typography.Text>
            </Flex>
            {closeOnChecking ? closeButton : null}
          </Flex>
        )}
        {legacy && (
          <Flex gap={10} align="center" justify="space-between">
            <Typography.Text type="secondary" style={{ flex: '1 1 0' }}>
              {label('legacy')}
            </Typography.Text>
            {closeOnLegacy ? closeButton : null}
          </Flex>
        )}
        {failed && (
          <Flex gap={10} align="center" role="status" data-status="warning">
            {sectionIcon('warning')}
            <Typography.Text style={{ ...wrapText, flex: '1 1 0' }}>
              {label('failed')}
            </Typography.Text>
            <Flex gap={4} align="center" style={{ flexShrink: 0 }}>
              {onRetry && (
                <Button
                  type="link"
                  size="small"
                  style={{ paddingInline: 4, height: 22 }}
                  onClick={onRetry}
                >
                  {intl.formatMessage({ id: 'common.button.retry' })}
                </Button>
              )}
              {closeOnFailed ? closeButton : null}
            </Flex>
          </Flex>
        )}
        {resolution && (
          <PDPreviewSummary
            key={pdEvaluation.fingerprint}
            resolution={resolution}
            embedded
            onOpenDetails={() => onOpenDetails?.()}
            onClose={closeOnResolution ? handleCloseAll : undefined}
          />
        )}
      </Flex>
    );
  };

  const renderResourceSection = () => {
    if (!hasResource || !warningStatus || !resSev) return null;
    const showCloseHere = !hasPD && Boolean(closeButton);
    const title = warningStatus.title?.trim();

    return (
      <Flex
        gap={10}
        align="start"
        role="status"
        data-section="resource"
        data-status={resSev}
        style={{
          padding: '6px 12px',
          borderTop: merged
            ? '1px solid var(--ant-color-border-secondary)'
            : undefined
        }}
      >
        <div style={{ paddingTop: resSev === 'loading' ? 3 : 2 }}>
          {sectionIcon(resSev)}
        </div>
        <Flex vertical gap={4} style={{ flex: '1 1 0', minWidth: 0 }}>
          {title ? (
            <Flex gap={8} align="start" justify="space-between">
              <Typography.Text strong style={{ ...wrapText, flex: '1 1 0' }}>
                {title}
              </Typography.Text>
              {showCloseHere ? closeButton : null}
            </Flex>
          ) : null}
          <Flex gap={8} align="start" justify="space-between">
            <div
              style={{
                ...wrapText,
                flex: '1 1 0',
                fontSize: 'var(--font-size-small, 12px)',
                color: title
                  ? 'var(--ant-color-text-secondary)'
                  : 'var(--ant-color-text)'
              }}
            >
              {resourceMessageNode}
            </div>
            {!title && showCloseHere ? closeButton : null}
          </Flex>
        </Flex>
      </Flex>
    );
  };

  return (
    <div
      style={{
        paddingInline: 24,
        paddingBlock: '8px 0'
      }}
    >
      <div
        data-testid="deployment-evaluation-panel"
        data-merged={merged ? 'true' : 'false'}
        data-severity={overallSeverity}
        style={{
          ...cardSurfaceStyle(overallSeverity),
          maxHeight: '35vh',
          overflowY: 'auto'
        }}
      >
        {hasPD && renderPDSection()}
        {hasResource && renderResourceSection()}
      </div>
    </div>
  );
};

export default DeploymentEvaluationPanel;
