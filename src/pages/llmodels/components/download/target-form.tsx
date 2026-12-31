import PluginExtraFields from '@/components/plugin-extra-fields';
import WorkerSelect from '@/pages/_components/worker-select';
import {
  ClusterStatusLabelMap,
  ClusterStatusValueMap
} from '@/pages/cluster-management/config';
import { queryModelFilesList, queryWorkersList } from '@/pages/resources/apis';
import { WorkerStatusMap } from '@/pages/resources/config';
import {
  ModelFileFormData as FormData,
  ModelFile
} from '@/pages/resources/config/types';
import {
  Input as CInput,
  Select as SealSelect,
  TooltipList,
  useAppUtils
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import _ from 'lodash';
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from 'react';
import { localPathTipsList, modelSourceMap, sourceOptions } from '../../config';
import { ClusterOption } from '../../config/types';
import { matchFilePath } from './match-file-path';

interface TargetFormProps {
  ref?: any;
  source: string;
  clusterList: ClusterOption[];
  clustersReady?: boolean;
  selectedModel?: Record<string, any>;
  fileName?: string;
  onOk: (values: any) => void;
}

export const hasMatchingModelFile = (
  items: ModelFile[],
  target: {
    repoId?: string;
    fileName?: string;
    localPath?: string;
  }
) => {
  const expectedRepo = target.repoId || '';
  const expectedFile = target.fileName || target.localPath || '';
  const pattern = target.fileName || '';

  return items.some((item) => {
    if (!item.resolved_paths?.length) {
      return false;
    }
    const itemRepo =
      item.huggingface_repo_id || item.model_scope_model_id || '';
    const itemFile =
      item.huggingface_filename ||
      item.model_scope_file_path ||
      item.local_path ||
      '';
    const isSameFile =
      itemFile === expectedFile || matchFilePath(itemFile, pattern);

    return itemRepo === expectedRepo && isSameFile;
  });
};

const pickDefaultClusterId = (clusters: ClusterOption[]) =>
  clusters.find((c) => c.is_default)?.value ??
  clusters.find((c) => c.state === ClusterStatusValueMap.Ready)?.value;

const TargetForm: React.FC<TargetFormProps> = forwardRef((props, ref) => {
  const {
    onOk,
    source,
    clusterList,
    clustersReady = true,
    selectedModel,
    fileName
  } = props;
  const { getRuleMessage } = useAppUtils();
  const intl = useIntl();
  const [form] = Form.useForm();
  const localPath = Form.useWatch('local_path', form);
  const selectedClusterId = Form.useWatch('cluster_id', form);
  const selectedWorkerId = Form.useWatch('worker_id', form);
  // Owned by the create-scope picker slot (admin "All" view). When set, scope
  // the cluster picker to clusters owned by that org — a model file's owner is
  // derived from the target worker's cluster, so this keeps them aligned.
  const scopeOrgId = Form.useWatch('organization_id', form);

  const [selectedWorkerOption, setSelectedWorkerOption] =
    useState<Global.BaseOption<number> | null>(null);
  const [isExistingFile, setIsExistingFile] = useState(false);

  const workerSeedSessionRef = useRef(0);
  const workerSeedAbortRef = useRef<AbortController>();
  const fileCheckAbortRef = useRef<AbortController>();
  const fileCheckTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const prevScopeOrgIdRef = useRef<number | null | undefined>(undefined);
  const hasSeededInitialClusterRef = useRef(false);

  const cancelWorkerSeed = () => {
    workerSeedSessionRef.current += 1;
    workerSeedAbortRef.current?.abort();
  };

  const cancelFileCheck = () => {
    clearTimeout(fileCheckTimerRef.current);
    fileCheckAbortRef.current?.abort();
  };

  useEffect(() => {
    return () => {
      cancelWorkerSeed();
      cancelFileCheck();
    };
  }, []);

  const clusterOptions = useMemo(() => {
    return (clusterList || [])
      .filter((item) =>
        scopeOrgId === undefined || scopeOrgId === null
          ? true
          : item.owner_principal_id === scopeOrgId
      )
      .map((item) => ({
        label:
          item.state === ClusterStatusValueMap.Ready
            ? item.label
            : `${item.label} [${ClusterStatusLabelMap[item.state as string]}]`,
        value: item.value,
        state: item.state,
        is_default: item.is_default
      }));
  }, [clusterList, scopeOrgId]);

  const seedFirstReadyWorker = async (clusterId: number) => {
    cancelWorkerSeed();
    const session = workerSeedSessionRef.current;
    const controller = new AbortController();
    workerSeedAbortRef.current = controller;
    try {
      const res = await queryWorkersList(
        {
          page: 1,
          perPage: 1,
          sort_by: 'name',
          cluster_id: clusterId,
          state: WorkerStatusMap.ready
        },
        { signal: controller.signal, skipErrorHandler: true }
      );
      if (
        controller.signal.aborted ||
        session !== workerSeedSessionRef.current
      ) {
        return;
      }
      const firstWorker = res?.items?.[0];
      if (
        firstWorker &&
        (form.getFieldValue('worker_id') === undefined ||
          form.getFieldValue('worker_id') === null)
      ) {
        setSelectedWorkerOption({
          label: firstWorker.name,
          value: firstWorker.id
        });
        form.setFieldValue('worker_id', firstWorker.id);
      }
    } catch {
      // Ignore seed failures; the user can open the WorkerSelect and retry.
    }
  };

  // Auto-seed default cluster + first Ready worker on initial mount/scope
  // settlement only. On a genuine user organization switch, clear both
  // cluster_id and worker_id without issuing a worker fetch so the user
  // explicitly picks the target cluster and worker in the new org.
  useEffect(() => {
    const liveScopeOrgId: number | null =
      form.getFieldValue('organization_id') ?? null;
    const prevScopeOrgId = prevScopeOrgIdRef.current;
    const isGenuineOrgSwitch =
      prevScopeOrgId !== undefined &&
      prevScopeOrgId !== null &&
      prevScopeOrgId !== liveScopeOrgId;
    prevScopeOrgIdRef.current = liveScopeOrgId;

    if (isGenuineOrgSwitch) {
      hasSeededInitialClusterRef.current = true;
      cancelWorkerSeed();
      cancelFileCheck();
      form.setFieldsValue({ cluster_id: undefined, worker_id: undefined });
      setSelectedWorkerOption(null);
      setIsExistingFile(false);
      return;
    }

    if (!clustersReady || !clusterList?.length) {
      return;
    }

    const scoped = clusterList.filter(
      (item) =>
        liveScopeOrgId === null || item.owner_principal_id === liveScopeOrgId
    );
    const current = form.getFieldValue('cluster_id');
    if (!scoped.length) {
      cancelWorkerSeed();
      cancelFileCheck();
      if (current !== undefined && current !== null) {
        form.setFieldsValue({ cluster_id: undefined, worker_id: undefined });
      }
      setSelectedWorkerOption(null);
      setIsExistingFile(false);
      return;
    }

    const stillValid = scoped.some((cluster) => cluster.value === current);
    if (current !== undefined && current !== null && stillValid) {
      hasSeededInitialClusterRef.current = true;
      return;
    }

    // Only auto-seed on initial mount or when an async org scope settles from null.
    const isAsyncInitialOrgSettle =
      prevScopeOrgId === null && liveScopeOrgId !== null;
    if (hasSeededInitialClusterRef.current && !isAsyncInitialOrgSettle) {
      if (current !== undefined && current !== null) {
        cancelWorkerSeed();
        cancelFileCheck();
        form.setFieldsValue({ cluster_id: undefined, worker_id: undefined });
        setSelectedWorkerOption(null);
        setIsExistingFile(false);
      }
      return;
    }

    const nextClusterId = pickDefaultClusterId(scoped);
    if (nextClusterId === undefined || nextClusterId === current) {
      return;
    }
    hasSeededInitialClusterRef.current = true;
    cancelFileCheck();
    setSelectedWorkerOption(null);
    setIsExistingFile(false);
    form.setFieldsValue({ cluster_id: nextClusterId, worker_id: undefined });
    void seedFirstReadyWorker(nextClusterId);
  }, [clusterOptions, clusterList, clustersReady, scopeOrgId, form]);

  // Targeted duplicate-file check for the selected worker only (replaces
  // fleet-wide GET /model-files?page=-1).
  useEffect(() => {
    cancelFileCheck();
    setIsExistingFile(false);
    const repoId = selectedModel?.name || '';
    const trimmedLocalPath = (localPath || '').trim();
    const searchTerm = repoId || trimmedLocalPath;

    if (
      selectedWorkerId === undefined ||
      selectedWorkerId === null ||
      !searchTerm
    ) {
      return;
    }

    const runCheck = async () => {
      const controller = new AbortController();
      fileCheckAbortRef.current = controller;
      try {
        let page = 1;
        let totalPage = 1;
        let matched = false;
        while (page <= totalPage) {
          const res = await queryModelFilesList(
            {
              worker_id: selectedWorkerId,
              search: searchTerm,
              page,
              perPage: 100
            },
            { signal: controller.signal, skipErrorHandler: true }
          );
          if (controller.signal.aborted) {
            return;
          }
          if (
            hasMatchingModelFile(res?.items || [], {
              repoId,
              fileName,
              localPath: trimmedLocalPath
            })
          ) {
            matched = true;
            break;
          }
          totalPage = res?.pagination?.totalPage ?? 1;
          page += 1;
        }
        if (!controller.signal.aborted) {
          setIsExistingFile(matched);
        }
      } catch {
        if (!controller.signal.aborted) {
          setIsExistingFile(false);
        }
      }
    };

    if (source === modelSourceMap.local_path_value) {
      fileCheckTimerRef.current = setTimeout(() => void runCheck(), 300);
    } else {
      void runCheck();
    }

    return cancelFileCheck;
  }, [selectedWorkerId, selectedModel?.name, fileName, localPath, source]);

  useImperativeHandle(ref, () => ({
    form
  }));

  const handleClusterChange = () => {
    cancelWorkerSeed();
    cancelFileCheck();
    setSelectedWorkerOption(null);
    setIsExistingFile(false);
    form.setFieldValue('worker_id', undefined);
  };

  const handleWorkerSelectOption = (option?: Global.BaseOption<number>) => {
    cancelWorkerSeed();
    setSelectedWorkerOption(option ?? null);
  };

  const handleOk = (values: any) => {
    const data = _.pickBy(
      _.omit(values, ['cluster_id']),
      (val: unknown) => val !== undefined && val !== null && val !== ''
    );
    onOk(data);
  };

  const handleOnLocalPathBlur = (e: any) => {
    let { value } = e.target;

    // remove all the backslashes and slashes at the end of the string
    value = value.replace(/(\\|\/)+$/, '');
    form.setFieldsValue({
      local_path: value
    });
  };

  const renderWorkerLabel = (props: {
    label?: React.ReactNode;
    value?: string | number;
  }) => {
    const fallbackLabel =
      selectedWorkerOption && selectedWorkerOption.value === props.value
        ? selectedWorkerOption.label
        : props.value;
    const displayLabel =
      props.label !== undefined && props.label !== null
        ? props.label
        : fallbackLabel;

    const localeId = localPath
      ? 'resources.modelfiles.form.added'
      : 'resources.modelfiles.form.exsting';

    return (
      <span>
        {displayLabel}
        {isExistingFile && (
          <span className="text-tertiary m-l-4">
            [{intl.formatMessage({ id: localeId })}]
          </span>
        )}
      </span>
    );
  };

  const renderLocalPathFields = () => {
    return (
      <>
        <Form.Item<FormData>
          name="local_path"
          key="local_path"
          rules={[
            {
              required: true,
              message: getRuleMessage('input', 'models.form.filePath')
            }
          ]}
        >
          <CInput.Input
            required
            label={intl.formatMessage({ id: 'models.form.filePath' })}
            onBlur={handleOnLocalPathBlur}
            description={<TooltipList list={localPathTipsList}></TooltipList>}
          ></CInput.Input>
        </Form.Item>
      </>
    );
  };

  const renderFieldsBySource = useMemo(() => {
    if (props.source === modelSourceMap.local_path_value) {
      return renderLocalPathFields();
    }

    return null;
  }, [props.source, intl]);

  return (
    <div>
      <Form
        form={form}
        onFinish={handleOk}
        preserve={false}
        clearOnDestroy={true}
        initialValues={{
          source: source
        }}
      >
        <Form.Item<FormData>
          name="source"
          rules={[
            {
              required: true,
              message: getRuleMessage('select', 'models.form.source')
            }
          ]}
        >
          {
            <SealSelect
              disabled
              label={intl.formatMessage({
                id: 'models.form.source'
              })}
              options={sourceOptions}
              required
            ></SealSelect>
          }
        </Form.Item>
        <PluginExtraFields
          name="CreateOrgScopeField"
          context={{ action: 'create' }}
        />
        {renderFieldsBySource}
        <Form.Item<FormData>
          name="cluster_id"
          rules={[
            {
              required: true,
              message: getRuleMessage('select', 'clusters.title')
            }
          ]}
        >
          <SealSelect
            required
            label={intl.formatMessage({ id: 'clusters.title' })}
            options={clusterOptions}
            onChange={handleClusterChange}
          ></SealSelect>
        </Form.Item>
        <Form.Item<FormData>
          name="worker_id"
          rules={[
            {
              required: true,
              message: getRuleMessage('select', 'resources.worker')
            }
          ]}
        >
          <WorkerSelect
            control="form"
            required
            clusterId={selectedClusterId}
            state={WorkerStatusMap.ready}
            disabled={
              selectedClusterId === undefined || selectedClusterId === null
            }
            pinnedOption={selectedWorkerOption}
            labelRender={renderWorkerLabel}
            onSelectOption={handleWorkerSelectOption}
            getPopupContainer={(triggerNode) => triggerNode.parentNode}
          />
        </Form.Item>
        {source !== modelSourceMap.local_path_value && (
          <Form.Item<FormData>
            name="local_dir"
            rules={[
              {
                required: false,
                message: getRuleMessage(
                  'input',
                  'resources.modelfiles.form.localdir'
                )
              }
            ]}
          >
            <CInput.Input
              description={
                <span
                  dangerouslySetInnerHTML={{
                    __html: intl.formatMessage({
                      id: 'resources.modelfiles.form.localdir.tips'
                    })
                  }}
                ></span>
              }
              label={intl.formatMessage({
                id: 'resources.modelfiles.form.localdir'
              })}
            ></CInput.Input>
          </Form.Item>
        )}
      </Form>
    </div>
  );
});

export default TargetForm;
