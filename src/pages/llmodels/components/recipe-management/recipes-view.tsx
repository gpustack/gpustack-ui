import { SearchOutlined } from '@ant-design/icons';
import { DropdownButtons, icons } from '@gpustack/core-ui';
import { useAccess, useIntl } from '@umijs/max';
import {
  Button,
  Checkbox,
  Flex,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
  message
} from 'antd';
import _ from 'lodash';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  deleteCustomRecipe,
  queryCustomRecipes,
  queryRecipe,
  queryRecipeVariants,
  updateCustomRecipe
} from '../../apis/recipes';
import {
  CUSTOM_CATALOG_RECIPE_SOURCE,
  CUSTOM_RECIPE_SOURCE,
  CustomRecipeRecord,
  RecipeDetail,
  RecipeSourceFilter,
  RecipeSourceLabels,
  RecipeVariant,
  RecipeVariantRow,
  RecipeVendorLabels,
  titleNamesBackend,
  variantTitle
} from '../../config/recipes';
import {
  VariantFormValues,
  copyName,
  customVariantIndex,
  recordOf,
  variantToForm,
  withoutVariant
} from './custom-recipe';
import RecipeVariantDrawer, { emptyVariantForm } from './recipe-variant-drawer';
import { saveCustomVariant } from './save-variant';

const OWN_SOURCES = [CUSTOM_RECIPE_SOURCE, CUSTOM_CATALOG_RECIPE_SOURCE];
const VERIFIED = ['upstream-verified', 'gpustack-verified'];
const BACKENDS = ['vLLM', 'SGLang', 'MindIE', 'VoxBox'];
const PAGE_SIZE = 20;

interface Filters {
  search: string;
  source?: RecipeSourceFilter;
  backend?: string;
  vendor?: string;
  verified: boolean;
}

interface DrawerState {
  open: boolean;
  title?: string;
  // The recipe a configuration is copied from or belongs to; none for a
  // new one.
  recipe?: RecipeDetail;
  initialValues?: VariantFormValues;
  // The configuration it starts from, for what the drawer does not edit.
  base?: RecipeVariant;
  // The configuration being edited, and the custom recipe holding it.
  editing?: { record: CustomRecipeRecord; name: string };
}

/**
 * Every configuration a deployment can use, flat, its model a column: those
 * for any model first. Anyone who deploys can deploy one; admins and Org
 * owners add their own, copy any other to start from, and edit or delete
 * theirs. An Org owner's belong to the Org, which alone sees them.
 */
