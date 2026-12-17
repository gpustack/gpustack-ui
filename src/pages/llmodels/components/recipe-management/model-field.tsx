import { AutoComplete as SealAutoComplete } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Form } from 'antd';
import { createStyles } from 'antd-style';
import _ from 'lodash';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  identifyRecipes,
  queryRecipe,
  queryRecipeList
} from '../../apis/recipes';
import { modelSourceMap } from '../../config';
import {
  GENERIC_RECIPE_ID,
  RecipeDetail,
  RecipeMatch,
  RecipeSummary
} from '../../config/recipes';
import { NEW_MODEL, VariantFormValues, checkpointTitle } from './custom-recipe';

const useStyles = createStyles(({ css, token }) => ({
  title: css`
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  `,
  note: css`
    flex: none;
    color: ${token.colorTextTertiary};
    font-size: ${token.fontSizeSM}px;
  `
}));

// Holds the recipe the name picks for the form; nothing to show.
const HiddenValue: React.FC<{ value?: string }> = () => null;

/**
 * The name of the model a configuration added to no recipe belongs to: one
 * with a recipe already, which it joins, or a new one it names. Once its
 * checkpoint is given, the model whose recipe lists it is filled in, else
 * the checkpoint's own name; models built alike are only suggested, as a
 * model and one fine-tuned from it, a reranker say, read the same and only
 * the admin can tell them apart.
 */
const ModelField: React.FC<{
  // The recipe the name picks, for its features.
  onChange: (recipe?: RecipeDetail) => void;
}> = ({ onChange }) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const form = Form.useFormInstance<VariantFormValues>();
  const source = Form.useWatch('source', form);
  const repoId = Form.useWatch('repo_id', form);
  const localPath = Form.useWatch('local_path', form);
  const title = Form.useWatch('model_title', form);
  const chosen = Form.useWatch('recipe_id', form);
  const [matches, setMatches] = useState<RecipeMatch[]>([]);
  const [found, setFound] = useState<RecipeSummary[]>([]);
  // What the admin typed; until then, every suggestion is offered.
  const [query, setQuery] = useState('');
  const searchRef = useRef(0);
  // Whether the admin named the model; until then the name follows the
  // checkpoint, and clearing it lets it follow again.
  const named = useRef(false);
  const [selected, setSelected] = useState<RecipeSummary>();

  const local = source === modelSourceMap.local_path_value;
  const checkpoint = ((local ? localPath : repoId) || '').trim();

  const listed = matches
    .filter((m) => m.matched_by === 'repo_id')
    .map((m) => m.recipe);
  const alike = matches
    .filter((m) => m.matched_by !== 'repo_id')
    .map((m) => m.recipe);

  // The recipes a name may pick, the checkpoint's own first.
  const known = useMemo(
    () => [...listed, ...alike, ...found],
    [matches, found]
  );

  // What the name is until the admin gives one.
  const follow = (name: string) => {
    if (!named.current || !form.getFieldValue('model_title')) {
      named.current = false;
      setQuery('');
      form.setFieldValue('model_title', name);
    }
  };

  useEffect(() => {
    setMatches([]);
    follow(checkpointTitle(checkpoint));
    if (!checkpoint) {
      return;
    }
    let current = true;
    const timer = setTimeout(() => {
      identifyRecipes({
        source,
        ...(local
          ? { local_path: checkpoint }
          : source === modelSourceMap.modelscope_value
            ? { model_scope_model_id: checkpoint }
            : { huggingface_repo_id: checkpoint })
      })
        .then((res) => {
          if (!current) {
            return;
          }
          const items = res.matches || [];
          setMatches(items);
          // The model whose recipe lists it, rather than its own name.
          const exact = items.filter((m) => m.matched_by === 'repo_id');
          const own = exact.length === 1 ? exact[0] : undefined;
          if (own) {
            follow(own.recipe.title);
          }
        })
        .catch(() => {});
    }, 500);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [source, checkpoint]);

  // The recipe of the model named, if one has it.
  useEffect(() => {
    const name = (title || '').trim().toLowerCase();
    if (selected && selected.title.toLowerCase() === name) {
      form.setFieldValue('recipe_id', selected.id);
      return;
    }
    const candidates = known.filter(
      (item) =>
        item.title.toLowerCase() === name &&
        (named.current || (listed.length === 1 && listed[0].id === item.id))
    );
    const recipe =
      new Set(candidates.map((item) => item.id)).size === 1
        ? candidates[0]
        : undefined;
    form.setFieldValue('recipe_id', recipe?.id || NEW_MODEL);
  }, [title, known, selected]);

  useEffect(() => {
    if (!chosen || chosen === NEW_MODEL) {
      onChange(undefined);
      return;
    }
    let active = true;
    onChange(undefined);
    queryRecipe(chosen)
      .then((detail) => {
        if (active) onChange(detail);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [chosen]);

  const search = useMemo(
    () =>
      _.debounce(async (text: string, ticket: number) => {
        try {
          const res = await queryRecipeList({ search: text });
          if (ticket === searchRef.current) {
            setFound(
              (res.items || []).filter((item) => item.id !== GENERIC_RECIPE_ID)
            );
          }
        } catch {
          if (ticket === searchRef.current) setFound([]);
        }
      }, 300),
    []
  );
  useEffect(
    () => () => {
      searchRef.current++;
      search.cancel();
    },
    [search]
  );
  const handleSearch = (text: string) => {
    const ticket = ++searchRef.current;
    setQuery(text.trim().toLowerCase());
    if (!text.trim()) {
      search.cancel();
      setFound([]);
      return;
    }
    search(text.trim(), ticket);
  };

  // The model whose recipe lists the checkpoint, those built alike, then
  // what the search found; one built alike says so, as nothing else would
  // tell why a reranker is offered for its base model.
  const alikeIds = new Set(alike.map((item) => item.id));
  const offered = known.filter(
    (item, i) => known.findIndex((other) => other.id === item.id) === i
  );
  const options = offered
    .filter((item) => item.title.toLowerCase().includes(query))
    .map((item) => ({
      key: item.id,
      recipe: item,
      value: item.title,
      label: (
        <Flex justify="space-between" gap={8}>
          <span className={styles.title}>{item.title}</span>
          {alikeIds.has(item.id) && (
            <span className={styles.note}>
              {intl.formatMessage({ id: 'models.recipe.manage.alike' })}
            </span>
          )}
        </Flex>
      )
    }));

  return (
    <>
      <Form.Item name="recipe_id" hidden initialValue={NEW_MODEL}>
        <HiddenValue />
      </Form.Item>
      <Form.Item
        name="model_title"
        rules={[
          {
            required: true,
            whitespace: true,
            message: intl.formatMessage(
              { id: 'common.form.rule.input' },
              {
                name: intl.formatMessage({
                  id: 'models.recipe.manage.modelName'
                })
              }
            )
          }
        ]}
      >
        <SealAutoComplete
          required
          trim={false}
          label={intl.formatMessage({ id: 'models.recipe.manage.modelName' })}
          description={intl.formatMessage({
            id: 'models.recipe.manage.modelNameTips'
          })}
          onSearch={handleSearch}
          onSelect={(_, option) => {
            named.current = true;
            setSelected(option.recipe);
          }}
          onChange={(value: string) => {
            named.current = !!value?.trim();
            setSelected(undefined);
          }}
          options={options}
        />
      </Form.Item>
    </>
  );
};

export default ModelField;
