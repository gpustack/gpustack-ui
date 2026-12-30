import { systemConfigAtom } from '@/atoms/system';
import { ThemeTag, useSubmitLock } from '@gpustack/core-ui';
import { history } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Alert, App, Button, Flex, Spin, Tooltip, Typography } from 'antd';
import { useAtomValue } from 'jotai';
import { useEffect, useRef, useState } from 'react';
import Authentication, { LoginPreview } from '../authentication';
import { secrets } from '../config';
import {
  buildUpdate,
  editDraft,
  editable,
  hasProviderEdits,
  initialDraft,
  secretSet,
  targetChanged,
  validateDraft
} from '../config/draft';
import type {
  Capability,
  FieldErrors,
  GroupKey,
  Setting,
  Values
} from '../config/types';
import Observability from '../observability';
import {
  isSettingKeyUnavailable,
  isValidationConflict,
  readSetting,
  responseStatus,
  saveSetting,
  settingErrorMessage,
  testSetting
} from '../services/system-settings';
import {
  EditorFooter,
  EditorHeader,
  EditorPanels,
  type PanelNavigation,
  useEditorStyles
} from './editor-layout';
import { useSettingText } from './fields';

type GroupState = {
  base: Setting;
  edits?: Values;
  errors?: FieldErrors;
  conflict?: boolean;
  error?: string;
};
type Snapshot = GroupState | 'loadFailed' | 'conflict' | 'keyUnavailable';
type Notice = {
  type: 'success' | 'error' | 'warning';
  title: string;
};

// The Umi history blocker also registers beforeunload for full page exits.
export function useDiscard(dirty: boolean, busy: boolean, reset: () => void) {
  const { modal } = App.useApp();
  const t = useSettingText();
  const guard = useMemoizedFn((proceed: () => void) => {
    if (busy) return;
    if (!dirty) {
      proceed();
      return;
    }
    modal.confirm({
      content: t('common.tips.cancel'),
      okText: t('discard'),
      cancelText: t('continue'),
      okButtonProps: { danger: true },
      onOk: proceed
    });
  });
  const discard = useMemoizedFn(reset);
  useEffect(() => {
    if (!dirty) return;
    const unblock = history.block(({ retry, location }) => {
      const proceed = () => {
        unblock();
        retry();
      };
      // Allow the request interceptor to terminate expired sessions.
      if (location.pathname.endsWith('/login')) proceed();
      else
        guard(() => {
          discard();
          proceed();
        });
    });
    return unblock;
  }, [dirty, guard, discard]);
  return guard;
}

export function readOnlyTitle(setting: Setting) {
  if (setting.source === 'deployment') return 'managed';
  return setting.locked_by ? 'upgradeReadOnly' : 'readOnly';
}

function panelIcon(key: GroupKey) {
  if (key === 'trace_export') return 'icon-track';
  return key === 'log_export' ? 'icon-logs' : 'icon-database-outlined';
}

function hintKey(setting: Setting) {
  if (setting.hint === 'review_required') return setting.hint;
  if (
    setting.hint &&
    (setting.key === 'trace_export' || setting.key === 'log_export')
  ) {
    return setting.key + '.' + setting.hint;
  }
  return undefined;
}

function getForm(group: Capability, state: GroupState) {
  const { fields } = group;
  const { base, edits } = state;
  const draft = edits ?? initialDraft(base, fields);
  const update = buildUpdate(base, fields, draft);
  const dirty =
    Object.keys(update.changes).length > 0 ||
    secrets.some((name) => typeof draft[name] === 'string');
  const keyMissing =
    editable(base) &&
    base.key_ready === false &&
    fields.some((name) => secrets.includes(name)) &&
    draft.provider !== 'cas';
  const needsKey =
    keyMissing &&
    secrets.some((name) =>
      draft[name] === undefined
        ? secretSet(base, draft, name)
        : typeof update.changes[name] === 'string'
    );
  return { ...group, ...state, draft, update, dirty, keyMissing, needsKey };
}

type Form = ReturnType<typeof getForm>;