const RecipesView: React.FC<{
  onDeploy?: (recipe: { id: string; title: string }, variant: string) => void;
}> = ({ onDeploy }) => {
  const intl = useIntl();
  const canManage = !!useAccess().canSeeOrgAdmin;
  const [rows, setRows] = useState<RecipeVariantRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({
    search: '',
    verified: false
  });
  const [records, setRecords] = useState<CustomRecipeRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [drawer, setDrawer] = useState<DrawerState>({ open: false });
  // Only the newest listing may land: a slower, older one would show what
  // the filters no longer ask for.
  const requestRef = useRef(0);

  const index = useMemo(() => customVariantIndex(records), [records]);

  const load = async (nextPage = page, nextFilters = filters) => {
    const requestId = ++requestRef.current;
    setLoading(true);
    try {
      const [list, custom] = await Promise.all([
        queryRecipeVariants({
          page: nextPage,
          perPage: PAGE_SIZE,
          search: nextFilters.search.trim() || undefined,
          source: nextFilters.source,
          backend: nextFilters.backend,
          vendor: nextFilters.vendor,
          verified: nextFilters.verified || undefined
        }),
        canManage ? queryCustomRecipes() : Promise.resolve({ items: [] })
      ]);
      if (requestId !== requestRef.current) {
        return;
      }
      setRows(list.items || []);
      setTotal(list.pagination?.total || 0);
      setRecords(custom.items || []);
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  };

  const searchRef = useRef(
    _.debounce((next: Filters) => {
      setPage(1);
      load(1, next);
    }, 300)
  );

  useEffect(() => {
    load(1);
  }, []);

  const changeFilters = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    if ('search' in patch) {
      searchRef.current(next);
      return;
    }
    setPage(1);
    load(1, next);
  };

  const sourceLabel = (source: string) =>
    RecipeSourceLabels[source] ||
    intl.formatMessage({
      id: `models.recipe.manage.source.${source}`,
      defaultMessage: source
    });

  const handleSubmit = async (values: VariantFormValues) => {
    await saveCustomVariant({
      values,
      recipe: drawer.recipe,
      base: drawer.base,
      editing: drawer.editing
    });
    message.success(intl.formatMessage({ id: 'common.message.success' }));
    setDrawer({ open: false });
    await load();
  };

  const handleDelete = (record: CustomRecipeRecord, variant: RecipeVariant) => {
    Modal.confirm({
      title: intl.formatMessage({ id: 'models.recipe.manage.delete' }),
      content: intl.formatMessage(
        { id: 'models.recipe.manage.delete.confirm' },
        { name: variant.name }
      ),
      okButtonProps: { danger: true },
      onOk: async () => {
        const rest = withoutVariant(record.recipe, variant.name);
        if (rest.variants.length) {
          await updateCustomRecipe(record.id, rest);
        } else {
          await deleteCustomRecipe(record.id);
        }
        message.success(intl.formatMessage({ id: 'common.message.success' }));
        await load();
      }
    });
  };

  const openNew = () =>
    setDrawer({
      open: true,
      title: intl.formatMessage({ id: 'models.recipe.manage.new' }),
      initialValues: emptyVariantForm()
    });

  const openCopy = async (row: RecipeVariantRow) => {
    const recipe = await queryRecipe(row.recipe_id);
    setDrawer({
      open: true,
      recipe,
      title: intl.formatMessage({ id: 'models.recipe.manage.copy' }),
      base: row.variant,
      initialValues: {
        ...variantToForm(row.variant, recipe.title),
        scope: row.generic ? 'any' : 'model',
        label: intl.formatMessage(
          { id: 'models.recipe.manage.copyLabel' },
          { title: variantTitle(row.variant, intl.formatMessage) }
        ),
        name: copyName(
          row.variant.name,
          recipe.variants.map((v) => v.name)
        )
      }
    });
  };

  const openEdit = async (
    row: RecipeVariantRow,
    record: CustomRecipeRecord
  ) => {
    const recipe = await queryRecipe(row.recipe_id);
    setDrawer({
      open: true,
      recipe,
      title: intl.formatMessage({ id: 'models.recipe.manage.edit' }),
      base: row.variant,
      initialValues: {
        ...variantToForm(row.variant, recipe.title),
        scope: row.generic ? 'any' : 'model'
      },
      editing: { record, name: row.variant.name }
    });
  };

  const takenNames = (drawer.recipe?.variants || [])
    .map((v) => v.name)
    .filter((name) => name !== drawer.editing?.name);

  const renderSource = (variant: RecipeVariant) => (
    <Space size={4} wrap>
      <span>{sourceLabel(variant.origin.source)}</span>
      {VERIFIED.includes(variant.verification) && (
        <Tag variant="filled" color="success" style={{ marginInlineEnd: 0 }}>
          {intl.formatMessage({ id: 'models.recipe.manage.verified' })}
        </Tag>
      )}
    </Space>
  );

  // The row's actions, in the order the list's other pages give theirs: the
  // first is the button, the rest are in its menu.
  const actionsOf = (row: RecipeVariantRow) => {
    const record = canManage ? recordOf(index, row.variant) : undefined;
    const own = OWN_SOURCES.includes(row.variant.origin.source);
    return [
      onDeploy &&
        !row.generic && {
          label: 'common.button.deploy',
          key: 'deploy',
          icon: icons.Deployment
        },
      record && {
        label: 'common.button.edit',
        key: 'edit',
        icon: icons.EditOutlined
      },
      canManage &&
        !record &&
        !own && {
          label: 'common.button.clone',
          key: 'copy',
          icon: icons.CopyOutlined
        },
      record && {
        label: 'common.button.delete',
        key: 'delete',
        icon: icons.DeleteOutlined,
        props: { danger: true }
      }
    ].filter(Boolean) as {
      label: string;
      key: string;
      icon: React.ReactNode;
      props?: { danger?: boolean };
    }[];
  };

  const handleAction = (key: string, row: RecipeVariantRow) => {
    const record = recordOf(index, row.variant);
    if (key === 'deploy') {
      onDeploy?.(
        { id: row.recipe_id, title: row.recipe_title },
        row.variant.name
      );
    }
    if (key === 'copy') {
      openCopy(row);
    }
    if (key === 'edit' && record) {
      openEdit(row, record);
    }
    if (key === 'delete' && record) {
      handleDelete(record, row.variant);
    }
  };

  return (
    <>
      <Flex justify="space-between" gap={16} wrap style={{ marginBottom: 16 }}>
        <Space size={12} wrap>
          <Input
            allowClear
            prefix={<SearchOutlined />}
            style={{ width: 230 }}
            placeholder={intl.formatMessage({
              id: 'models.recipe.manage.search'
            })}
            value={filters.search}
            onChange={(e) => changeFilters({ search: e.target.value })}
          />
          <Select<RecipeSourceFilter>
            allowClear
            style={{ width: 160 }}
            value={filters.source}
            onChange={(source) => changeFilters({ source })}
            placeholder={intl.formatMessage({
              id: 'models.recipe.manage.filter.all'
            })}
            options={[
              {
                label: intl.formatMessage({
                  id: 'models.recipe.manage.filter.platform'
                }),
                value: 'platform'
              },
              {
                label: intl.formatMessage({
                  id: 'models.recipe.manage.filter.custom'
                }),
                value: 'custom'
              },
              {
                label: intl.formatMessage({ id: 'models.recipe.generic' }),
                value: 'generic'
              }
            ]}
          />
          <Select
            allowClear
            style={{ width: 140 }}
            value={filters.backend}
            onChange={(backend) => changeFilters({ backend })}
            placeholder={intl.formatMessage({ id: 'models.form.backend' })}
            options={BACKENDS.map((b) => ({ label: b, value: b }))}
          />
          <Select
            allowClear
            style={{ width: 140 }}
            value={filters.vendor}
            onChange={(vendor) => changeFilters({ vendor })}
            placeholder={intl.formatMessage({
              id: 'models.recipe.manage.vendor'
            })}
            options={Object.entries(RecipeVendorLabels).map(
              ([value, label]) => ({ label, value })
            )}
          />
          <Checkbox
            checked={filters.verified}
            onChange={(e) => changeFilters({ verified: e.target.checked })}
          >
            {intl.formatMessage({ id: 'models.recipe.manage.verifiedOnly' })}
          </Checkbox>
        </Space>
        {canManage && (
          <Button type="primary" onClick={openNew}>
            {intl.formatMessage({ id: 'models.recipe.manage.new' })}
          </Button>
        )}
      </Flex>
      <Table<RecipeVariantRow>
        rowKey={(row) => `${row.recipe_id}::${row.variant.name}`}
        loading={loading}
        dataSource={rows}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total,
          showSizeChanger: false,
          hideOnSinglePage: true,
          onChange: (next) => {
            setPage(next);
            load(next);
          }
        }}
        columns={[
          {
            title: intl.formatMessage({
              id: 'models.recipe.manage.recipe'
            }),
            // The key, as YAML and the API name it, on hover; the backend
            // below a name of the admin's own, which does not say it.
            render: (_, row) => (
              <Space orientation="vertical" size={0}>
                <Tooltip title={row.variant.name} placement="topLeft">
                  <span>{variantTitle(row.variant, intl.formatMessage)}</span>
                </Tooltip>
                {!titleNamesBackend(row.variant) && (
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {row.variant.backend}
                  </Typography.Text>
                )}
              </Space>
            )
          },
          {
            title: intl.formatMessage({ id: 'models.recipe.manage.model' }),
            render: (_, row) =>
              row.generic
                ? intl.formatMessage({ id: 'models.recipe.manage.any' })
                : row.recipe_title
          },
          {
            title: intl.formatMessage({ id: 'models.recipe.manage.version' }),
            render: (_, row) => row.variant.backend_version || '-'
          },
          {
            title: intl.formatMessage({
              id: 'models.recipe.manage.sourceColumn'
            }),
            render: (_, row) => renderSource(row.variant)
          },
          {
            title: intl.formatMessage({ id: 'common.table.operation' }),
            render: (_, row) => {
              const items = actionsOf(row);
              return items.length ? (
                <DropdownButtons
                  items={items}
                  onSelect={(key) => handleAction(key, row)}
                />
              ) : null;
            }
          }
        ]}
      />
      <RecipeVariantDrawer
        open={drawer.open}
        title={drawer.title || ''}
        recipe={drawer.recipe}
        initialValues={drawer.initialValues}
        takenNames={takenNames}
        // A configuration's model is chosen when it is created; a copy or an
        // edit stays with the one it has.
        scopeEditable={!drawer.recipe}
        onCancel={() => setDrawer({ open: false })}
        onOk={handleSubmit}
      />
    </>
  );
};

export default RecipesView;
