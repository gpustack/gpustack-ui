import { ModalFooter, ScrollerModal } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Alert, Button, Flex, Spin, Tag } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { syncMcpTools } from '../apis';
import type { McpToolSyncResult } from '../config/types';

interface McpToolSyncModalProps {
  open: boolean;
  serverId: number;
  onClose: () => void;
  onApplied: () => void;
}

// Two-step sync: opening previews the diff (dry_run), confirming applies it.
// New tools land disabled; vanished tools are marked disabled, not deleted.
// The preview makes that consequence explicit before any write.
const McpToolSyncModal: React.FC<McpToolSyncModalProps> = ({
  open,
  serverId,
  onClose,
  onApplied
}) => {
  const intl = useIntl();
  const [diff, setDiff] = useState<McpToolSyncResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  // A dry run that failed to reach the control plane (not an upstream
  // error, which arrives as a diff with status Error): the body shows an
  // error with a retry instead of an empty modal.
  const [failed, setFailed] = useState(false);
  // Rotated per preview so a slow answer for a previous open cannot land on
  // the current one.
  const sessionRef = useRef(0);

  const preview = useMemoizedFn(async () => {
    const session = ++sessionRef.current;
    setLoading(true);
    setFailed(false);
    // The modal stays mounted between opens: a diff from the previous open
    // (or the previous server) must not linger under the spinner.
    setDiff(null);
    try {
      const result = await syncMcpTools(serverId, true);
      if (session !== sessionRef.current) return;
      setDiff(result);
    } catch {
      // The request layer already surfaced the error toast.
      if (session !== sessionRef.current) return;
      setDiff(null);
      setFailed(true);
    } finally {
      if (session === sessionRef.current) {
        setLoading(false);
      }
    }
  });

  useEffect(() => {
    if (open) {
      preview();
      return;
    }
    // Closed while a preview is still in flight: rotate the sequence so that
    // answer cannot land in the next open (possibly for another server), and
    // free the spinner.
    sessionRef.current += 1;
    setLoading(false);
  }, [open, serverId]);

  const apply = useMemoizedFn(async () => {
    setApplying(true);
    try {
      await syncMcpTools(serverId, false);
      onApplied();
      onClose();
    } catch {
      // The request layer already surfaced the error.
    } finally {
      setApplying(false);
    }
  });

  // A dry run that reached the upstream projects Error only on a failed
  // discovery (sync_failed); anything else means the tools/list succeeded.
  const reachable = !!diff && diff.status !== 'Error';
  const changeCount =
    (diff?.added.length ?? 0) +
    (diff?.removed.length ?? 0) +
    (diff?.schema_changed.length ?? 0);

  const group = (label: string, names: string[], color: string) =>
    names.length > 0 && (
      <Flex vertical gap={4} style={{ marginBottom: 12 }}>
        <span style={{ fontWeight: 500 }}>
          {label} ({names.length})
        </span>
        <Flex wrap gap={4}>
          {names.map((name) => (
            <Tag key={name} color={color} style={{ marginInlineEnd: 0 }}>
              {name}
            </Tag>
          ))}
        </Flex>
      </Flex>
    );

  return (
    <ScrollerModal
      title={intl.formatMessage({ id: 'mcp.tools.sync.title' })}
      open={open}
      onCancel={onClose}
      width={560}
      destroyOnHidden
      footer={
        <ModalFooter
          onOk={apply}
          onCancel={onClose}
          okText={intl.formatMessage({ id: 'mcp.tools.sync.apply' })}
          cancelText={intl.formatMessage({ id: 'common.button.cancel' })}
          loading={applying}
          // Disabled while the preview is in flight too: a stale diff from
          // the previous open must not be applicable.
          okBtnProps={{
            disabled: loading || !reachable || changeCount === 0
          }}
        />
      }
    >
      <Spin spinning={loading}>
        {failed && (
          <Alert
            type="error"
            showIcon
            title={
              <Flex align="center" justify="space-between" gap={12}>
                <span>
                  {intl.formatMessage({ id: 'mcp.tools.sync.previewFailed' })}
                </span>
                <Button
                  type="link"
                  size="small"
                  loading={loading}
                  onClick={preview}
                >
                  {intl.formatMessage({ id: 'common.button.retry' })}
                </Button>
              </Flex>
            }
          />
        )}
        {diff && !reachable && (
          <Alert
            type="error"
            showIcon
            style={{ marginBottom: 12 }}
            title={
              diff.status_message ||
              intl.formatMessage({ id: 'mcp.tools.sync.unreachable' })
            }
          />
        )}
        {diff && reachable && (
          <>
            {/* AlertBlockInfo has no `info` style (it would render
                unstyled); antd's info alert carries the icon and the tint. */}
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 12 }}
              title={intl.formatMessage({ id: 'mcp.tools.sync.hint' })}
            />
            {changeCount === 0 && (
              <div style={{ color: 'var(--ant-color-text-secondary)' }}>
                {intl.formatMessage({ id: 'mcp.tools.sync.noChange' })}
              </div>
            )}
            {group(
              intl.formatMessage({ id: 'mcp.tools.sync.added' }),
              diff.added.map((tool) => tool.name),
              'green'
            )}
            {group(
              intl.formatMessage({ id: 'mcp.tools.sync.schemaChanged' }),
              diff.schema_changed,
              'orange'
            )}
            {group(
              intl.formatMessage({ id: 'mcp.tools.sync.removed' }),
              diff.removed,
              'red'
            )}
          </>
        )}
      </Spin>
    </ScrollerModal>
  );
};

export default McpToolSyncModal;
