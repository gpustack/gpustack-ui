import ToolbarConfigProvider from '@/components/toolbar-config-provider';
import { PageAction } from '@/config';
import type { PageActionType } from '@/config/types';
import { usePluginListColumns } from '@/plugins/list-extra-columns';
import {
  CloudServerOutlined,
  DeleteOutlined,
  DownOutlined,
  EditOutlined,
  PlusOutlined,
  SearchOutlined,
  SyncOutlined
} from '@ant-design/icons';
import {
  AutoTooltip,
  BaseSelect,
  DeleteModal,
  GSDrawer,
  IconFont,
  NoResult,
  OverlayScroller
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import type { MenuProps } from 'antd';
import {
  Button,
  Dropdown,
  Flex,
  Input,
  Pagination,
  Space,
  Spin,
  Tooltip,
  message
} from 'antd';
import { createStyles } from 'antd-style';
import dayjs from 'dayjs';
import React, { useEffect, useRef, useState } from 'react';
import {
  createCredential,
  deleteCredential,
  queryCredentialList,
  updateCredential
} from '../apis';
import {
  CloudProviderList,
  ProviderLabelMap,
  ProviderType,
  ProviderValueMap
} from '../config';
import {
  CredentialFormData as FormData,
  CredentialListItem as ListItem
} from '../config/types';
import { buildCredentialPayload } from '../utils/credentials';
import AddCredential from './add-credential';
import ShuihuaIcon from './shuihua-icon';

const DRAWER_WIDTH = 680;
const DEFAULT_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;
const ALL_PROVIDERS = 'all';

const renderProviderIcon = (
  provider?: ProviderType | string | null,
  size = 22
) => {
  if (provider === ProviderValueMap.DigitalOcean) {
    return (
      <IconFont
        type="icon-digitalocean"
        style={{ color: 'var(--ant-blue-6)', fontSize: size }}
      />
    );
  }
  if (provider === ProviderValueMap.Shuihua) {
    return <ShuihuaIcon style={{ fontSize: size }} />;
  }
  if (provider === ProviderValueMap.Fluence) {
    return (
      <CloudServerOutlined
        style={{ color: 'var(--ant-blue-6)', fontSize: size }}
      />
    );
  }
  return (
    <IconFont
      type="icon-credential-outline"
      style={{ color: 'var(--ant-color-text-secondary)', fontSize: size }}
    />
  );
};

const providerMenuItems: MenuProps['items'] = [
  {
    key: ProviderValueMap.DigitalOcean,
    label: ProviderLabelMap[ProviderValueMap.DigitalOcean],
    icon: (
      <IconFont
        type="icon-digitalocean"
        style={{ color: 'var(--ant-blue-6)' }}
      />
    )
  },
  {
    key: ProviderValueMap.Shuihua,
    label: ProviderLabelMap[ProviderValueMap.Shuihua],
    // No tint: this mark carries its own brand fill, unlike the glyph above.
    icon: <ShuihuaIcon />
  },
  {
    key: ProviderValueMap.Fluence,
    label: ProviderLabelMap[ProviderValueMap.Fluence],
    icon: <CloudServerOutlined style={{ color: 'var(--ant-blue-6)' }} />
  }
];

const useStyles = createStyles(({ css }) => ({
  shell: css`
    height: 100%;
    min-height: 0;
  `,
  root: css`
    flex: 1;
    min-height: 0;
    padding: 16px 24px;
  `,
  toolbar: css`
    flex-shrink: 0;
  `,
  searchInput: css`
    flex: 1;
    min-width: 140px;
    max-width: 220px;
  `,
  listContainer: css`
    flex: 0 1 auto;
    min-height: 0;
    border-radius: 6px;
    border: 1px solid var(--ant-color-border);
    background-color: var(--ant-color-bg-container);
    overflow: hidden;
  `,
  listBody: css`
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
  `,
  row: css`
    padding: 14px 16px;
    transition: background-color 0.15s ease;

    & + & {
      border-top: 1px solid var(--ant-color-split);
    }

    &:hover {
      background-color: var(--ant-control-item-bg-hover);
    }
  `,
  providerIcon: css`
    width: 24px;
    height: 24px;
    flex-shrink: 0;
  `,
  rowTitle: css`
    font-weight: 500;
    font-size: 14px;
    color: var(--ant-color-text);
  `,
  description: css`
    font-size: 12px;
    color: var(--ant-color-text-secondary);
    line-height: 1.5;
  `,
  meta: css`
    font-size: 12px;
    color: var(--ant-color-text-tertiary);
    font-variant-numeric: tabular-nums;
  `,
  metaValue: css`
    color: var(--ant-color-text-secondary);
  `,
  metaDot: css`
    color: var(--ant-color-text-quaternary);
  `,
  footer: css`
    flex-shrink: 0;
    padding: 12px 24px;
    border-top: 1px solid var(--ant-color-split);
    background-color: var(--ant-color-bg-elevated);
  `
}));

interface QueryState {
  page: number;
  perPage: number;
  search: string;
  provider: string;
}

interface CredentialsDrawerProps {
  open: boolean;
  onClose: () => void;
}

const CredentialsDrawer: React.FC<CredentialsDrawerProps> = ({
  open,
  onClose
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const pluginCols = usePluginListColumns('cloudCredentials');
  const modalRef = useRef<any>(null);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [queryParams, setQueryParams] = useState<QueryState>({
    page: 1,
    perPage: DEFAULT_PAGE_SIZE,
    search: '',
    provider: ALL_PROVIDERS
  });
  const [dataSource, setDataSource] = useState<{
    dataList: ListItem[];
    total: number;
    loading: boolean;
    loadend: boolean;
  }>({
    dataList: [],
    total: 0,
    loading: false,
    loadend: false
  });
  const [formState, setFormState] = useState<{
    open: boolean;
    action: PageActionType;
    provider: ProviderType;
    title: string;
    currentData?: ListItem;
  }>({
    open: false,
    action: PageAction.CREATE,
    provider: null,
    title: '',
    currentData: undefined
  });

  const providerFilterOptions = [
    {
      value: ALL_PROVIDERS,
      label: intl.formatMessage({
        id: 'clusters.credential.filter.allProviders'
      })
    },
    ...CloudProviderList.map((key) => ({
      value: key,
      label: ProviderLabelMap[key] || key
    }))
  ];

  const cancelPendingSearch = () => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
  };

  const fetchCredentials = async (params: QueryState) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++seqRef.current;

    const filterByProvider = params.provider !== ALL_PROVIDERS;
    setDataSource((prev) => ({ ...prev, loading: true }));
    try {
      const res = await queryCredentialList(
        {
          // The backend list endpoint filters by `search` but not `provider`.
          // Fetch all matching items when narrowing by provider so counts and
          // pagination stay accurate without changing backend APIs.
          page: filterByProvider ? -1 : params.page,
          ...(filterByProvider ? {} : { perPage: params.perPage }),
          ...(params.search.trim() ? { search: params.search.trim() } : {})
        },
        { signal: controller.signal }
      );
      if (seq !== seqRef.current) {
        return;
      }
      if (filterByProvider) {
        const filtered = (res?.items || []).filter(
          (item) => item.provider === params.provider
        );
        const start = (params.page - 1) * params.perPage;
        setDataSource({
          dataList: filtered.slice(start, start + params.perPage),
          total: filtered.length,
          loading: false,
          loadend: true
        });
      } else {
        setDataSource({
          dataList: res?.items || [],
          total: res?.pagination?.total || 0,
          loading: false,
          loadend: true
        });
      }
    } catch (error: any) {
      if (
        controller.signal.aborted ||
        error?.name === 'AbortError' ||
        error?.name === 'CanceledError' ||
        seq !== seqRef.current
      ) {
        return;
      }
      setDataSource((prev) => ({
        ...prev,
        loading: false,
        loadend: true
      }));
    }
  };

  useEffect(() => {
    if (open) {
      cancelPendingSearch();
      const initial: QueryState = {
        page: 1,
        perPage: DEFAULT_PAGE_SIZE,
        search: '',
        provider: ALL_PROVIDERS
      };
      setSearchInput('');
      setQueryParams(initial);
      void fetchCredentials(initial);
    } else {
      cancelPendingSearch();
      abortRef.current?.abort();
      setFormState((prev) => ({
        ...prev,
        open: false,
        currentData: undefined
      }));
    }
    return () => {
      cancelPendingSearch();
      abortRef.current?.abort();
    };
  }, [open]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchInput(value);
    cancelPendingSearch();
    searchTimerRef.current = setTimeout(() => {
      const next = { ...queryParams, page: 1, search: value };
      setQueryParams(next);
      void fetchCredentials(next);
    }, SEARCH_DEBOUNCE_MS);
  };

  const handleImmediateSearch = () => {
    cancelPendingSearch();
    const next = { ...queryParams, page: 1, search: searchInput };
    setQueryParams(next);
    void fetchCredentials(next);
  };

  const handleProviderFilterChange = (provider: string) => {
    cancelPendingSearch();
    const next = { ...queryParams, page: 1, search: searchInput, provider };
    setQueryParams(next);
    void fetchCredentials(next);
  };

  const handleRefresh = () => {
    cancelPendingSearch();
    void fetchCredentials(queryParams);
  };

  const handlePageChange = (page: number, pageSize: number) => {
    cancelPendingSearch();
    const next = { ...queryParams, page, perPage: pageSize };
    setQueryParams(next);
    void fetchCredentials(next);
  };

  const handleAddCredential = (providerKey: string) => {
    setFormState({
      open: true,
      action: PageAction.CREATE,
      provider: providerKey as ProviderType,
      title: intl.formatMessage(
        { id: 'clusters.button.add.credential' },
        {
          provider: ProviderLabelMap[providerKey] || providerKey
        }
      ),
      currentData: undefined
    });
  };

  const handleEditCredential = (row: ListItem) => {
    setFormState({
      open: true,
      action: PageAction.EDIT,
      provider: row.provider,
      title: intl.formatMessage(
        { id: 'common.button.edit.item' },
        { name: row.name }
      ),
      currentData: row
    });
  };

  const handleDeleteCredential = (row: ListItem) => {
    modalRef.current?.show({
      content: 'menu.resources.credentials',
      operation: 'common.delete.single.confirm',
      name: row.name,
      async onOk() {
        await deleteCredential(row.id);
        const nextPage =
          dataSource.dataList.length === 1 && queryParams.page > 1
            ? queryParams.page - 1
            : queryParams.page;
        const next = { ...queryParams, page: nextPage };
        setQueryParams(next);
        await fetchCredentials(next);
      }
    });
  };

  const handleFormOk = async (values: FormData) => {
    const payload = buildCredentialPayload(values, {
      action: formState.action,
      provider: formState.provider
    });

    if (formState.action === PageAction.EDIT && formState.currentData) {
      await updateCredential({
        id: formState.currentData.id,
        data: payload
      });
    } else {
      await createCredential({ data: payload });
    }

    setFormState((prev) => ({
      ...prev,
      open: false,
      currentData: undefined
    }));
    message.success(intl.formatMessage({ id: 'common.message.success' }));
    await fetchCredentials(queryParams);
  };

  const handleFormCancel = () => {
    setFormState((prev) => ({
      ...prev,
      open: false,
      currentData: undefined
    }));
  };

  const activeFilters: Record<string, string> = {};
  if (queryParams.search.trim()) {
    activeFilters.search = queryParams.search.trim();
  }
  if (queryParams.provider !== ALL_PROVIDERS) {
    activeFilters.provider = queryParams.provider;
  }

  const showPagination =
    dataSource.total > queryParams.perPage ||
    queryParams.perPage !== DEFAULT_PAGE_SIZE;

  const formatTotal = (total: number) =>
    intl.formatMessage(
      { id: 'common.table.total' },
      { total: total.toLocaleString() }
    );

  return (
    <>
      <GSDrawer
        title={intl.formatMessage({ id: 'menu.resources.credentials' })}
        open={open}
        onClose={onClose}
        keyboard={!formState.open}
        destroyOnHidden
        styles={{
          wrapper: { width: DRAWER_WIDTH },
          body: { paddingBlock: 0, overflow: 'hidden' }
        }}
        footer={false}
      >
        <Flex vertical className={styles.shell}>
          <Flex vertical gap={16} className={styles.root}>
            <ToolbarConfigProvider>
              <Flex
                align="center"
                justify="space-between"
                gap={8}
                wrap
                className={styles.toolbar}
              >
                <Flex align="center" gap={8} style={{ flex: 1, minWidth: 0 }}>
                  <Input
                    value={searchInput}
                    allowClear
                    prefix={
                      <SearchOutlined
                        style={{ color: 'var(--ant-color-text-placeholder)' }}
                      />
                    }
                    placeholder={intl.formatMessage({
                      id: 'common.filter.name'
                    })}
                    onChange={handleSearchChange}
                    onPressEnter={handleImmediateSearch}
                    className={styles.searchInput}
                  />
                  <BaseSelect
                    value={queryParams.provider}
                    options={providerFilterOptions}
                    onChange={handleProviderFilterChange}
                    style={{ width: 152, flexShrink: 0 }}
                  />
                  <Tooltip
                    title={intl.formatMessage({
                      id: 'common.button.refresh'
                    })}
                  >
                    <Button
                      icon={<SyncOutlined spin={dataSource.loading} />}
                      onClick={handleRefresh}
                      aria-label={intl.formatMessage({
                        id: 'common.button.refresh'
                      })}
                    />
                  </Tooltip>
                </Flex>
                <Dropdown
                  trigger={['click']}
                  menu={{
                    items: providerMenuItems,
                    onClick: ({ key }) => handleAddCredential(key)
                  }}
                >
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    style={{ flexShrink: 0 }}
                  >
                    {intl.formatMessage({
                      id: 'clusters.button.addCredential'
                    })}
                    <DownOutlined style={{ fontSize: 12 }} />
                  </Button>
                </Dropdown>
              </Flex>
            </ToolbarConfigProvider>

            <Flex vertical className={styles.listContainer}>
              <Flex vertical className={styles.listBody}>
                <OverlayScroller
                  styles={{
                    wrapper: {
                      flex: '1 1 auto',
                      minHeight: 0,
                      maxHeight: '100%',
                      paddingInline: 0
                    }
                  }}
                >
                  <Spin spinning={dataSource.loading && dataSource.loadend}>
                    {!dataSource.loadend && dataSource.loading ? (
                      <Flex
                        align="center"
                        justify="center"
                        style={{ minHeight: 220 }}
                      >
                        <Spin />
                      </Flex>
                    ) : dataSource.dataList.length === 0 ? (
                      <NoResult
                        minHeight={260}
                        loading={dataSource.loading}
                        loadend={dataSource.loadend}
                        dataSource={[]}
                        image={<IconFont type="icon-credential-outline" />}
                        filters={activeFilters}
                        noFoundText={intl.formatMessage({
                          id: 'noresult.credentials.nofound'
                        })}
                        title={intl.formatMessage({
                          id: 'noresult.credentials.title'
                        })}
                        subTitle={intl.formatMessage({
                          id: 'noresult.credentials.subTitle'
                        })}
                        onClick={() =>
                          handleAddCredential(
                            queryParams.provider !== ALL_PROVIDERS
                              ? queryParams.provider
                              : ProviderValueMap.DigitalOcean
                          )
                        }
                        buttonText={intl.formatMessage({
                          id: 'noresult.button.add'
                        })}
                      />
                    ) : (
                      <div>
                        {dataSource.dataList.map((item) => (
                          <Flex
                            key={item.id}
                            align="center"
                            justify="space-between"
                            gap={16}
                            className={styles.row}
                          >
                            <Flex
                              align="center"
                              gap={12}
                              style={{ minWidth: 0, flex: 1 }}
                            >
                              <Flex
                                align="center"
                                justify="center"
                                className={styles.providerIcon}
                              >
                                {renderProviderIcon(item.provider)}
                              </Flex>
                              <Flex
                                vertical
                                gap={4}
                                style={{ minWidth: 0, flex: 1 }}
                              >
                                <AutoTooltip
                                  ghost
                                  minWidth={20}
                                  title={item.name}
                                >
                                  <span className={styles.rowTitle}>
                                    {item.name}
                                  </span>
                                </AutoTooltip>

                                {item.description && (
                                  <AutoTooltip
                                    ghost
                                    minWidth={20}
                                    title={item.description}
                                  >
                                    <span className={styles.description}>
                                      {item.description}
                                    </span>
                                  </AutoTooltip>
                                )}

                                <Flex
                                  align="center"
                                  gap={8}
                                  wrap
                                  className={styles.meta}
                                >
                                  <span className={styles.metaValue}>
                                    {ProviderLabelMap[
                                      item.provider as string
                                    ] || item.provider}
                                  </span>
                                  <span className={styles.metaDot}>·</span>
                                  {pluginCols.map((col) => (
                                    <React.Fragment key={col.key}>
                                      <Flex align="center" gap={4}>
                                        <span>
                                          {intl.formatMessage({
                                            id: col.titleId
                                          })}
                                          :
                                        </span>
                                        <span className={styles.metaValue}>
                                          {col.render(item)}
                                        </span>
                                      </Flex>
                                      <span className={styles.metaDot}>·</span>
                                    </React.Fragment>
                                  ))}
                                  <span>
                                    {intl.formatMessage({
                                      id: 'common.table.createTime'
                                    })}
                                    :{' '}
                                    {dayjs(item.created_at).format(
                                      'YYYY-MM-DD HH:mm:ss'
                                    )}
                                  </span>
                                </Flex>
                              </Flex>
                            </Flex>

                            <Space size={8} style={{ flexShrink: 0 }}>
                              <Tooltip
                                title={intl.formatMessage({
                                  id: 'common.button.edit'
                                })}
                              >
                                <Button
                                  size="small"
                                  icon={<EditOutlined />}
                                  onClick={() => handleEditCredential(item)}
                                  aria-label={intl.formatMessage({
                                    id: 'common.button.edit'
                                  })}
                                />
                              </Tooltip>
                              <Tooltip
                                title={intl.formatMessage({
                                  id: 'common.button.delete'
                                })}
                              >
                                <Button
                                  size="small"
                                  danger
                                  icon={<DeleteOutlined />}
                                  onClick={() => handleDeleteCredential(item)}
                                  aria-label={intl.formatMessage({
                                    id: 'common.button.delete'
                                  })}
                                />
                              </Tooltip>
                            </Space>
                          </Flex>
                        ))}
                      </div>
                    )}
                  </Spin>
                </OverlayScroller>
              </Flex>
            </Flex>
          </Flex>

          {showPagination && (
            <div className={styles.footer}>
              <div className="pagination-wrapper pagination-wrapper-sticky">
                <Pagination
                  size="middle"
                  showSizeChanger
                  showTotal={formatTotal}
                  current={queryParams.page}
                  pageSize={queryParams.perPage}
                  total={dataSource.total}
                  hideOnSinglePage={queryParams.perPage === DEFAULT_PAGE_SIZE}
                  onChange={handlePageChange}
                />
              </div>
            </div>
          )}
        </Flex>
      </GSDrawer>

      <AddCredential
        open={formState.open}
        action={formState.action}
        provider={formState.provider}
        title={formState.title}
        currentData={formState.currentData}
        onOk={handleFormOk}
        onCancel={handleFormCancel}
      />
      <DeleteModal ref={modalRef} />
    </>
  );
};

export default CredentialsDrawer;
