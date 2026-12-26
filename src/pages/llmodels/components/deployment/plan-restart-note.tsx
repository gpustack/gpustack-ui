import { AlertBlockInfo } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Checkbox, Flex } from 'antd';
import React from 'react';
import type { ListItem } from '../../config/types';
import { NOTICE_HEIGHT } from './edit-conflict-notice';

/**
 * A running PD deployment written without an execution plan (through the API,
 * without `pd_plan_commit`). The form saves its edits with a plan, and the
 * members running now belong to none, so the change only takes effect once
 * they are restarted onto it.
 */
export const runsWithoutPlan = (
  row?: Partial<
    Pick<ListItem, 'disaggregation' | 'pd_revision_status' | 'replicas'>
  >
) =>
  !!row?.disaggregation && row?.pd_revision_status == null && !!row?.replicas;

const PlanRestartNote: React.FC<{
  restart: boolean;
  onChange: (restart: boolean) => void;
}> = ({ restart, onChange }) => {
  const intl = useIntl();
  return (
    <AlertBlockInfo
      type="warning"
      ellipsis={false}
      maxHeight={NOTICE_HEIGHT}
      style={{ margin: '16px 24px 0' }}
      title={intl.formatMessage({ id: 'models.form.pd.planRestart.title' })}
      message={
        <Flex vertical gap={8}>
          <span>
            {intl.formatMessage({ id: 'models.form.pd.planRestart.desc' })}
          </span>
          <Checkbox
            checked={restart}
            onChange={(event) => onChange(event.target.checked)}
          >
            {intl.formatMessage({ id: 'models.form.pd.planRestart.checkbox' })}
          </Checkbox>
        </Flex>
      }
    />
  );
};

export default PlanRestartNote;
