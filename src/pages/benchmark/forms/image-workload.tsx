import { InputNumber, Select } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Col, Form, Row, Typography } from 'antd';
import { useState } from 'react';
import {
  MAX_IMAGE_COUNT,
  MAX_IMAGE_SIDE,
  MAX_TOTAL_IMAGE_PIXELS,
  type BenchmarkImageDataset
} from '../config/image-dataset';

const resolutions = [
  { value: '448x448', width: 448, height: 448 },
  { value: '1280x720', width: 1280, height: 720 },
  { value: '1920x1080', width: 1920, height: 1080 }
];

const fieldStyle = { marginBottom: 12 };
const controlStyle = { width: '100%' };
// Reserve room for localized floating labels while fitting 2 columns inside the 600px drawer.
const fieldColumn = '1 1 14rem';

export default function ImageWorkload({
  className,
  disabled
}: {
  className: string;
  disabled: boolean;
}) {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const fields: BenchmarkImageDataset | undefined = Form.useWatch(
    'dataset_image',
    { form, preserve: true }
  );
  const [useCustomSize, setUseCustomSize] = useState(false);
  const preset = resolutions.find(
    ({ width, height }) => width === fields?.width && height === fields?.height
  );
  const custom = useCustomSize || !preset;
  const t = (key: string) =>
    intl.formatMessage({ id: `benchmark.form.image.${key}` });
  const formatLabel = fields?.format === 'png' ? 'PNG' : 'JPEG';
  const imagePercent =
    typeof fields?.image_request_percent === 'number' &&
    Number.isFinite(fields.image_request_percent) &&
    fields.image_request_percent >= 1 &&
    fields.image_request_percent <= 100
      ? fields.image_request_percent
      : null;
  const complete =
    imagePercent != null &&
    typeof fields?.images_per_request === 'number' &&
    Number.isFinite(fields.images_per_request) &&
    fields.images_per_request >= 1 &&
    typeof fields?.width === 'number' &&
    Number.isFinite(fields.width) &&
    fields.width >= 1 &&
    typeof fields?.height === 'number' &&
    Number.isFinite(fields.height) &&
    fields.height >= 1 &&
    fields?.format != null;
  const pixelsRule = {
    validator: async () => {
      const current = form.getFieldValue('dataset_image') as
        | BenchmarkImageDataset
        | undefined;
      if (
        current &&
        current.width * current.height * current.images_per_request >
          MAX_TOTAL_IMAGE_PIXELS
      ) {
        throw new Error(
          intl.formatMessage(
            { id: 'benchmark.form.image.tooManyPixels' },
            { max: MAX_TOTAL_IMAGE_PIXELS }
          )
        );
      }
    }
  };
  const integerRule = (min: number, max?: number) => ({
    type: 'integer' as const,
    required: true,
    min,
    max,
    message:
      max == null
        ? t('positiveInteger')
        : intl.formatMessage(
            { id: 'benchmark.form.image.integerRange' },
            { min, max }
          )
  });
  const numberField = (
    name: 'image_request_percent' | 'images_per_request' | 'width' | 'height',
    label: string,
    hidden = false,
    max?: number
  ) => (
    <Form.Item
      name={['dataset_image', name]}
      hidden={hidden}
      style={fieldStyle}
      dependencies={
        name === 'images_per_request'
          ? [
              ['dataset_image', 'width'],
              ['dataset_image', 'height']
            ]
          : undefined
      }
      rules={
        name === 'images_per_request'
          ? [integerRule(1, max), pixelsRule]
          : [integerRule(1, max)]
      }
    >
      <InputNumber
        label={t(label)}
        aria-label={t(label)}
        style={controlStyle}
        min={1}
        max={max}
        precision={0}
        disabled={disabled}
        required
      />
    </Form.Item>
  );

  return (
    <div className={className} role="group" aria-label={t('title')}>
      <div className="section-title" style={{ marginBottom: 16 }}>
        <span className="title-label">{t('title')}</span>
      </div>
      <Row gutter={12}>
        <Col flex={fieldColumn}>
          {numberField('image_request_percent', 'percent', false, 100)}
        </Col>
        <Col flex={fieldColumn}>
          {numberField('images_per_request', 'count', false, MAX_IMAGE_COUNT)}
        </Col>
      </Row>
      <Row gutter={12}>
        <Col flex={fieldColumn}>
          <Form.Item
            name={['dataset_image', 'format']}
            style={fieldStyle}
            rules={[{ required: true, message: t('formatRequired') }]}
          >
            <Select
              label={t('format')}
              aria-label={t('format')}
              style={controlStyle}
              disabled={disabled}
              options={[
                { value: 'jpeg', label: 'JPEG' },
                { value: 'png', label: 'PNG' }
              ]}
              required
            />
          </Form.Item>
        </Col>
        <Col flex={fieldColumn}>
          <div style={fieldStyle}>
            <Select
              label={t('resolution')}
              aria-label={t('resolution')}
              style={controlStyle}
              value={custom ? 'custom' : preset?.value}
              disabled={disabled}
              options={[
                ...resolutions.map(({ value, width, height }) => ({
                  value,
                  label: `${width} × ${height}`
                })),
                { value: 'custom', label: t('customResolution') }
              ]}
              onChange={(value) => {
                const size = resolutions.find((item) => item.value === value);
                setUseCustomSize(!size);
                if (size) {
                  form.setFieldValue(['dataset_image', 'width'], size.width);
                  form.setFieldValue(['dataset_image', 'height'], size.height);
                  void form
                    .validateFields([['dataset_image', 'images_per_request']])
                    .catch(() => {});
                }
              }}
            />
          </div>
        </Col>
      </Row>
      <Row gutter={12} style={custom ? undefined : { display: 'none' }}>
        <Col flex={fieldColumn}>
          {numberField('width', 'width', !custom, MAX_IMAGE_SIDE)}
        </Col>
        <Col flex={fieldColumn}>
          {numberField('height', 'height', !custom, MAX_IMAGE_SIDE)}
        </Col>
      </Row>
      {complete && imagePercent != null && (
        <Typography.Text type="secondary" aria-live="polite">
          {intl.formatMessage(
            { id: 'benchmark.form.image.summary' },
            {
              image: imagePercent,
              text: 100 - imagePercent,
              count: fields.images_per_request,
              width: fields.width,
              height: fields.height,
              format: formatLabel
            }
          )}
        </Typography.Text>
      )}
    </div>
  );
}
