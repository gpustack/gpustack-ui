import { systemConfigAtom } from '@/atoms/system';
import { useArchiveStorage } from '@/pages/benchmark/components/archive-storage-settings';
import { useSubmitLock } from '@gpustack/core-ui';
import {
  Alert,
  Button,
  Col,
  Divider,
  Flex,
  Row,
  Select,
  Spin,
  Switch,
  Typography
} from 'antd';
import { useSetAtom } from 'jotai';
import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { readOnlyTitle, useDiscard } from '../components/editor';
import {
  EditorFooter,
  EditorHeader,
  EditorPanels,
  type PanelNavigation,
  useEditorStyles
} from '../components/editor-layout';
import { useFields, useSettingText } from '../components/fields';
import {
  buildUpdate,
  editable,
  initialDraft,
  validateDraft
} from '../config/draft';
import type {
  Capability,
  FieldErrors,
  FormProps,
  GroupKey,
  Setting,
  SettingUpdate,
  Values
} from '../config/types';
import {
  readSetting,
  responseStatus,
  saveSetting,
  settingErrorMessage
} from '../services/system-settings';
import Updates from './updates';

const logLevels = ['TRACE', 'DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL'];
const noticeTypes = {
  saved: 'success',
  partialSave: 'warning',
  checkFields: 'error'
} as const;

function Control(props: FormProps) {
  const { styles } = useEditorStyles();
  const t = useSettingText();
  const id = useId();
  const { input, select, toggle } = useFields(props);
  const { fields, draft, disabled, errors, change } = props;
  if (fields.includes('log_level'))
    return (
      <Flex vertical gap="middle">
        <Flex align="center" justify="space-between" gap="middle">
          <Flex vertical gap={4}>
            <Typography.Text strong>{t('debug')}</Typography.Text>
            <Typography.Text type="secondary">
              {t('server_logging.description')}
            </Typography.Text>
          </Flex>
          <Switch
            aria-label={t('debug')}
            checked={draft.log_level === 'DEBUG' || draft.log_level === 'TRACE'}
            disabled={disabled}
            onChange={(checked) =>
              change('log_level', checked ? 'DEBUG' : 'INFO')
            }
          />
        </Flex>
        <Divider className={styles.logDivider} />
        {select('log_level', logLevels, true)}
      </Flex>
    );
  if (props.base.key === 'provider_test_egress_allowlist') {
    const entries = Array.isArray(draft.provider_test_egress_allowlist)
      ? draft.provider_test_egress_allowlist
      : [];
    const issue = errors.provider_test_egress_allowlist;
    return (
      <Flex vertical gap="middle">
        <Flex
          vertical
          gap="small"
          data-setting="provider_test_egress_allowlist"
        >
          <label htmlFor={id + 'provider_test_egress_allowlist'}>
            {t('provider_test_egress_allowlist')}
          </label>
          <Select
            id={id + 'provider_test_egress_allowlist'}
            mode="tags"
            open={false}
            suffixIcon={null}
            tokenSeparators={[',', '\n', ' ']}
            aria-label={t('provider_test_egress_allowlist')}
            aria-invalid={!!issue}
            status={issue ? 'error' : undefined}
            disabled={disabled}
            value={entries}
            placeholder="10.0.1.0/24, 192.168.10.20, vllm.internal.corp"
            onChange={(values) => {
              const cleaned = Array.from(
                new Set(values.map((v) => v.trim()).filter(Boolean))
              );
              change('provider_test_egress_allowlist', cleaned);
            }}
          />
          {issue && (
            <Typography.Text type="danger" role="alert">
              {t(issue)}
            </Typography.Text>
          )}
          <Typography.Text type="secondary">
            {t('provider_test_egress_allowlist.description')}
          </Typography.Text>
        </Flex>
        {fields.includes('strict') && (
          <>
            <Divider className={styles.logDivider} />
            {toggle(
              'strict',
              'provider_test_egress_allowlist.strict.description',
              'provider_test_egress_allowlist.strict'
            )}
            {!!draft.strict && (
              <Alert
                type="warning"
                showIcon
                title={t('provider_test_egress_allowlist.strictWarning')}
              />
            )}
          </>
        )}
      </Flex>
    );
  }
  return (
    <Flex vertical gap="small">
      {input(fields[0], {
        placeholder:
          fields[0] === 'server_external_url'
            ? 'https://gpustack.example.com'
            : 'registry.example.com:5000/project'
      })}
      <Typography.Text type="secondary">
        {t(props.base.key + '.description')}
      </Typography.Text>
    </Flex>
  );
}

type ItemState = {
  base?: Setting;
  edits?: Values;
  errors?: FieldErrors;
  error?: string;
  conflict?: boolean;
};

