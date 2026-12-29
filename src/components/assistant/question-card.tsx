// Collect clarification answers and pass them back as a conversation turn.

import { CheckOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Card, Flex, Input, Tag, Typography } from 'antd';
import { useState } from 'react';
import type { AssistantQuestion } from './api';
import styles from './index.module.less';

type Answer = { selected: number[]; other?: string };
type Answers = Map<string, Answer>;

function formatAnswers(questions: AssistantQuestion[], answers: Answers) {
  const lines = questions.map((question, index) => {
    const answer = answers.get(question.id);
    const other = question.allow_other !== false && answer?.other?.trim();
    const labels =
      other && !question.multi_select
        ? [other]
        : (answer?.selected ?? []).map(
            (option) => question.options[option].label
          );
    if (other && question.multi_select) labels.push(other);
    if (!labels.length) return '';
    const prefix = questions.length > 1 ? `${index + 1}. ` : '';
    return `${prefix}${question.question}: ${labels.join(', ')}`;
  });
  return lines.every(Boolean) ? lines.join('\n') : '';
}

function recommendedAnswers(questions: AssistantQuestion[]): Answers {
  return new Map(
    questions.map((question) => {
      const recommended = question.options.flatMap((option, index) =>
        option.recommended ? [index] : []
      );
      return [
        question.id,
        {
          selected: question.multi_select
            ? recommended
            : recommended.slice(0, 1)
        }
      ];
    })
  );
}

export default function QuestionCard({
  questions,
  locked,
  submitting,
  answeredSummary,
  onSubmit
}: {
  questions: AssistantQuestion[];
  locked: boolean;
  submitting: boolean;
  answeredSummary?: string;
  onSubmit: (content: string) => void;
}) {
  const intl = useIntl();
  const t = (id: string) =>
    intl.formatMessage({ id: `assistant.questions.${id}` });
  const [answers, setAnswers] = useState<Answers>(() => new Map());
  const disabled = locked || !!answeredSummary;
  const content = formatAnswers(questions, answers);
  const recommendedContent = formatAnswers(
    questions,
    recommendedAnswers(questions)
  );

  const submit = (value: string) => {
    if (!disabled && !submitting && value) onSubmit(value);
  };

  const select = (question: AssistantQuestion, option: number) => {
    setAnswers((previous) => {
      const answer = previous.get(question.id);
      const selected = answer?.selected ?? [];
      return new Map(previous).set(
        question.id,
        question.multi_select
          ? {
              ...answer,
              selected: selected.includes(option)
                ? selected.filter((index) => index !== option)
                : [...selected, option]
            }
          : { selected: [option] }
      );
    });
  };

  if (disabled) {
    return (
      <Card size="small">
        <Flex vertical gap="small">
          <Typography.Text type="secondary">
            {answeredSummary ? t('answered') : t('readOnly')}
          </Typography.Text>
          <Typography.Text style={{ whiteSpace: 'pre-wrap' }}>
            {answeredSummary ??
              questions.map(({ question }) => question).join('\n')}
          </Typography.Text>
        </Flex>
      </Card>
    );
  }

  return (
    <Card size="small" styles={{ body: { padding: 0 } }}>
      <Flex vertical gap="middle" style={{ padding: 12 }}>
        {questions.map((question) => (
          <Flex
            key={question.id}
            vertical
            gap="small"
            role="group"
            aria-label={question.question}
          >
            <Typography.Text strong>{question.question}</Typography.Text>
            {question.options.map((option, index) => {
              const selected =
                answers.get(question.id)?.selected.includes(index) ?? false;
              return (
                <Button
                  key={index}
                  aria-pressed={selected}
                  disabled={submitting}
                  color={selected ? 'primary' : undefined}
                  variant={selected ? 'outlined' : undefined}
                  className={
                    selected
                      ? `${styles.questionOption} ${styles.questionOptionSelected}`
                      : styles.questionOption
                  }
                  onClick={() => select(question, index)}
                >
                  <Flex align="start" gap={8} style={{ width: '100%' }}>
                    <span
                      aria-hidden="true"
                      className={[
                        styles.questionIndicator,
                        question.multi_select && styles.questionIndicatorMulti,
                        selected && styles.questionIndicatorSelected
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {selected && <CheckOutlined />}
                    </span>
                    <Flex vertical align="start" style={{ minWidth: 0 }}>
                      <Flex gap={6} align="center" wrap>
                        <span>{option.label}</span>
                        {option.recommended && (
                          <Tag color="blue" className={styles.recommendedTag}>
                            {t('recommended')}
                          </Tag>
                        )}
                      </Flex>
                      {option.description && (
                        <Typography.Text
                          type="secondary"
                          className={styles.popoverOptionDesc}
                        >
                          {option.description}
                        </Typography.Text>
                      )}
                    </Flex>
                  </Flex>
                </Button>
              );
            })}
            {question.allow_other !== false && (
              <Flex gap="small">
                <Input
                  size="middle"
                  aria-label={t('other')}
                  placeholder={t('other')}
                  value={answers.get(question.id)?.other ?? ''}
                  disabled={submitting}
                  onPressEnter={(event) => {
                    if (!event.nativeEvent.isComposing) submit(content);
                  }}
                  onChange={(event) => {
                    const other = event.target.value;
                    setAnswers((previous) =>
                      new Map(previous).set(question.id, {
                        selected:
                          question.multi_select || !other.trim()
                            ? (previous.get(question.id)?.selected ?? [])
                            : [],
                        other
                      })
                    );
                  }}
                />
              </Flex>
            )}
          </Flex>
        ))}
      </Flex>
      <Flex
        justify="end"
        gap="small"
        wrap
        className={styles.questionCardFooter}
      >
        {!!recommendedContent && (
          <Button
            size="middle"
            disabled={submitting}
            onClick={() => submit(recommendedContent)}
          >
            {t('useRecommended')}
          </Button>
        )}
        <Button
          size="middle"
          type="primary"
          disabled={submitting || !content}
          onClick={() => submit(content)}
        >
          {t('submit')}
        </Button>
      </Flex>
    </Card>
  );
}
