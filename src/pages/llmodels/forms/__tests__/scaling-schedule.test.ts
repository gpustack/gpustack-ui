import { CronExpressionParser } from 'cron-parser';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ScalingSchedule } from '../../config/types';
import { getReplicasUpdate } from '../../utils/manual-scaling';
import {
  getScalingSchedulePayload,
  hasScalingScheduleConfig
} from '../scaling-schedule';
import {
  canPreviewScalingScheduleCron,
  getScalingSchedulePreviewCron
} from '../scaling-schedule-preview';
import {
  canSaveDisabledScalingSchedule,
  canSaveScalingScheduleCron,
  canSubmitEnabledScalingSchedule,
  getScalingScheduleCronError
} from '../scaling-schedule-validation';

const schedule: ScalingSchedule = {
  enabled: true,
  baseline_replicas: 2,
  rules: [
    {
      start_cron: '0 9 * * *',
      duration_seconds: 28800,
      replicas: 3,
      name: 'daytime'
    }
  ]
};

test('a deployment switched to manual scaling retains its disabled plan through both form submission stages', () => {
  const stopped = getReplicasUpdate(
    { replicas: 3, scaling_schedule: schedule },
    0
  );
  const formPayload = getScalingSchedulePayload(stopped.scaling_schedule, 0);
  const editPayload = getScalingSchedulePayload(formPayload, 0);
  assert.deepEqual(editPayload, { ...schedule, enabled: false });
  assert.equal(hasScalingScheduleConfig(editPayload), true);
  assert.equal(schedule.enabled, true);
});

test('editing a manual target leaves the saved baseline and rules intact', () => {
  const disabled = { ...schedule, enabled: false };
  assert.deepEqual(getScalingSchedulePayload(disabled, 8), disabled);
});

test('an enabled plan submits the top replica value as its baseline', () => {
  assert.deepEqual(getScalingSchedulePayload(schedule, 5), {
    ...schedule,
    baseline_replicas: 5
  });
  assert.equal(schedule.baseline_replicas, 2);
});

for (const empty of [undefined, null, { enabled: false, rules: [] }]) {
  test(`a deployment with no saved plan submits null (${String(empty)})`, () => {
    assert.equal(getScalingSchedulePayload(empty, 1), null);
    assert.equal(hasScalingScheduleConfig(empty), false);
  });
}

test('a disabled plan preserves a zero baseline even without rules', () => {
  const disabled = { enabled: false, baseline_replicas: 0, rules: [] };
  assert.deepEqual(getScalingSchedulePayload(disabled, 5), disabled);
  assert.equal(hasScalingScheduleConfig(disabled), true);
});

test('disabled drafts retain schema-compatible incomplete rules before activation', () => {
  const draft = {
    enabled: false,
    rules: [{ start_cron: '', duration_seconds: null, replicas: 1 }]
  };
  assert.deepEqual(getScalingSchedulePayload(draft, 5), draft);
  assert.equal(hasScalingScheduleConfig(draft), true);
});

for (const invalid of [
  { start_cron: 'invalid cron', replicas: null },
  { start_cron: '0 9 * * * *' },
  { start_cron: '0 0 8 * * *' },
  { start_cron: '0 0 30 2 *', replicas: -1 },
  { start_cron: '0 9 * * 5L' },
  { replicas: 1.5, duration_seconds: 0 },
  { replicas: undefined, duration_seconds: 367 * 24 * 3600 }
]) {
  test(`unconfirmed drafts require an explicit decision without altering fields (${JSON.stringify(invalid)})`, () => {
    const draft = {
      ...schedule,
      enabled: false,
      rules: [{ ...schedule.rules[0], ...invalid }]
    } as ScalingSchedule;
    const config = getScalingSchedulePayload(draft, 5)!;
    assert.equal(config.enabled, false);
    assert.equal(config.baseline_replicas, 2);
    assert.deepEqual(config, draft);
    assert.equal(canSaveDisabledScalingSchedule(draft, schedule), false);
    assert.deepEqual(getScalingSchedulePayload(config, 5), config);
    assert.deepEqual(draft.rules[0], { ...schedule.rules[0], ...invalid });
    assert.deepEqual(
      getScalingSchedulePayload({ ...draft, enabled: true }, 5)?.rules,
      draft.rules
    );
  });
}

