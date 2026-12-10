// Review and confirm a new deployment, then pass the created model to DeploymentProgress.

import { roleLabel } from '@/pages/llmodels/components/pd/role-status';
import { announceModelChange } from '@/pages/llmodels/model-changes';
import { Link, useIntl } from '@umijs/max';
import { Button, Typography } from 'antd';
import { useRef, useState } from 'react';
import {
  deployEditableConfig,
  evaluateDeployment,
  parseActionConfig,
  redactActionConfig
} from './action-edit';
import {
  ActionConfiguration,
  ActionPDReview,
  useActionEditor
} from './action-editor';
import {
  ActionCard,
  ActionDetails,
  ActionNotice,
  ActionPlacement,
  actionRoles,
  ActionTarget,
  EstimatedPlacement,
  modelSource,
  ParameterLines
} from './action-summary';
import {
  getRequestError,
  type DeployAction,
  type OperationReceipt
} from './api';
import { deployAssistantModel } from './model-action';

import type {
  DeploymentScope,
  DeploymentTarget
} from './deployment-observation';
import DeploymentProgress from './deployment-progress';

export const MODEL_DETAIL_PATH = '/models/deployments/detail';

export default function DeployModelCard({
  action,
  entryMessage,
  canDeploy,
  onNavigate,
  onReceipt,
  onCreated,
  superseded = false,
  active = true
}: {
  action: DeployAction;
  entryMessage: string;
  canDeploy: boolean;
  onNavigate: () => void;
  onReceipt?: (text: string, receipt?: OperationReceipt) => void;
  onCreated?: (target: DeploymentTarget) => void;
  onAdjust?: () => void;
  superseded?: boolean;
  active?: boolean;
}) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const submitted = useRef(false);
  const [deploying, setDeploying] = useState(false);
  const [target, setTarget] = useState<DeploymentTarget>();
  const [cancelled, setCancelled] = useState(false);
  const [error, setError] = useState('');
  const pending = !target && !cancelled && !superseded;
  const original = deployEditableConfig(action.payload);
  const editor = useActionEditor({
    initial: action.payload,
    initialPlacement: action.placement_preview,
    config: original,
    enabled: canDeploy && pending && !deploying,
    initiallyBlocked: Boolean(action.evaluation_error),
    parse: (text) => ({
      ...action.payload,
      ...parseActionConfig(original, text, true)
    }),
    evaluate: evaluateDeployment
  });
  const payload = redactActionConfig(editor.preview);
  const explanation = entryMessage.trim();
  const description =
    explanation && action.description.endsWith('\n\n' + explanation)
      ? action.description.split('\n', 1)[0]
      : action.description;
  const source = modelSource(payload);
  const roleParameters = actionRoles(payload.roles).filter(
    (role) => role.backend_parameters?.length
  );
  const initialFailure = action.evaluation_error;

  const handleConfirm = async () => {
    const confirmed = editor.confirmed();
    if (!canDeploy || !pending || submitted.current || !confirmed) return;
    submitted.current = true;
    setDeploying(true);
    setError('');
    const { tenant } = editor;
    try {
      const model = await deployAssistantModel(
        confirmed,
        tenant,
        editor.pdPreview
      );
      const scope: DeploymentScope = {
        configuration_fingerprint: model.configuration_fingerprint,
        restarting_since: model.restarting_since
      };
      const created = {
        id: model.id,
        tenant,
        mode: 'deployment' as const,
        scope
      };
      setTarget(created);
      announceModelChange(model.id, tenant);
      onCreated?.(created);
      onReceipt?.(
        `${t('assistant.progress.submitted')} · ${payload.name} (#${model.id})`,
        {
          model_id: model.id,
          operation: 'deploy_model',
          state: 'submitted',
          ...scope
        }
      );
    } catch (error) {
      submitted.current = false;
      if (editor.reviewPD(error)) return;
      setError(getRequestError(error, t('assistant.deploy.error')));
    } finally {
      setDeploying(false);
    }
  };

  const status = target
    ? 'submitted'
    : cancelled
      ? 'cancelled'
      : superseded
        ? 'replaced'
        : deploying
          ? 'working'
          : 'pending';
  const tone =
    target || deploying ? 'transitioning' : pending ? 'warning' : 'inactive';

  return (
    <ActionCard
      title={t('assistant.deploy.confirm')}
      status={t(`assistant.action.${status}`)}
      tone={tone}
      footer={
        target ? (
          <Link
            to={`${MODEL_DETAIL_PATH}?id=${target.id}`}
            onClick={onNavigate}
          >
            {t('assistant.deploy.view')}
          </Link>
        ) : (
          pending &&
          canDeploy && (
            <>
              <Button
                size="large"
                disabled={deploying}
                onClick={() => {
                  if (submitted.current) return;
                  submitted.current = true;
                  setCancelled(true);
                  onReceipt?.(
                    `${action.title} · ${t('assistant.action.cancelled')}`
                  );
                }}
              >
                {t('assistant.action.cancel')}
              </Button>
              {!initialFailure && (
                <Button
                  size="large"
                  disabled={!editor.editable}
                  onClick={() => editor.setOpen(true)}
                >
                  {t('assistant.action.adjust')}
                </Button>
              )}
              <Button
                type="primary"
                size="large"
                loading={deploying}
                disabled={!editor.ready}
                onClick={handleConfirm}
              >
                {t('assistant.deploy.confirm')}
              </Button>
            </>
          )
        )
      }
    >
      <ActionTarget
        label={t('assistant.action.deploymentTarget')}
        name={payload.name}
        id={target?.id}
      />
      <ActionPlacement
        config={payload}
        source={source === payload.name ? undefined : source}
        newDeployment
      />
      {pending && <EstimatedPlacement placement={editor.placement} />}
      {pending && (
        <ActionNotice
          type={initialFailure ? 'warning' : 'info'}
          title={initialFailure ?? t('assistant.deploy.impact')}
          description={t('assistant.progress.downloadUnverified')}
        />
      )}
      {pending && <ActionPDReview editor={editor} />}
      {error && !superseded && (
        <ActionNotice type="error" title={error} showIcon />
      )}
      {target && (
        <DeploymentProgress
          target={target}
          active={active}
          onReceipt={onReceipt}
        />
      )}
      {superseded && !target && !cancelled && (
        <Typography.Text type="secondary">
          {t('assistant.action.superseded')}
        </Typography.Text>
      )}
      {description && (
        <Typography.Text type="secondary">{description}</Typography.Text>
      )}
      {!!payload.backend_parameters?.length && (
        <>
          <Typography.Text strong>
            {t('models.form.backend_parameters')}
          </Typography.Text>
          <ParameterLines parameters={payload.backend_parameters} />
        </>
      )}
      {roleParameters.map(({ name, backend_parameters }) => (
        <div key={name}>
          <Typography.Text strong>
            {roleLabel(intl, name)} · {t('models.form.backend_parameters')}
          </Typography.Text>
          <ParameterLines parameters={backend_parameters ?? []} />
        </div>
      ))}
      <ActionConfiguration
        config={deployEditableConfig(payload)}
        editor={editor}
      />
      {!!action.usage_checks?.length && (
        <ActionDetails title={t('assistant.usageChecks')}>
          {action.usage_checks.map((check) => (
            <Typography.Text key={check}>{check}</Typography.Text>
          ))}
        </ActionDetails>
      )}
    </ActionCard>
  );
}