export default function General({ groups }: { groups: Capability[] }) {
  const { styles } = useEditorStyles();
  const t = useSettingText();
  const location = useLocation();
  const setSystemConfig = useSetAtom(systemConfigAtom);
  const basic = groups.filter(
    ({ key }) =>
      key !== 'server_logging' && key !== 'provider_test_egress_allowlist'
  );
  const egress = groups.find(
    ({ key }) => key === 'provider_test_egress_allowlist'
  );
  const logging = groups.find(({ key }) => key === 'server_logging');
  const [open, setOpen] = useState([
    'basic',
    'egress',
    'logging',
    'archive',
    'updates'
  ]);
  const navigation = useRef<PanelNavigation>(null);
  const sequence = useRef<Partial<Record<GroupKey, symbol>>>({});
  const [items, setItems] = useState<Partial<Record<GroupKey, ItemState>>>({});
  const [notice, setNotice] = useState<keyof typeof noticeTypes>();
  const lock = useSubmitLock();
  const archive = useArchiveStorage({
    inline: true,
    saving: lock.loading,
    onEdit: () => setNotice(undefined)
  });
  const dirty = archive.dirty || groups.some(({ key }) => items[key]?.edits);
  const conflict = groups.some(({ key }) => items[key]?.conflict);
  const loaded = Object.values(items).flatMap((item) => item.base ?? []);
  function replace(key: GroupKey, item: ItemState) {
    setItems((current) => ({ ...current, [key]: item }));
  }
  function reset() {
    setNotice(undefined);
    archive.reset();
    for (const { key } of groups) {
      const item = items[key];
      if (item?.conflict) void load(key);
      else if (item?.edits) replace(key, { base: item.base });
    }
  }
  const guard = useDiscard(dirty || lock.loading, lock.loading, reset);

  async function load(key: GroupKey) {
    const version = Symbol(key);
    sequence.current[key] = version;
    replace(key, {});
    let result: ItemState;
    try {
      result = { base: await readSetting(key) };
    } catch (error) {
      const message = responseStatus(error) === 409 ? 'conflict' : 'loadFailed';
      result = { error: t(message) };
    }
    if (sequence.current[key] === version) replace(key, result);
  }
  useEffect(() => {
    groups.forEach(({ key }) => void load(key));
    return () => {
      sequence.current = {};
    };
  }, [groups]);

  useEffect(() => {
    if (location.hash === '#egress' && egress) {
      reveal('provider_test_egress_allowlist');
    }
  }, [location.hash, egress]);

  function reveal(key: GroupKey | 'archive') {
    let panel = 'basic';
    if (key === 'archive') panel = 'archive';
    if (key === 'provider_test_egress_allowlist') panel = 'egress';
    if (key === 'server_logging') panel = 'logging';
    setOpen((current) =>
      current.includes(panel) ? current : [...current, panel]
    );
    navigation.current?.handleTargetChange(panel);
  }

  async function persist(key: GroupKey, update: SettingUpdate) {
    const { base, edits } = items[key]!;
    replace(key, { base, edits });
    try {
      const result = await saveSetting(key, update);
      // The cluster form can use a new registry now. The Server address
      // stays unchanged until the process restarts.
      if (key === 'system_default_container_registry') {
        const registry = result.value[key];
        setSystemConfig((current) => ({
          ...current,
          [key]: typeof registry === 'string' ? registry : null
        }));
      }
      replace(key, { base: result });
      return true;
    } catch (err) {
      replace(
        key,
        responseStatus(err) === 409
          ? { base, edits, conflict: true }
          : { base, edits, error: settingErrorMessage(err) || t('saveFailed') }
      );
      return false;
    }
  }

  function submit(review?: Capability) {
    if (lock.loading) return;
    const updates: {
      key: GroupKey | 'archive';
      save: () => Promise<boolean>;
    }[] = [];
    // Check every edit before issuing any of the independently versioned writes.
    for (const { key, fields } of review ? [review] : groups) {
      const { base, edits, conflict } = items[key] ?? {};
      if (!base || !editable(base) || conflict || (!edits && !review)) continue;
      const draft = edits ?? initialDraft(base, fields);
      const errors = validateDraft(base, fields, draft);
      if (Object.keys(errors).length) {
        replace(key, { base, edits, errors });
        setNotice('checkFields');
        reveal(key);
        return;
      }
      const update = buildUpdate(base, fields, draft);
      // An unedited suspended value can only be restored by its own review action.
      if (review && !edits) update.changes = draft;
      updates.push({ key, save: () => persist(key, update) });
    }
    if (!review && archive.dirty) {
      if (!archive.validate()) {
        setNotice('checkFields');
        reveal('archive');
        return;
      }
      updates.push({ key: 'archive', save: archive.save });
    }
    if (!updates.length) return;
    lock.guard(
      () =>
        void lock.run(async () => {
          setNotice(undefined);
          const results = await Promise.all(updates.map(({ save }) => save()));
          const failed = results.indexOf(false);
          if (failed === -1) setNotice('saved');
          else {
            if (results.includes(true)) setNotice('partialSave');
            reveal(updates[failed].key);
          }
        })
    );
  }

  function renderItem(group: Capability) {
    const { key, fields } = group;
    const { base, edits, errors, conflict, error } = items[key] ?? {};
    if (!base)
      return error ? (
        <Alert
          type="error"
          showIcon
          title={t(fields[0])}
          description={error}
          action={
            <Button size="small" onClick={() => void load(key)}>
              {t('common.button.retry')}
            </Button>
          }
        />
      ) : (
        <Spin />
      );
    const draft = edits ?? initialDraft(base, fields);
    const readOnly = !editable(base);
    const disabled = readOnly || !!conflict || lock.loading;
    const change: FormProps['change'] = (name, value) => {
      if (disabled) return;
      setNotice(undefined);
      const next = { ...draft, [name]: value };
      const { changes } = buildUpdate(base, fields, next);
      replace(key, {
        base,
        edits: Object.keys(changes).length ? next : undefined
      });
    };
    const refresh = () => {
      setNotice(undefined);
      void load(key);
    };
    return (
      <Flex vertical gap="middle">
        {readOnly && (
          <Alert
            type="info"
            showIcon
            title={t(readOnlyTitle(base))}
            description={base.locked_by?.join(', ')}
          />
        )}
        <Control
          {...{ base, fields, draft, disabled, change }}
          errors={errors ?? {}}
        />
        {base.hint === 'review_required' && !readOnly && !conflict && (
          <Alert
            showIcon
            type="warning"
            title={t('generalReview')}
            action={
              !edits && (
                <Button
                  size="small"
                  disabled={disabled}
                  onClick={() => submit(group)}
                >
                  {t('reviewSave')}
                </Button>
              )
            }
          />
        )}
        {conflict && (
          <Alert
            type="warning"
            showIcon
            title={t('conflict')}
            action={
              <Button
                size="small"
                disabled={lock.loading}
                onClick={() => (edits ? guard(refresh) : refresh())}
              >
                {t('common.button.refresh')}
              </Button>
            }
          />
        )}
        {error && <Alert showIcon type="error" title={error} />}
        {base.hint === 'restart_required' && !edits && (
          <Alert showIcon type="warning" title={t('restart_required')} />
        )}
      </Flex>
    );
  }

  const panels = [];
  if (basic.length) {
    panels.push({
      key: 'basic',
      icon: 'icon-tune',
      label: t('general.basic'),
      children: (
        <Row gutter={[24, 20]}>
          {basic.map((group) => (
            <Col
              xs={24}
              xl={basic.length > 1 ? 12 : 24}
              key={group.key}
              data-group={group.key}
            >
              {renderItem(group)}
            </Col>
          ))}
        </Row>
      )
    });
  }
  if (egress) {
    const state = items[egress.key];
    const currentEntries =
      state?.edits?.provider_test_egress_allowlist ??
      state?.base?.value.provider_test_egress_allowlist;
    const isStrict = !!(state?.edits?.strict ?? state?.base?.value.strict);
    const count = Array.isArray(currentEntries) ? currentEntries.length : 0;
    panels.push({
      key: 'egress',
      icon: 'icon-shield',
      label: t('provider_test_egress_allowlist.section'),
      summary: isStrict
        ? `${t('provider_test_egress_allowlist.strictSummary')} (${count})`
        : count > 0
          ? `${count}`
          : undefined,
      children: <div data-group={egress.key}>{renderItem(egress)}</div>
    });
  }
  if (logging) {
    const state = items[logging.key];
    panels.push({
      key: 'logging',
      icon: 'icon-logs',
      label: t('troubleshooting'),
      summary: state?.edits?.log_level ?? state?.base?.value.log_level,
      children: renderItem(logging)
    });
  }
  if (archive.visible) {
    panels.push({
      key: 'archive',
      icon: 'icon-storage-outlined',
      label: archive.title,
      children: archive.fields
    });
  }
  panels.push({
    key: 'updates',
    icon: 'icon-refresh',
    label: t('updates.title'),
    children: <Updates />
  });

  return (
    <Flex vertical className={styles.editor} gap="middle">
      <EditorHeader
        title={t('general')}
        description={t('general.description')}
        dirty={dirty}
      />
      <div className={styles.body}>
        <EditorPanels
          panels={panels}
          open={open}
          setOpen={setOpen}
          navigation={navigation}
        />
      </div>
      {notice && (
        <Alert showIcon type={noticeTypes[notice]} title={t(notice)} />
      )}
      {(loaded.length > 0 || archive.loaded) && (
        <EditorFooter
          readOnly={
            !loaded.some(editable) &&
            (!archive.loaded || (archive.denied && !archive.dirty))
          }
          cancelDisabled={!dirty || lock.loading}
          saveDisabled={
            !dirty ||
            conflict ||
            lock.loading ||
            (archive.dirty && archive.denied)
          }
          saving={lock.loading}
          onCancel={() => guard(reset)}
          onSave={() => submit()}
        />
      )}
    </Flex>
  );
}