for (const cron of ['0 9 * * * 30', '0 9 * * L5', '@daily']) {
  test(`saved cron survives both submission stages and enabling on edit (${cron})`, () => {
    const original = {
      ...schedule,
      enabled: false,
      rules: [{ ...schedule.rules[0], start_cron: cron }]
    };
    const config = getScalingSchedulePayload(original, 5)!;
    assert.deepEqual(getScalingSchedulePayload(config, 5), original);
    assert.equal(canSaveDisabledScalingSchedule(config, original), true);
    assert.equal(
      canSubmitEnabledScalingSchedule({ ...config, enabled: true }, original),
      true
    );
    assert.deepEqual(
      getScalingSchedulePayload({ ...config, enabled: true }, 2)?.rules,
      original.rules
    );
    assert.equal(original.rules[0].start_cron, cron);
  });
}

test('preview follows backend 5-field weekday semantics', () => {
  assert.equal(
    CronExpressionParser.parse(getScalingSchedulePreviewCron('0 9 * * L5'), {
      tz: 'UTC',
      currentDate: '2026-10-12T00:00:00Z'
    })
      .next()
      .toISOString(),
    '2026-10-30T09:00:00.000Z'
  );
  assert.equal(canPreviewScalingScheduleCron('0 9 * * L5'), true);
});

for (const cron of [
  '0 9 * * * *',
  '0 0 8 * * *',
  '0 9 * * * 30',
  '0 9 * * * * *'
]) {
  test(`crons with more than five fields are rejected and not previewed (${cron})`, () => {
    assert.equal(getScalingScheduleCronError(cron), 'fiveFields');
    assert.equal(canPreviewScalingScheduleCron(cron), false);
    assert.equal(canSaveScalingScheduleCron(cron), false);
    const enabledDraft = {
      ...schedule,
      rules: [{ ...schedule.rules[0], start_cron: cron }]
    };
    assert.equal(canSubmitEnabledScalingSchedule(enabledDraft), false);
    assert.equal(
      canSaveDisabledScalingSchedule({ ...enabledDraft, enabled: false }, null),
      false
    );
  });
}

test('an unavailable preview cannot invalidate an unchanged saved expression', () => {
  const original = {
    ...schedule,
    rules: [{ ...schedule.rules[0], start_cron: '@daily' }]
  };
  assert.equal(canPreviewScalingScheduleCron('@daily'), false);
  assert.equal(canSaveDisabledScalingSchedule(original, original), true);
  assert.equal(canSaveDisabledScalingSchedule(original, null), true);
});

for (const cron of [
  'H 9 * * *',
  'H(1-10) 9 * * *',
  'H/5 9 * * *',
  '0 9 * * * H'
]) {
  test(`hashed expressions cannot be previewed or submitted without a hash id (${cron})`, () => {
    assert.equal(canPreviewScalingScheduleCron(cron), false);
    assert.equal(canSaveScalingScheduleCron(cron), false);
    const draft = {
      ...schedule,
      enabled: false,
      rules: [{ ...schedule.rules[0], start_cron: cron }]
    };
    assert.equal(canSaveDisabledScalingSchedule(draft, schedule), false);
    assert.equal(
      canSubmitEnabledScalingSchedule({ ...draft, enabled: true }, schedule),
      false
    );
    assert.equal(draft.rules[0].start_cron, cron);
  });
}

for (const cron of [
  '@midnight',
  '@hourly',
  '@daily',
  '@weekly',
  '@monthly',
  '@yearly',
  '@annually',
  '@DAILY'
]) {
  test(`backend aliases can be saved independently of preview (${cron})`, () => {
    assert.equal(canPreviewScalingScheduleCron(cron), false);
    assert.equal(canSaveScalingScheduleCron(cron), true);
    const draft = {
      ...schedule,
      rules: [{ ...schedule.rules[0], start_cron: cron }]
    };
    assert.equal(canSaveDisabledScalingSchedule(draft, null), true);
    assert.equal(canSubmitEnabledScalingSchedule(draft), true);
    assert.equal(
      getScalingSchedulePayload(draft, 2)?.rules[0].start_cron,
      cron
    );
  });
}

