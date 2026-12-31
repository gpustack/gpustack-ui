import assert from 'node:assert/strict';
import { test } from 'node:test';
import en from '../../../../locales/en-US/models';
import type { PDResolutionReason } from '../../apis/pd-deployments';
import {
  formatPDFeatureLabel,
  formatPDReasonSetting,
  formatPDResolutionReason
} from '../pd-resolution-reason';

const formatMessage = (
  { id }: { id: string },
  values?: Record<string, string | number>
) => {
  const template = en[id as keyof typeof en];
  assert.ok(template, `Missing en-US locale key: ${id}`);
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    String(values?.[key] ?? '')
  );
};

const unavailable: PDResolutionReason = {
  code: 'feature_unavailable',
  role: 'router',
  setting: 'features',
  message: "Features are unavailable in this recipe: ['hybrid_fallback']."
};

test('uses the same display labels for PD features and reason settings', () => {
  for (const [feature, label] of [
    ['hybrid_fallback', 'Hybrid Fallback'],
    ['kv_event_routing', 'KV Event Routing'],
    ['future_feature', 'future_feature']
  ]) {
    assert.equal(formatPDFeatureLabel(feature, formatMessage), label);
    assert.equal(formatPDReasonSetting(feature, formatMessage), label);
  }
});

test('localizes the recipe rejection for Hybrid Fallback with or without structured params', () => {
  for (const params of [undefined, { features: 'hybrid_fallback' }]) {
    assert.deepEqual(
      formatPDResolutionReason({ ...unavailable, params }, formatMessage),
      {
        ...unavailable,
        params,
        role: null,
        setting: '',
        message: en['models.form.pd.preview.hybridFallbackRecipeUnavailable']
      }
    );
  }
});

test('localizes recognized names in a multi-feature rejection and retains unknown names', () => {
  const message =
    "Features are unavailable in this recipe: ['hybrid_fallback', 'kv_event_routing', 'future_feature'].";
  for (const params of [
    undefined,
    { features: 'hybrid_fallback, kv_event_routing,  future_feature ' }
  ]) {
    const reason = formatPDResolutionReason(
      { ...unavailable, message, params },
      formatMessage
    );
    assert.equal(
      reason.message,
      'Features unavailable in this recipe: Hybrid Fallback, KV Event Routing, future_feature.'
    );
    assert.equal(reason.setting, '');
  }
});