export default function Editor({ groups }: { groups: Capability[] }) {
  const { styles } = useEditorStyles();
  const t = useSettingText();
  const { modal } = App.useApp();
  const externalUrl = useAtomValue(systemConfigAtom)?.server_external_url;
  const origin = window.location.origin;
  const auth = groups[0].key === 'authentication';
  const [snapshots, setSnapshots] = useState<
    Partial<Record<GroupKey, Snapshot>>
  >({});
  const [notice, setNotice] = useState<Notice>();
  const [signing, setSigning] = useState(false);
  const [open, setOpen] = useState<string[]>(() =>
    auth ? ['basic', 'identity', 'mapping'] : groups.map(({ key }) => key)
  );
  const [testing, setTesting] = useState<GroupKey>();
  const lock = useSubmitLock();
  const body = useRef<HTMLDivElement>(null);
  const navigation = useRef<PanelNavigation>(null);
  const sequence = useRef<Partial<Record<GroupKey, symbol>>>({});

  const forms = groups.flatMap((group) => {
    const state = snapshots[group.key];
    return typeof state === 'object' ? [getForm(group, state)] : [];
  });
  const pending = forms.filter((form) => form.dirty);
  const dirty = pending.length > 0;

  function replace(key: GroupKey, state?: Snapshot) {
    setSnapshots((prev) => ({ ...prev, [key]: state }));
  }
  async function load(key: GroupKey) {
    const version = Symbol(key);
    sequence.current[key] = version;
    replace(key);
    let result: Snapshot;
    try {
      result = { base: await readSetting(key) };
    } catch (error) {
      if (isSettingKeyUnavailable(error)) result = 'keyUnavailable';
      else result = responseStatus(error) === 409 ? 'conflict' : 'loadFailed';
    }
    if (sequence.current[key] === version) replace(key, result);
  }
  useEffect(() => {
    groups.forEach(({ key }) => void load(key));
    return () => {
      sequence.current = {};
    };
  }, [groups]);

  function reset() {
    setNotice(undefined);
    for (const { key, base, conflict } of forms) {
      if (conflict) void load(key);
      else replace(key, { base });
    }
  }
  const guard = useDiscard(dirty, lock.loading, reset);

  function change(form: Form, name: string, value: Values[string]) {
    const { key, base, fields, draft, conflict, dirty } = form;
    if (!editable(base) || conflict || lock.loading) return;
    const apply = () => {
      if (name === 'provider') {
        setSigning(false);
        setOpen(['basic', 'identity', 'mapping']);
      }
      setNotice(undefined);
      replace(key, {
        base,
        edits: editDraft(base, fields, draft, name, value, origin, externalUrl)
      });
    };
    if (
      (name === 'enabled' && !value && dirty) ||
      (name === 'provider' &&
        value !== draft.provider &&
        hasProviderEdits(base, fields, draft, origin, externalUrl))
    )
      guard(apply);
    else apply();
  }

  function reveal(key: GroupKey) {
    if (auth) return;
    setOpen((current) => (current.includes(key) ? current : [...current, key]));
    navigation.current?.handleTargetChange(key);
  }

  function validate({ key, base, fields, draft, edits }: Form) {
    const errors = validateDraft(base, fields, draft, externalUrl);
    const first = Object.keys(errors)[0];
    if (!first) return true;
    replace(key, { base, edits, errors });
    setNotice({ type: 'error', title: t('checkFields') });
    if (auth) {
      setOpen(['basic', 'identity', 'mapping']);
      if (
        [
          'saml_idp_logout_url',
          'saml_sp_slo_url',
          'saml_sp_x509_cert',
          'saml_sp_private_key'
        ].some((name) => errors[name])
      )
        setSigning(true);
      requestAnimationFrame(() =>
        body.current
          ?.querySelector('[data-setting="' + first + '"]')
          ?.scrollIntoView({ block: 'center' })
      );
    } else reveal(key);
    return false;
  }

  function confirmation(targets: Form[]) {
    const stopped = targets.filter(
      ({ base, draft }) => base.value.enabled && !draft.enabled
    );
    const { key, base, draft, update } = targets[0];
    if (targets.length === 1 && stopped.length) {
      return {
        title: t('stop', { name: t(key) }),
        content: t(key + '.stop'),
        danger: true
      };
    }
    if (auth) {
      const changed =
        targetChanged(base, draft) ||
        [
          'external_auth_name',
          'cas_username_attribute',
          'saml_sp_attribute_prefix',
          'cas_validate_endpoint',
          'oidc_skip_userinfo'
        ].some((name) => name in update.changes);
      return base.value.provider && changed
        ? {
            title: t('changeIdentity'),
            content: t('identityWarning'),
            danger: false
          }
        : undefined;
    }

    const exports = targets.filter(
      ({ key, draft, base }) =>
        key !== 'log_query' &&
        draft.enabled &&
        (!base.value.enabled || targetChanged(base, draft))
    );
    if (!exports.length && !stopped.length) return undefined;
    return {
      title: stopped.length
        ? t('common.confirm.title', { action: t('common.button.save') })
        : t('changeTarget'),
      danger: stopped.length > 0,
      content: (
        <Flex vertical gap="small">
          {exports.length > 0 && (
            <Typography.Text>{t('externalWarning')}</Typography.Text>
          )}
          {exports.map(({ key, draft }) => (
            <Flex key={key} vertical>
              <Typography.Text strong>{t(key)}</Typography.Text>
              <Typography.Text style={{ overflowWrap: 'anywhere' }}>
                {draft.endpoint}
              </Typography.Text>
            </Flex>
          ))}
          {stopped.length > 0 && (
            <Typography.Text strong>
              {t('stop', {
                name: stopped.map(({ key }) => t(key)).join(' / ')
              })}
            </Typography.Text>
          )}
        </Flex>
      )
    };
  }

  async function submitGroup(form: Form, test: boolean) {
    const { key, base, edits, draft, update } = form;
    const testLabel = 'test.' + (auth ? draft.provider : key);
    replace(key, { base, edits });
    try {
      if (test) {
        const result = await testSetting(key, update);
        setNotice({
          type: result.ok ? 'success' : 'error',
          title: t(testLabel + (result.ok ? '.success' : '.failure'))
        });
        return base;
      }
      const saved = await saveSetting(key, update);
      replace(key, { base: saved });
      return saved;
    } catch (error) {
      if (isSettingKeyUnavailable(error)) {
        replace(key, { base, edits, error: t('keyUnavailable') });
      } else if (auth && isValidationConflict(error)) {
        replace(key, { base, edits, error: t('identityConflict') });
      } else if (responseStatus(error) === 409) {
        replace(key, { base, edits, conflict: true });
      } else {
        replace(key, {
          base,
          edits,
          error: test
            ? t(testLabel + '.failure')
            : settingErrorMessage(error) || t('saveFailed')
        });
      }
      return undefined;
    }
  }

  function submit(test?: Form) {
    const targets = test ? [test] : pending;
    if (
      lock.loading ||
      !targets.length ||
      (test && (!test.supports_test || !test.draft.enabled)) ||
      targets.some(
        (form) =>
          !editable(form.base) || form.conflict || (!test && form.needsKey)
      ) ||
      !targets.every(validate)
    )
      return;

    const send = () =>
      lock.guard(
        () =>
          void lock.run(async () => {
            setTesting(test?.key);
            setNotice(undefined);
            try {
              const results = await Promise.all(
                targets.map((form) => submitGroup(form, !!test))
              );
              const failed = results.findIndex((result) => !result);
              if (failed !== -1) {
                if (results.some(Boolean))
                  setNotice({ type: 'warning', title: t('partialSave') });
                reveal(targets[failed].key);
              } else if (!test) {
                const enabledExport = results.every(
                  (result) =>
                    result &&
                    (result.key === 'trace_export' ||
                      result.key === 'log_export') &&
                    result.value.enabled &&
                    result.managed_export_enabled !== false &&
                    !result.hint
                );
                setNotice({
                  type: 'success',
                  title: t(enabledExport ? 'exportSaved' : 'saved')
                });
              }
            } finally {
              setTesting(undefined);
            }
          })
      );

    const warning = test ? undefined : confirmation(targets);
    if (!warning) return send();
    modal.confirm({
      className: styles.confirm,
      title: warning.title,
      content: warning.content,
      okText: t('common.button.save'),
      cancelText: t('common.button.cancel'),
      okButtonProps: { danger: warning.danger },
      onOk: send
    });
  }

  function feedback(form: Form) {
    if (form.conflict) {
      const refresh = () => {
        setNotice(undefined);
        void load(form.key);
      };
      return (
        <Alert
          type="warning"
          showIcon
          title={t('conflict')}
          action={
            <Button
              size="small"
              disabled={lock.loading}
              onClick={() => (form.dirty ? guard(refresh) : refresh())}
            >
              {t('common.button.refresh')}
            </Button>
          }
        />
      );
    }
    return form.error && <Alert showIcon type="error" title={form.error} />;
  }

  function renderForm(key: GroupKey, form?: Form) {
    const snapshot = snapshots[key];
    if (!form)
      return typeof snapshot === 'string' ? (
        <Alert
          showIcon
          type="error"
          title={t(snapshot)}
          action={
            <Button size="small" onClick={() => void load(key)}>
              {t('common.button.retry')}
            </Button>
          }
        />
      ) : (
        <Spin />
      );

    const { base, draft, fields, errors, conflict, keyMissing } = form;
    const props = {
      base,
      fields,
      draft,
      disabled: !editable(base) || !!conflict || lock.loading,
      errors: errors ?? {},
      change: (name: string, value: Values[string]) => change(form, name, value)
    };
    const hint = hintKey(base);
    return (
      <Flex vertical gap="middle">
        {!auth && feedback(form)}
        {!editable(base) && (
          <Alert
            type="info"
            showIcon
            title={t(readOnlyTitle(base))}
            description={base.locked_by?.join(', ')}
          />
        )}
        {keyMissing && (
          <Alert showIcon type="warning" title={t('keyRequired')} />
        )}
        {hint &&
          (draft.enabled ||
            hint === 'review_required' ||
            (base.hint === 'setup_required' &&
              base.managed_export_enabled === false)) && (
            <Alert showIcon type="warning" title={t(hint)} />
          )}
        {auth ? (
          <Authentication
            {...props}
            externalUrl={externalUrl}
            open={open}
            setOpen={setOpen}
            signing={signing}
            setSigning={setSigning}
          />
        ) : (
          <Observability {...props} />
        )}
      </Flex>
    );
  }

  return (
    <Flex vertical className={styles.editor} gap="middle">
      <EditorHeader
        title={t(auth ? 'authentication' : 'observability')}
        description={t(
          auth ? 'authentication.description' : 'observability.description'
        )}
        dirty={dirty}
      >
        {auth && forms[0] && <LoginPreview draft={forms[0].draft} />}
      </EditorHeader>
      <div ref={body} className={styles.body}>
        {auth ? (
          renderForm('authentication', forms[0])
        ) : (
          <EditorPanels
            open={open}
            setOpen={setOpen}
            navigation={navigation}
            panels={groups.map(({ key }) => {
              const form = forms.find((item) => item.key === key);
              const draft = form?.draft;
              return {
                key,
                icon: panelIcon(key),
                label: t(key),
                badge: key !== 'log_query' && (
                  <ThemeTag color="blue" style={{ fontSize: 11, height: 20 }}>
                    {t('experimental')}
                  </ThemeTag>
                ),
                summary: draft && (
                  <>
                    {t(
                      draft.enabled
                        ? 'common.status.enabled'
                        : 'common.status.disabled'
                    )}{' '}
                    {form.dirty ? t('unsaved') : draft.endpoint || draft.url}
                  </>
                ),
                children: <div data-group={key}>{renderForm(key, form)}</div>
              };
            })}
          />
        )}
      </div>
      {auth && forms[0] && feedback(forms[0])}
      {notice && <Alert showIcon {...notice} />}
      {forms.length > 0 && (
        <EditorFooter
          readOnly={!forms.some((form) => editable(form.base))}
          cancelDisabled={!dirty || lock.loading}
          saveDisabled={
            !dirty ||
            lock.loading ||
            pending.some((form) => form.conflict || form.needsKey)
          }
          saving={lock.loading && !testing}
          onCancel={() => guard(reset)}
          onSave={() => submit()}
        >
          <Flex gap="small" wrap>
            {forms.map((form) => {
              const { key, base, draft, supports_test } = form;
              if (!editable(base) || !supports_test || !draft.enabled)
                return null;
              return (
                <Tooltip
                  key={key}
                  title={t(auth ? 'authTestHint' : 'testHint')}
                >
                  <Button
                    disabled={form.conflict || lock.loading}
                    loading={testing === key}
                    onClick={() => submit(form)}
                  >
                    {t(draft.provider === 'saml' ? 'validate' : key + '.test')}
                  </Button>
                </Tooltip>
              );
            })}
          </Flex>
        </EditorFooter>
      )}
    </Flex>
  );
}
