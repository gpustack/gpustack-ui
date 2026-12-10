// Display draft attachments and edit their labels and notes.

import { useIntl } from '@umijs/max';
import { Button, Flex, Input, Modal, Tag, Typography } from 'antd';
import { useState, type ReactNode } from 'react';
import { referenceUrl } from './composer-attachments';

export type AttachmentMetadata = { name?: string; note?: string };
type EditableAttachment = AttachmentMetadata & { url?: string };

export function AttachmentEditor({
  fallback,
  initialValue,
  details,
  children,
  adding,
  onSave,
  onClose
}: {
  fallback: string;
  initialValue: EditableAttachment;
  details?: string;
  children?: ReactNode;
  adding?: boolean;
  onSave: (attachment: EditableAttachment) => string | void;
  onClose: () => void;
}) {
  const intl = useIntl();
  const t = (id: string) =>
    intl.formatMessage({ id: 'assistant.attachment.' + id });
  const [value, setValue] = useState(initialValue);
  const [saveError, setSaveError] = useState<string>();
  const change = (patch: Partial<EditableAttachment>) => {
    setValue((previous) => ({ ...previous, ...patch }));
    setSaveError(undefined);
  };
  const isLink = value.url !== undefined;
  const url = isLink ? referenceUrl(value.url ?? '') : undefined;
  return (
    <Modal
      open
      title={t(adding ? 'addLink' : 'edit')}
      onCancel={onClose}
      okButtonProps={{ disabled: isLink && !url }}
      onOk={() => {
        if (isLink && !url) return;
        const result = onSave({
          name: value.name?.trim(),
          note: value.note?.trim(),
          ...(url && { url })
        });
        if (result) setSaveError(result);
        else onClose();
      }}
    >
      <Flex vertical gap="small">
        {saveError && (
          <Typography.Text type="danger">{saveError}</Typography.Text>
        )}
        {details && (
          <Typography.Text type="secondary">{details}</Typography.Text>
        )}
        {children}
        {isLink && (
          <label>
            {t('url')}
            <Input
              aria-label={t('url')}
              value={value.url}
              status={value.url && !url ? 'error' : undefined}
              placeholder="https://"
              onChange={(event) => change({ url: event.target.value })}
            />
            <Typography.Text type="secondary">
              {t('linkNotice')}
            </Typography.Text>
          </label>
        )}
        <label>
          {t('name')}
          <Input
            placeholder={fallback}
            value={value.name ?? ''}
            maxLength={160}
            onChange={(event) => change({ name: event.target.value })}
          />
        </label>
        <label>
          {t('note')}
          <Input.TextArea
            value={value.note ?? ''}
            maxLength={500}
            autoSize={{ minRows: 2, maxRows: 4 }}
            onChange={(event) => change({ note: event.target.value })}
          />
        </label>
      </Flex>
    </Modal>
  );
}

export default function AttachmentChip({
  fallback,
  metadata,
  details,
  children,
  onChange,
  onRemove
}: {
  fallback: string;
  metadata?: EditableAttachment;
  details?: string;
  children?: ReactNode;
  onChange: (attachment: EditableAttachment) => string | void;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <>
      <Tag
        closable
        title={[metadata?.name || fallback, details, metadata?.note]
          .filter(Boolean)
          .join(' · ')}
        onClose={onRemove}
      >
        <Button
          type="text"
          size="small"
          style={{ maxWidth: 'min(14rem, 45vw)' }}
          onClick={() => setEditing(true)}
        >
          <Typography.Text ellipsis>
            {metadata?.name || fallback}
          </Typography.Text>
        </Button>
      </Tag>
      {editing && (
        <AttachmentEditor
          fallback={fallback}
          initialValue={{ ...metadata }}
          details={metadata?.url ? undefined : details}
          onSave={onChange}
          onClose={() => setEditing(false)}
        >
          {children}
        </AttachmentEditor>
      )}
    </>
  );
}