for (const cron of [
  '0 9 * * *',
  ' 0 9 * * * ',
  '0   9   *   *   *',
  '0 9 * * MON-FRI',
  '0 9 * JAN-MAR *',
  '0 9 ? * *',
  '0 9 * * ?',
  '0 9 ? * ?',
  '0 9 L * *',
  '0 9 * * L5',
  '0 9 * * L1,L5',
  '0 9 * * 5#3',
  '0 9 * * FRI#3',
  '0 0 29 2 *'
]) {
  test(`standard 5-field backend expressions are valid and previewable (${cron})`, () => {
    assert.equal(getScalingScheduleCronError(cron), null);
    assert.equal(canSaveScalingScheduleCron(cron), true);
    assert.equal(canPreviewScalingScheduleCron(cron), true);
  });
}

for (const cron of [
  'R 9 * * *',
  'R(1-10) 9 * * *',
  'R/5 9 * * *',
  '0 9 1-L * *',
  '0 9 * * 5#1,5#3',
  '0 9 * * L5,5#3',
  '0 9 * * mon-fri#1',
  '0 9 * * 1-0'
]) {
  test(`croniter-supported 5-field extensions can be saved without false rejection (${cron})`, () => {
    assert.equal(getScalingScheduleCronError(cron), null);
    assert.equal(canSaveScalingScheduleCron(cron), true);
    const draft = {
      ...schedule,
      rules: [{ ...schedule.rules[0], start_cron: cron }]
    };
    assert.equal(canSubmitEnabledScalingSchedule(draft), true);
  });
}

for (const cron of [
  '   ',
  'invalid cron',
  '0 9 * *',
  ' @daily ',
  '@reboot',
  '0 9 * * 5L',
  '0 9 * * 1,L5',
  '0 9 * * 1,5#3',
  '0 9 * * 5#6',
  '0 9 * * 5#0',
  '0 9 L-3 * *',
  '0 9 15W * *',
  '? 9 * * *',
  '0 9 * ? *',
  '0 9 * * ?/2',
  '0 0 30 2 *',
  '60 9 * * *',
  '0 24 * * *',
  'R/0 9 * * *',
  'R(10-5) 9 * * *',
  'R(0-60) 9 * * *'
]) {
  test(`backend-incompatible drafts cannot be saved or previewed (${cron})`, () => {
    assert.equal(getScalingScheduleCronError(cron), 'invalid');
    assert.equal(canSaveScalingScheduleCron(cron), false);
    assert.equal(canPreviewScalingScheduleCron(cron), false);
    const draft = {
      ...schedule,
      rules: [{ ...schedule.rules[0], start_cron: cron }]
    };
    assert.equal(canSubmitEnabledScalingSchedule(draft), false);
  });
}

test('unchanged legacy 6-field saved syntax remains intact on edit while new edits are rejected', () => {
  const original = {
    ...schedule,
    enabled: false,
    rules: [{ ...schedule.rules[0], start_cron: '0 9 * * * 30' }]
  };
  assert.equal(canSaveScalingScheduleCron(original.rules[0].start_cron), false);
  assert.equal(
    canPreviewScalingScheduleCron(original.rules[0].start_cron),
    false
  );
  assert.equal(
    canSubmitEnabledScalingSchedule({ ...original, enabled: true }, original),
    true
  );
  assert.equal(
    canSubmitEnabledScalingSchedule({ ...original, enabled: true }, null),
    false
  );
  assert.equal(canSaveDisabledScalingSchedule(original, original), true);
  assert.deepEqual(getScalingSchedulePayload(original, 2), original);
});

for (const incomplete of [
  { replicas: null },
  { duration_seconds: null },
  { start_cron: '' }
]) {
  test(`enabled plans cannot submit incomplete rules (${JSON.stringify(incomplete)})`, () => {
    const draft = {
      ...schedule,
      rules: [{ ...schedule.rules[0], ...incomplete }]
    } as ScalingSchedule;
    assert.equal(canSubmitEnabledScalingSchedule(draft), false);
  });
}

for (const paused of [true, false]) {
  test(`configuration payload excludes schedule execution state (${paused})`, () => {
    const config = getScalingSchedulePayload({ ...schedule, paused }, 2);
    assert.deepEqual(config, schedule);
  });
}

test('completing a payload twice, as an edit does, changes nothing', () => {
  for (const input of [
    null,
    undefined,
    { ...schedule, enabled: false },
    { ...schedule, enabled: true, paused: true }
  ]) {
    const once = getScalingSchedulePayload(input as any, 2);
    assert.deepEqual(getScalingSchedulePayload(once, 2), once);
  }
});
