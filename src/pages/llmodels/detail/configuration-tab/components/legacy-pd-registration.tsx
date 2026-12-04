import { useSubmitLock } from '@gpustack/core-ui';
import { Link, useIntl } from '@umijs/max';
import { Alert, Button, Flex, Modal, Typography } from 'antd';
import { useState } from 'react';
import { registerLegacyDeployment } from '../../../components/deployment/revisions/services';
import type { PDLegacyStatus } from '../../../config/types';

export default function LegacyPDRegistration({
  modelId,
  registration,
  onRegistered
}: {
  modelId: number;
  registration?: PDLegacyStatus | null;
  onRegistered: () => void;
}) {
  const intl = useIntl();
  const text = (key: string) =>
    intl.formatMessage({ id: `models.revisions.legacy.${key}` });
  const [review, setReview] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState<string>();
  const { loading, guard, run } = useSubmitLock();
  if (!registration) return null;
  const canRegister = registration.status === 'incomplete' && !unavailable;
  const hasMissing = registration.missing.length > 0;

  const renderFacts = (field: 'known' | 'missing') => (
    <Flex key={field} vertical gap={4}>
      <Typography.Text strong>{text(field)}</Typography.Text>
      {registration[field].length ? (
        <ul>
          {registration[field].map((fact) => (
            <li key={fact} style={{ overflowWrap: 'anywhere' }}>
              {fact}
            </li>
          ))}
        </ul>
      ) : (
        <Typography.Text type="secondary">—</Typography.Text>
      )}
    </Flex>
  );

  const register = () => {
    if (!canRegister) return;
    guard(() => {
      void run(async () => {
        setError(undefined);
        try {
          await registerLegacyDeployment(modelId);
          setReview(false);
          onRegistered();
        } catch (error: any) {
          const response = error?.response;
          if (
            response?.status === 405 ||
            (response?.status === 404 && !response?.data?.message)
          ) {
            setUnavailable(true);
            setReview(false);
          } else {
            setError(response?.data?.message || text('failed'));
          }
        }
      });
    });
  };

  return (
    <Flex vertical gap={4} style={{ marginBlockStart: 8 }}>
      <Typography.Text
        type={registration.status === 'registered' ? 'secondary' : 'warning'}
      >
        {text(registration.status)}
      </Typography.Text>
      {registration.status === 'stopped' && (
        <Link to={`/models/deployments?previewPDStart=${modelId}`}>
          {text('previewStart')}
        </Link>
      )}
      {hasMissing && registration.status !== 'stopped' && (
        <Typography.Text type="secondary">
          {text('previewBeforeRestart')}
        </Typography.Text>
      )}
      {hasMissing &&
        registration.status !== 'incomplete' &&
        renderFacts('missing')}
      {canRegister && (
        <Button
          type="link"
          size="small"
          style={{ paddingInline: 0, alignSelf: 'flex-start' }}
          onClick={() => setReview(true)}
        >
          {text('review')}
        </Button>
      )}
      <Modal
        title={text('review')}
        open={review && canRegister}
        onCancel={() => {
          if (loading) return;
          setError(undefined);
          setReview(false);
        }}
        onOk={register}
        okText={text('register')}
        confirmLoading={loading}
        mask={{ closable: !loading }}
        keyboard={!loading}
      >
        <Flex vertical gap="small">
          <Typography.Text>{text('description')}</Typography.Text>
          {renderFacts('known')}
          {renderFacts('missing')}
          {error && <Alert type="error" showIcon title={error} />}
        </Flex>
      </Modal>
    </Flex>
  );
}
