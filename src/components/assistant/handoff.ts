// Transfer a conversation and its card state between tabs in memory.
// Clear the source only after the receiving tab acknowledges the snapshot.

import { nsKey } from '@gpustack/core-ui/utils';
import type { AssistantMention, AssistantReply, ChatMessage } from './api';
import { hashUrl } from './assistant-link';
import type { AttachmentMetadata } from './attachment-chip';
import type { BenchmarkStatus } from './benchmark-action-card';
import type {
  ComposerDraft,
  DraftReference,
  ImageAttachment
} from './composer-attachments';
import type { DeploymentTarget } from './deployment-observation';
import type { ModelActionState } from './model-action-card';
import type { PageContext } from './page-context';
import type { TimelinePart } from './timeline';

export type ChatEntry = ChatMessage &
  Partial<
    Pick<
      AssistantReply,
      'actions' | 'sources' | 'notice' | 'choices' | 'questions'
    >
  > & {
    id: number;
    answeredSummary?: string;
    contextLabel?: string;
    mentions?: AssistantMention[];
    inProgress?: boolean;
    stopped?: boolean;
    omitted?: boolean;
    questionSuperseded?: boolean;
    supersededActions?: number[];
    cards?: (CardState | undefined)[];
    imageAttachments?: ImageAttachment[];
    references?: DraftReference[];
    logMetadata?: AttachmentMetadata;
    logIndex?: number;
    logSource?: string;
    timeline?: TimelinePart[];
  };

export type CardState = {
  editedConfig?: string;
  deployment?: { target?: DeploymentTarget; cancelled: boolean };
  benchmark?: BenchmarkStatus;
  model?: ModelActionState;
};

export type CardHandoff = {
  initial?: CardState;
  capture?: (state: CardState | null) => void;
  onBusyChange?: (busy: boolean) => void;
};

type Snapshot = {
  conversationId: string;
  entries: ChatEntry[];
  draft: ComposerDraft;
  context?: PageContext;
  logMetadata?: AttachmentMetadata;
  deploymentId?: number;
};

// crypto.randomUUID is unavailable when GPUStack is served over plain HTTP.
export function newConversationId() {
  const bytes = window.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20)
  ].join('-');
}

function handoffChannel(id: string, scope: string, onFailure: () => void) {
  let channel: BroadcastChannel;
  try {
    channel = new BroadcastChannel(
      nsKey('assistant:handoff:' + id + ':' + scope)
    );
  } catch {
    onFailure();
    return;
  }
  const close = () => {
    window.clearTimeout(timer);
    channel.onmessage = null;
    channel.close();
  };
  const fail = () => {
    close();
    onFailure();
  };
  const timer = window.setTimeout(fail, 15_000);
  channel.onmessageerror = fail;
  return { channel, close, fail };
}

export function consumeHandoff(
  id: string,
  scope: string,
  receive: (snapshot?: Snapshot) => void
) {
  const transfer = handoffChannel(id, scope, receive);
  if (!transfer) return;
  const { channel, close, fail } = transfer;
  const receiver = newConversationId();
  let snapshot: Snapshot | undefined;
  channel.onmessage = ({ data }) => {
    if (data.type === 'cancel') return fail();
    if (data.receiver !== receiver) return;
    if (data.type === 'snapshot' && !snapshot) {
      snapshot = data.snapshot;
      channel.postMessage({ type: 'ack', receiver });
    } else if (data.type === 'complete' && snapshot) {
      close();
      receive(snapshot);
    }
  };
  // An effect that is immediately torn down must not claim the snapshot.
  queueMicrotask(() => {
    if (channel.onmessage) channel.postMessage({ type: 'ready', receiver });
  });
  return close;
}

export function openAssistantTab(
  scope: string,
  snapshot: Snapshot,
  finish: (ok: boolean) => void
) {
  const { entries, draft, context } = snapshot;
  const empty =
    !entries.length &&
    !draft.input &&
    !draft.mentions.length &&
    !draft.references.length &&
    !draft.images.length &&
    !context;
  let close: (() => void) | undefined;
  try {
    let path = '/assistant';
    if (!empty) {
      const id = newConversationId();
      const transfer = handoffChannel(id, scope, () => finish(false));
      if (!transfer) return;
      const { channel } = transfer;
      close = () => {
        try {
          if (channel.onmessage) channel.postMessage({ type: 'cancel' });
        } finally {
          transfer.close();
        }
      };
      // Only the first ready tab may claim the cards. It must wait for
      // completion so a late acknowledgement cannot duplicate a proposal.
      let receiver: string | undefined;
      channel.onmessage = ({ data }) => {
        if (data.type === 'ready' && !receiver) {
          receiver = data.receiver;
          try {
            channel.postMessage({ type: 'snapshot', receiver, snapshot });
          } catch {
            transfer.fail();
          }
        } else if (
          data.type === 'ack' &&
          receiver &&
          data.receiver === receiver
        ) {
          channel.postMessage({ type: 'complete', receiver });
          transfer.close();
          finish(true);
        }
      };
      path += '?handoff=' + id;
    }
    // noopener makes a successful open indistinguishable from a blocked popup.
    const tab = window.open(hashUrl(path), '_blank');
    if (tab) {
      tab.opener = null;
      if (empty) finish(true);
      return close;
    }
  } catch {
    // Restricted contexts may block a channel or popup.
  }
  close?.();
  finish(false);
  return;
}
