import { getCurrentOrg } from '@/atoms/user';
import { PaginationKey, TABLE_SORT_DIRECTIONS } from '@/config/settings';
import { usePaginationStatus } from '@/hooks/use-pagination-status';
import {
  downloadFile,
  filenameFromDisposition,
  readResponseError
} from '@/utils/download-stream';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import {
  AutoTooltip,
  BaseSelect,
  DropdownButtons,
  PageTools,
  Table as SealTable,
  icons,
  useTableRowSelection,
  type TableColumnProps,
  type TableOrder
} from '@gpustack/core-ui';
import { useAccess, useIntl } from '@umijs/max';
import { useDebounceFn, useSize } from 'ahooks';
import { Button, Input, Modal, Space, Tag, Tooltip, message } from 'antd';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  RecipeHardwareOption,
  deleteCustomRecipe,
  exportRecipes,
  queryCustomRecipe,
  queryRecipe,
  queryRecipeBackends,
  queryRecipeHardware,
  queryRecipeVariants,
  updateCustomRecipe
} from '../../apis/recipes';
import {
  CUSTOM_RECIPE_SOURCE,
  CustomRecipeRecord,
  RecipeDetail,
  RecipeSourceFilter,
  RecipeSources,
  RecipeVariant,
  RecipeVariantRow,
  RecipeVendorLabels,
  TITLE_SEPARATOR,
  backendTitle,
  recipeSourceLabel,
  titleTail,
  variantTitle,
  verificationLabel
} from '../../config/recipes';
import RecipeSource from '../recipe/recipe-source';
import ContributeRecipe from './contribute-recipe';
import {
  VariantFormValues,
  copyName,
  managementId,
  variantToForm,
  withoutVariant
} from './custom-recipe';
import ImportRecipesModal from './import-recipes-modal';
import RecipeVariantDrawer, { emptyVariantForm } from './recipe-variant-drawer';
import { saveCustomVariant } from './save-variant';

const VERIFIED = ['upstream-verified', 'gpustack-verified'];
const BACKENDS = ['vLLM', 'SGLang', 'MindIE', 'VoxBox', 'Custom'];
const DEFAULT_PAGE_SIZE = 20;
// Reserve space for long recipe and model names beside the other columns.
const MIN_WIDTH_WITH_VERSION = 1400;

interface Filters {
  search: string;
  source?: RecipeSourceFilter;
  backend?: string;
  vendor?: string;
  hardware?: string;
}

interface Sort {
  field?: string;
  order?: 'ascend' | 'descend' | null;
}

const sortBy = ({ field, order }: Sort) =>
  field && order ? `${order === 'descend' ? '-' : ''}${field}` : undefined;

// A row's key, which names the configuration to export: recipe ids are
// repositories, which hold no "::".
const KEY_SEPARATOR = '::';
const rowKey = (row: RecipeVariantRow) =>
  `${row.recipe_id}${KEY_SEPARATOR}${row.variant.name}`;
const refOf = (key: React.Key) => {
  const [recipeId, ...name] = String(key).split(KEY_SEPARATOR);
  return { recipe_id: recipeId, name: name.join(KEY_SEPARATOR) };
};
const hardwareOptionValue = (vendor: string, label: string) =>
  `${vendor}${KEY_SEPARATOR}${label}`;
const parseHardwareValue = (value?: string) => {
  if (!value) return undefined;
  const index = value.indexOf(KEY_SEPARATOR);
  if (index === -1) return { vendor: undefined, label: value };
  return {
    vendor: value.slice(0, index) || undefined,
    label: value.slice(index + KEY_SEPARATOR.length)
  };
};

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
 * List deployable configurations with custom recipes first. Admins and
 * Org owners can create, clone, edit and delete their own configurations.
 * Recipes created by an Org owner are visible only within that Org.
 */
