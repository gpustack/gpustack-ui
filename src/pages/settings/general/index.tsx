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
  Spin,
  Switch,
  Typography
} from 'antd';
import { useSetAtom } from 'jotai';
import { useEffect, useRef, useState } from 'react';
import { useDiscard } from '../components/editor';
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

function Control(props: FormProps) {
  const t = useSettingText();
  const { input, select } = useFields(props);
  const { fields, draft, disabled, change } = props;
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
        <Divider style={{ margin: 0 }} />
        {select('log_level', logLevels, true)}
      </Flex>
    );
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
  const setSystemConfig = useSetAtom(systemConfigAtom);
  const basic = groups.filter(({ key }) => key !== 'server_logging');
  const logging = groups.find(({ key }) => key === 'server_logging');
  const [open, setOpen] = useState(['basic', 'logging', 'archive', 'updates']);
  const navigation = useRef<PanelNavigation>(null);
  const [items, setItems] = useState<Partial<Record<GroupKey, ItemState>>>({});
  const [notice, setNotice] = useState<
    'saved' | 'partialSave' | 'checkFields'
  >();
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

  async function load(key: GroupKey, active = () => true) {
    replace(key, {});
    try {
      const base = await readSetting(key);
      if (active()) replace(key, { base });
    } catch (error) {
      if (active())
        replace(key, {
          error: t(responseStatus(error) === 409 ? 'conflict' : 'loadFailed')
        });
    }
  }
  useEffect(() => {
    let active = true;
    groups.forEach(({ key }) => void load(key, () => active));
    return () => {
      active = false;
    };
  }, [groups]);

  function reveal(key: GroupKey | 'archive') {
    const panel =
      key === 'archive'
        ? 'archive'
        : key === 'server_logging'
          ? 'logging'
          : 'basic';
    setOpen((current) =>
      current.includes(panel) ? current : [...current, panel]
    );
    navigation.current?.handleTargetChange(panel);
  }

  async function persist(key: GroupKey, update: SettingUpdate) {
    const item = items[key]!;
    replace(key, { base: item.base, edits: item.edits });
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
          ? { ...item, conflict: true }
          : { ...item, error: settingErrorMessage(err) || t('saveFailed') }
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
            title={t(
              base.source === 'deployment' ? 'managed' : 'upgradeReadOnly'
            )}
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
        <Alert
          showIcon
          type={
            notice === 'saved'
              ? 'success'
              : notice === 'partialSave'
                ? 'warning'
                : 'error'
          }
          title={t(notice)}
        />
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
