import { LabelInfo } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Checkbox, Col, Flex, Form, Row, Switch } from 'antd';
import { useState } from 'react';
import DecisionServiceFields from '../components/lb-policy/decision-service-fields';
import PolicyPluginSection, {
  PolicyToggleRow
} from '../components/lb-policy/policy-plugin-section';
import SessionAffinityFields from '../components/lb-policy/session-affinity-fields';
import { LB_FORM_MODE } from '../config';
import type { FormData } from '../config/types';

// Route By: how an instance is picked among the targets a group left
// eligible. One switch: off is Target Weight (the split lives on the target
// rows), on reveals the policy plugins. Groups are a separate section -- they
// filter, this picks.
const LbPolicySection = ({
  onModeChange,
  getTargetModelNames
}: {
  onModeChange: (mode: string) => void;
  getTargetModelNames: () => string[];
}) => {
  const intl = useIntl();
  const form = Form.useFormInstance<FormData>();
  const mode = Form.useWatch('lb_policy_mode', form);
  const isPolicy = mode === LB_FORM_MODE.policy;
  // Pure UI: whether the plugin cards show their weight row. Never part of
  // the payload.
  const [showWeight, setShowWeight] = useState(false);

  return (
    <div data-field="lb_policy_mode">
      <Form.Item name="lb_policy_mode" hidden noStyle>
        <input />
      </Form.Item>
      <PolicyToggleRow
        label={intl.formatMessage({ id: 'routes.lb.enablePolicy' })}
        description={intl.formatMessage({ id: 'routes.lb.enablePolicy.tips' })}
      >
        <Flex component="span" align="center" gap={16}>
          {isPolicy && (
            // `label <checkbox>`, left of the switch; the (?) carries the
            // explanation of what weight does.
            <Flex component="span" align="center" gap={4}>
              <LabelInfo
                label={intl.formatMessage({ id: 'routes.lb.showWeight' })}
                description={intl.formatMessage({
                  id: 'routes.lb.showWeight.tips'
                })}
              />
              <Checkbox
                aria-label={intl.formatMessage({ id: 'routes.lb.showWeight' })}
                checked={showWeight}
                onChange={(e) => setShowWeight(e.target.checked)}
              />
            </Flex>
          )}
          <Switch
            size="small"
            aria-label={intl.formatMessage({ id: 'routes.lb.enablePolicy' })}
            checked={isPolicy}
            onChange={(checked) =>
              onModeChange(
                checked ? LB_FORM_MODE.policy : LB_FORM_MODE.weighted
              )
            }
          />
        </Flex>
      </PolicyToggleRow>
      {isPolicy && (
        <Row gutter={[16, 16]} style={{ marginTop: 'var(--ant-margin-sm)' }}>
          <Col xs={24} md={8}>
            <SessionAffinityFields showWeight={showWeight} />
          </Col>
          <Col xs={24} md={8}>
            <PolicyPluginSection plugin="least-load" showWeight={showWeight} />
          </Col>
          <Col xs={24} md={8}>
            <DecisionServiceFields
              getTargetModelNames={getTargetModelNames}
              showWeight={showWeight}
            />
          </Col>
        </Row>
      )}
    </div>
  );
};

export default LbPolicySection;