const RecipesView: React.FC<{
  onBrowse: (row: RecipeVariantRow) => void;
  onDeploy?: (recipe: { id: string; title: string }, variant: string) => void;
}> = ({ onBrowse, onDeploy }) => {
  const intl = useIntl();
  const canManage = !!useAccess().canSeeOrgAdmin;
  const { pagination, setPagination } = usePaginationStatus(
    PaginationKey.Recipes
  );
  const [rows, setRows] = useState<RecipeVariantRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(
    pagination.perPage || DEFAULT_PAGE_SIZE
  );
  const [filters, setFilters] = useState<Filters>({
    search: ''
  });
  const [hardwareOptions, setHardwareOptions] = useState<
    RecipeHardwareOption[]
  >([]);
  const [backendNames, setBackendNames] = useState<string[]>(BACKENDS);
  const owner = getCurrentOrg()?.id ?? null;
  const [loading, setLoading] = useState(false);
  // Set once the first listing lands, so the table shows no empty state
  // before it.
  const [loadend, setLoadend] = useState(false);
  const [drawer, setDrawer] = useState<DrawerState>({ open: false });
  const [sort, setSort] = useState<Sort>({});
  const toolbarRef = useRef<HTMLDivElement>(null);
  const availableWidth = useSize(toolbarRef)?.width ?? 0;
  const compact = availableWidth < MIN_WIDTH_WITH_VERSION;
  const rowSelection = useTableRowSelection();
  const selected = rowSelection.selectedRowKeys;
  const [importing, setImporting] = useState(false);
  // Only the newest listing may land: a slower, older one would show what
  // the filters no longer ask for.
  const requestRef = useRef(0);
  const drawerRequest = useRef(0);

  // The table reads each row's key off the row itself.
  const tableRows = useMemo(
    () => rows.map((row) => ({ ...row, key: rowKey(row) })),
    [rows]
  );

  const handleTableSort = (order: TableOrder | Array<TableOrder>) => {
    const {
      columnKey,
      field,
      order: direction
    } = Array.isArray(order) ? order[0] || { order: null } : order;
    const next = { field: columnKey || field, order: direction };
    cancelSearch();
    setSort(next);
    setPage(1);
    load(1, filters, next);
  };

  const load = async (
    nextPage = page,
    nextFilters = filters,
    nextSort = sort,
    nextPageSize = pageSize
  ) => {
    const requestId = ++requestRef.current;
    setLoading(true);
    try {
      const selectedHardware = parseHardwareValue(nextFilters.hardware);
      const list = await queryRecipeVariants({
        page: nextPage,
        perPage: nextPageSize,
        search: nextFilters.search.trim() || undefined,
        source: nextFilters.source,
        backend: nextFilters.backend,
        vendor: nextFilters.vendor || selectedHardware?.vendor,
        hardware: selectedHardware?.label,
        sort_by: sortBy(nextSort)
      });
      if (requestId !== requestRef.current) {
        return;
      }
      const count = list.pagination?.total || 0;
      const lastPage = Math.max(1, Math.ceil(count / nextPageSize));
      if (!list.items?.length && nextPage > lastPage) {
        setPage(lastPage);
        await load(lastPage, nextFilters, nextSort, nextPageSize);
        return;
      }
      setRows(list.items || []);
      setTotal(count);
    } catch (error) {
      const detail = await readResponseError(error);
      if (requestId !== requestRef.current) return;
      setRows([]);
      setTotal(0);
      rowSelection.clearSelections();
      message.error(
        detail || intl.formatMessage({ id: 'models.recipe.manage.loadFailed' })
      );
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
        setLoadend(true);
      }
    }
  };

  const { run: search, cancel: cancelSearch } = useDebounceFn(
    (next: Filters) => {
      setPage(1);
      load(1, next);
    },
    { wait: 300 }
  );

  const loadHardware = async () => {
    try {
      const res = await queryRecipeHardware();
      setHardwareOptions(res?.items || []);
    } catch {
      // Keep previous options when hardware metadata fails to load.
    }
  };

  const loadBackends = async () => {
    try {
      const res = await queryRecipeBackends();
      const listed = (res?.items || [])
        .filter((item) => item.enabled)
        .map((item) => item.backend_name);
      const merged = [
        ...BACKENDS,
        ...listed.filter((name) => !BACKENDS.includes(name))
      ];
      setBackendNames(merged);
    } catch {
      // Fall back to built-in backends when backend list is unavailable.
    }
  };

  useEffect(() => {
    load(1);
    loadHardware();
    loadBackends();
    return () => {
      drawerRequest.current++;
      requestRef.current += 1;
    };
  }, []);

  const gpuFilterOptions = useMemo(() => {
    const items = filters.vendor
      ? hardwareOptions.filter((item) => item.vendor === filters.vendor)
      : hardwareOptions;
    return items.map((item) => ({
      value: hardwareOptionValue(item.vendor, item.label),
      label: filters.vendor
        ? item.label
        : `${RecipeVendorLabels[item.vendor] || item.vendor} · ${item.label}`
    }));
  }, [hardwareOptions, filters.vendor]);

  const changeFilters = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    if ('search' in patch) {
      requestRef.current += 1;
      search(next);
      return;
    }
    cancelSearch();
    setPage(1);
    load(1, next);
  };

  const handleExport = async (keys: React.Key[]) => {
    try {
      const { data, headers } = await exportRecipes({
        variants: keys.map(refOf)
      });
      downloadFile(
        data,
        filenameFromDisposition(headers?.['content-disposition']) ||
          'recipes.yaml'
      );
    } catch (error) {
      const detail = await readResponseError(error);
      message.error(
        detail || intl.formatMessage({ id: 'common.message.downloadFailed' })
      );
    }
  };

  const handleSubmit = async (values: VariantFormValues) => {
    const ticket = drawerRequest.current;
    try {
      await saveCustomVariant({
        values,
        recipe: drawer.recipe,
        base: drawer.base,
        editing: drawer.editing
      });
    } catch {
      // The API client displays the error. Preserve the draft for retry.
      return;
    }
    if (ticket !== drawerRequest.current) return;
    message.success(intl.formatMessage({ id: 'common.message.success' }));
    setDrawer({ open: false });
    // A configuration renamed is no longer the one selected.
    rowSelection.clearSelections();
    await load();
    loadHardware();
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
          await updateCustomRecipe(record.id, rest, record.revision);
        } else {
          await deleteCustomRecipe(record.id, record.revision);
        }
        message.success(intl.formatMessage({ id: 'common.message.success' }));
        rowSelection.clearSelections();
        await load();
        loadHardware();
      }
    });
  };

  const openNew = () => {
    drawerRequest.current++;
    setDrawer({
      open: true,
      title: intl.formatMessage({ id: 'models.recipe.manage.new' }),
      initialValues: emptyVariantForm()
    });
  };

  const openCopy = (row: RecipeVariantRow, recipe: RecipeDetail) => {
    setDrawer({
      open: true,
      recipe,
      title: intl.formatMessage({ id: 'models.recipe.manage.copy' }),
      base: row.variant,
      initialValues: {
        ...variantToForm(row.variant),
        scope: row.generic ? 'any' : 'model',
        // What follows the parts the form chooses: one of your own's name,
        // else what the original is tuned for and its strategy.
        name: copyName(
          row.variant.origin.source === CUSTOM_RECIPE_SOURCE
            ? row.variant.name
            : titleTail(row.variant, intl.formatMessage).join(TITLE_SEPARATOR),
          recipe.variants.map((v) => v.name)
        )
      }
    });
  };

  const openEdit = (
    row: RecipeVariantRow,
    record: CustomRecipeRecord,
    recipe: RecipeDetail
  ) => {
    setDrawer({
      open: true,
      recipe,
      title: intl.formatMessage({ id: 'models.recipe.manage.edit' }),
      base: row.variant,
      initialValues: {
        ...variantToForm(row.variant),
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
      <RecipeSource origin={variant.origin} />
      {VERIFIED.includes(variant.verification) && (
        <Tooltip title={verificationLabel(variant, intl.formatMessage)}>
          <Tag variant="filled" color="success" style={{ marginInlineEnd: 0 }}>
            {intl.formatMessage({ id: 'models.recipe.manage.verified' })}
          </Tag>
        </Tooltip>
      )}
    </Space>
  );

  // The row's actions, in the order the list's other pages give theirs: the
  // first is the button, the rest are in its menu. One for any model names
  // no model to deploy from here; any can be cloned to start another from,
  // or exported on its own as the toolbar exports the selected ones.
  const actionsOf = (row: RecipeVariantRow) => {
    const record = canManage ? managementId(row.variant, owner) : undefined;
    return [
      onDeploy && {
        label: row.generic
          ? 'models.recipe.manage.anyModelDeployTips'
          : 'common.button.deploy',
        key: 'deploy',
        icon: icons.Deployment,
        disabled: !!row.generic
      },
      record && {
        label: 'common.button.edit',
        key: 'edit',
        icon: icons.EditOutlined
      },
      canManage && {
        label: 'common.button.clone',
        key: 'copy',
        icon: icons.CopyOutlined
      },
      {
        label: 'models.button.exportYaml',
        key: 'export',
        icon: icons.DownloadOutlined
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
      disabled?: boolean;
      props?: { danger?: boolean };
    }[];
  };

  const handleAction = async (key: string, row: RecipeVariantRow) => {
    const ticket = ++drawerRequest.current;
    if (key === 'deploy') {
      if (row.generic) return;
      onDeploy?.(
        { id: row.recipe_id, title: row.recipe_title },
        row.variant.name
      );
      return;
    }
    if (key === 'export') {
      return handleExport([rowKey(row)]);
    }
    try {
      if (key === 'copy') {
        const recipe = await queryRecipe(row.recipe_id);
        if (ticket === drawerRequest.current) openCopy(row, recipe);
        return;
      }
      const id = managementId(row.variant, owner);
      if (!id) return;
      const record = await queryCustomRecipe(id);
      if (ticket !== drawerRequest.current) return;
      if (record.revision !== row.variant.origin.revision) {
        message.warning(
          intl.formatMessage({ id: 'models.recipe.manage.changed' })
        );
        await load();
        return;
      }
      if (key === 'delete') {
        handleDelete(record, row.variant);
      } else if (key === 'edit') {
        const recipe = await queryRecipe(row.recipe_id);
        if (ticket === drawerRequest.current) openEdit(row, record, recipe);
      }
    } catch {
      // Both detail endpoints report failures through the API client.
    }
  };

  const columns: TableColumnProps[] = [
    {
      title: intl.formatMessage({ id: 'models.recipe.manage.recipe' }),
      dataIndex: 'title',
      key: 'title',
      hideable: false,
      minWidth: 260,
      span: 5,
      sorter: true,
      sortOrder: sort.field === 'title' ? sort.order : null,
      // The key, as YAML and the API name it, on hover: one of your own
      // shows its name already.
      render: (_: unknown, row: RecipeVariantRow) => (
        <button
          type="button"
          aria-haspopup="dialog"
          style={{
            maxWidth: '100%',
            textAlign: 'left',
            padding: 0,
            border: 0,
            background: 'none',
            color: 'var(--ant-color-link)',
            font: 'inherit',
            cursor: 'pointer'
          }}
          onClick={(event) => {
            event.stopPropagation();
            onBrowse(row);
          }}
        >
          <AutoTooltip
            ghost
            minWidth={0}
            showTitle={row.variant.origin.source !== CUSTOM_RECIPE_SOURCE}
            title={
              row.variant.origin.source === CUSTOM_RECIPE_SOURCE
                ? undefined
                : row.variant.name
            }
            tooltipProps={{ placement: 'topLeft' }}
          >
            {variantTitle(row.variant, intl.formatMessage)}
          </AutoTooltip>
        </button>
      )
    },
    {
      title: intl.formatMessage({ id: 'models.recipe.manage.model' }),
      dataIndex: 'model',
      key: 'model',
      minWidth: 232,
      sorter: true,
      sortOrder: sort.field === 'model' ? sort.order : null,
      render: (_: unknown, row: RecipeVariantRow) => (
        <AutoTooltip ghost>
          {row.generic
            ? intl.formatMessage({ id: 'models.recipe.manage.any' })
            : row.recipe_title}
        </AutoTooltip>
      )
    },
    {
      title: intl.formatMessage({ id: 'models.recipe.manage.version' }),
      dataIndex: 'backend_version',
      key: 'backend_version',
      width: 200,
      defaultHidden: compact,
      sorter: true,
      sortOrder: sort.field === 'backend_version' ? sort.order : null,
      render: (_: unknown, row: RecipeVariantRow) => (
        <AutoTooltip ghost>
          {row.variant.backend_version ||
            row.variant.deployment?.image_name ||
            '-'}
        </AutoTooltip>
      )
    },
    {
      title: intl.formatMessage({ id: 'models.recipe.manage.sourceColumn' }),
      dataIndex: 'source',
      key: 'source',
      minWidth: 256,
      sorter: true,
      sortOrder: sort.field === 'source' ? sort.order : null,
      render: (_: unknown, row: RecipeVariantRow) => renderSource(row.variant)
    },
    {
      title: intl.formatMessage({ id: 'common.table.operation' }),
      dataIndex: 'operation',
      key: 'operation',
      hideable: false,
      resizable: false,
      width: 150,
      render: (_: unknown, row: RecipeVariantRow) => (
        <DropdownButtons
          items={actionsOf(row)}
          onSelect={(key) => handleAction(key, row)}
        />
      )
    }
  ];

  return (
    <>
      <div ref={toolbarRef}>
        <PageTools
          marginTop={0}
          marginBottom={16}
          style={{ flexWrap: 'wrap', gap: compact ? 8 : 16 }}
          left={
            <Space size={compact ? 6 : 8} wrap>
              <Input
                allowClear
                prefix={
                  <SearchOutlined
                    style={{ color: 'var(--ant-color-text-placeholder)' }}
                  />
                }
                style={{ width: compact ? 210 : 230 }}
                placeholder={intl.formatMessage({
                  id: 'models.recipe.manage.search'
                })}
                value={filters.search}
                onChange={(e) => changeFilters({ search: e.target.value })}
              />
              <BaseSelect
                allowClear
                style={{ width: compact ? 166 : 176 }}
                value={filters.source}
                onChange={(source) =>
                  changeFilters({
                    source: source as RecipeSourceFilter | undefined
                  })
                }
                placeholder={intl.formatMessage({
                  id: 'models.recipe.manage.filter.all'
                })}
                options={RecipeSources.map((value) => ({
                  value,
                  label: recipeSourceLabel(value, intl.formatMessage)
                }))}
              />
              <BaseSelect
                allowClear
                style={{ width: compact ? 100 : 140 }}
                value={filters.backend}
                onChange={(backend) =>
                  changeFilters({ backend: backend as string | undefined })
                }
                placeholder={intl.formatMessage({ id: 'models.form.backend' })}
                options={backendNames.map((b) => ({
                  label:
                    b === 'Custom'
                      ? intl.formatMessage({ id: 'backend.custom' })
                      : backendTitle(b),
                  value: b
                }))}
              />
              <BaseSelect
                allowClear
                style={{ width: compact ? 120 : 140 }}
                value={filters.vendor}
                onChange={(vendor) => {
                  const nextVendor = vendor as string | undefined;
                  const selectedHardware = parseHardwareValue(filters.hardware);
                  const keepHardware =
                    !selectedHardware ||
                    !nextVendor ||
                    selectedHardware.vendor === nextVendor;
                  changeFilters({
                    vendor: nextVendor,
                    hardware: keepHardware ? filters.hardware : undefined
                  });
                }}
                placeholder={intl.formatMessage({
                  id: 'models.recipe.manage.vendor'
                })}
                options={Object.entries(RecipeVendorLabels).map(
                  ([value, label]) => ({ label, value })
                )}
              />
              <BaseSelect
                allowClear
                showSearch
                optionFilterProp="label"
                style={{ width: compact ? 150 : 180 }}
                value={filters.hardware}
                onChange={(hardware) =>
                  changeFilters({ hardware: hardware as string | undefined })
                }
                placeholder={intl.formatMessage({
                  id: 'models.recipe.manage.gpuModel'
                })}
                options={gpuFilterOptions}
              />
            </Space>
          }
          right={
            <Space size={compact ? 6 : 12} wrap>
              <ContributeRecipe />
              {canManage && (
                <Button onClick={() => setImporting(true)}>
                  {intl.formatMessage({ id: 'models.button.importYaml' })}
                </Button>
              )}
              <Tooltip
                title={
                  selected.length
                    ? ''
                    : intl.formatMessage({
                        id: 'models.recipe.manage.exportTips'
                      })
                }
              >
                <Button
                  disabled={!selected.length}
                  onClick={() => handleExport(selected)}
                >
                  {intl.formatMessage({ id: 'models.button.exportYaml' })}
                  {selected.length ? ` (${selected.length})` : ''}
                </Button>
              </Tooltip>
              {canManage && (
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={openNew}
                >
                  {intl.formatMessage({ id: 'models.recipe.manage.new' })}
                </Button>
              )}
            </Space>
          }
        />
      </div>
      <SealTable
        tableName={PaginationKey.Recipes}
        rowKey="key"
        columns={columns}
        dataSource={tableRows}
        rowSelection={rowSelection}
        loading={loading}
        loadend={loadend}
        sortDirections={TABLE_SORT_DIRECTIONS}
        showSorterTooltip={false}
        scroll={{ x: true }}
        onTableSort={handleTableSort}
        pagination={{
          size: 'middle',
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          hideOnSinglePage: pageSize === DEFAULT_PAGE_SIZE,
          onChange: (next, nextSize) => {
            cancelSearch();
            const resolvedSize = nextSize ?? pageSize;
            const resolvedPage = resolvedSize !== pageSize ? 1 : next;
            setPage(resolvedPage);
            setPageSize(resolvedSize);
            if (resolvedSize !== pageSize) {
              setPagination({ perPage: resolvedSize });
            }
            load(resolvedPage, filters, sort, resolvedSize);
          }
        }}
      />
      <RecipeVariantDrawer
        open={drawer.open}
        title={drawer.title || ''}
        recipe={drawer.recipe}
        initialValues={drawer.initialValues}
        takenNames={takenNames}
        base={drawer.base}
        // A configuration's model is chosen when it is created; a copy or an
        // edit stays with the one it has.
        scopeEditable={!drawer.recipe}
        onCancel={() => {
          drawerRequest.current++;
          setDrawer({ open: false });
        }}
        onOk={handleSubmit}
      />
      <ImportRecipesModal
        open={importing}
        onCancel={() => setImporting(false)}
        onImported={() => {
          setImporting(false);
          load();
          loadHardware();
        }}
      />
    </>
  );
};

export default RecipesView;
