// Merge stream events into ordered text, thinking and tool steps.
// Keep presentation in tool-activity.tsx and conversation-messages.tsx.

import type {
  AssistantStreamEvent,
  AssistantToolResult,
  AssistantToolScope
} from './api';

export type ToolStep = Partial<AssistantToolResult> & {
  name: string;
  id: string;
  previousErrors?: (string | undefined)[];
  scope?: AssistantToolScope;
  retried?: boolean;
};

type TextPart = { type: 'text'; content: string; committed: boolean };
type ThinkingPart = { type: 'thinking'; content: string };
type ToolsPart = { type: 'tools'; steps: ToolStep[] };
export type TimelinePart = TextPart | ThinkingPart | ToolsPart;

function nextStepId(parts: TimelinePart[]) {
  const last = parts.at(-1);
  return `legacy:${parts.length}:${last?.type === 'tools' ? last.steps.length : 0}`;
}

function appendStep(parts: TimelinePart[], step: ToolStep) {
  const tail = parts.at(-1);
  if (tail?.type === 'tools') {
    parts[parts.length - 1] = {
      ...tail,
      steps: [...tail.steps, step]
    };
  } else {
    parts.push({ type: 'tools', steps: [step] });
  }
}

function findStep(
  parts: TimelinePart[],
  predicate: (step: ToolStep) => boolean
) {
  for (let partIndex = parts.length - 1; partIndex >= 0; partIndex -= 1) {
    const part = parts[partIndex];
    if (part.type !== 'tools') continue;
    const stepIndex = part.steps.findLastIndex(predicate);
    if (stepIndex >= 0)
      return { partIndex, stepIndex, part, step: part.steps[stepIndex] };
  }
  return undefined;
}

function replaceStep(
  parts: TimelinePart[],
  match: NonNullable<ReturnType<typeof findStep>>,
  step: ToolStep
) {
  const steps = [...match.part.steps];
  steps[match.stepIndex] = step;
  parts[match.partIndex] = { ...match.part, steps };
}

function amendText(parts: TimelinePart[], content: string, committed: boolean) {
  const tail = parts.at(-1);
  if (tail?.type === 'text' && !tail.committed) {
    if (!content && committed) parts.pop();
    else {
      parts[parts.length - 1] = {
        type: 'text',
        content: committed ? content : tail.content + content,
        committed
      };
    }
  } else if (content) {
    parts.push({ type: 'text', content, committed });
  }
}

function startTool(
  parts: TimelinePart[],
  data: Extract<AssistantStreamEvent, { type: 'tool' }>['data']
) {
  const legacy = typeof data === 'string';
  if (!legacy) {
    const tail = parts.at(-1);
    // Only an accepted model response can commit its leading process text.
    if (tail?.type === 'text' && !tail.committed) parts.pop();
  }
  const name = legacy ? data : data.name;
  const call_id = legacy ? undefined : data.call_id;
  const id = call_id ?? nextStepId(parts);
  const retry =
    !legacy && data.retry_of
      ? findStep(
          parts,
          (step) =>
            step.call_id === data.retry_of &&
            step.name === name &&
            !!step.retryable
        )
      : undefined;
  const step: ToolStep = { name, call_id, id };
  if (!legacy && data.scope) step.scope = data.scope;
  if (!retry) {
    appendStep(parts, step);
    return;
  }
  const attempt = {
    ...step,
    previousErrors: [...(retry.step.previousErrors ?? []), retry.step.error]
  };
  if (retry.partIndex === parts.length - 1) {
    replaceStep(parts, retry, { ...attempt, id: retry.step.id });
  } else {
    // A response paragraph can introduce a correction. Keep both positions.
    replaceStep(parts, retry, {
      ...retry.step,
      retryable: false,
      retried: true
    });
    appendStep(parts, attempt);
  }
}

export function updateTimeline(
  previous: TimelinePart[] = [],
  event: AssistantStreamEvent
): TimelinePart[] {
  const parts = [...previous];
  if (event.type === 'thinking') {
    if (!event.data) return previous;
    const tail = parts.at(-1);
    if (tail?.type === 'thinking') {
      parts[parts.length - 1] = { ...tail, content: tail.content + event.data };
    } else {
      parts.push({ type: 'thinking', content: event.data });
    }
  } else if (event.type === 'text') {
    amendText(parts, event.data, false);
  } else if (event.type === 'text_commit') {
    amendText(parts, event.data.trim() ? event.data : '', true);
  } else if (event.type === 'tool') {
    startTool(parts, event.data);
  } else if (event.type === 'tool_result') {
    const result = event.data;
    const match = result.call_id
      ? findStep(parts, (step) => step.call_id === result.call_id)
      : findStep(
          parts,
          (step) =>
            !step.call_id && step.name === result.name && step.ok === undefined
        );
    if (match) replaceStep(parts, match, { ...match.step, ...result });
    else
      appendStep(parts, { ...result, id: result.call_id ?? nextStepId(parts) });
  }
  return parts;
}

export function completeTimeline(parts: TimelinePart[] = []): TimelinePart[] {
  return parts.filter((part) => {
    if (part.type === 'thinking') return !!part.content.trim();
    return part.type !== 'text' || part.committed;
  });
}
