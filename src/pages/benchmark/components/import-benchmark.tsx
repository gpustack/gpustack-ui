import { PageAction } from '@/config';
import useUserSettings from '@/hooks/use-user-settings';
import { UploadOutlined } from '@ant-design/icons';
import {
  FormDrawer,
  HighlightCode,
  Select,
  useSubmitLock
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Alert, App, Button, Flex, Form, Upload } from 'antd';
import { useState } from 'react';
import { importBenchmark } from '../apis';
import { genBenchmarkName } from '../config';
import FormContext from '../config/form-context';
import {
  parseBenchmarkConfigs,
  prepareBenchmarkImport
} from '../config/transfer';
import type { BenchmarkConfig, FormData } from '../config/types';
import BasicForm from '../forms/basic';

const MAX_CONFIG_FILE_SIZE = 1024 * 1024;

interface ImportProps {
  clusterList: Global.BaseOption<number>[];
  onImported: () => void;
}

function ImportForm({
  config,
  clusterList,
  onCancel,
  onImported,
  children
}: ImportProps & {
  config: BenchmarkConfig;
  onCancel: () => void;
  children: React.ReactNode;
}) {
  const intl = useIntl();
  const { isDarkTheme } = useUserSettings();
  const { message } = App.useApp();
  const [form] = Form.useForm<FormData>();
  const { loading, guard, run, release } = useSubmitLock();
  const [name] = useState(() => genBenchmarkName(config.name, config.profile));
  const submit = (values: FormData) =>
    run(async () => {
      const data = prepareBenchmarkImport(config, values);
      try {
        await importBenchmark(data);
      } catch {
        // The global request handler reports the error. Keep the form open for retry.
        return;
      }
      message.success(intl.formatMessage({ id: 'common.message.success' }));
      onImported();
    });

  return (
    <FormDrawer
      open
      width="min(600px, 100vw)"
      title={intl.formatMessage({ id: 'benchmark.button.import' })}
      onCancel={onCancel}
      onSubmit={() => guard(() => form.submit())}
      loading={loading}
    >
      <Flex vertical gap="middle">
        {children}
        <Alert
          type="info"
          showIcon
          title={intl.formatMessage({ id: 'benchmark.import.review' })}
        />
        <FormContext.Provider
          value={{
            action: PageAction.CREATE,
            open: true,
            requireExplicitTarget: true,
            clusterList,
            profilesOptions: [],
            datasetList: [],
            groupKeys: [],
            onGroupChange: () => {}
          }}
        >
          <Form
            form={form}
            name="benchmark_import"
            initialValues={{
              name,
              description: config.description,
              target_mode: config.target_mode,
              dataset_name: config.dataset_name
            }}
            onFinish={submit}
            onFinishFailed={release}
          >
            <BasicForm />
          </Form>
        </FormContext.Provider>
        <HighlightCode
          code={JSON.stringify(config, null, 2)}
          lang="json"
          copyable
          theme={isDarkTheme ? 'dark' : 'light'}
          height="40vh"
          xScrollable
        />
      </Flex>
    </FormDrawer>
  );
}

export default function ImportBenchmark({
  clusterList,
  onImported
}: ImportProps) {
  const intl = useIntl();
  const { message } = App.useApp();
  const [configs, setConfigs] = useState<BenchmarkConfig[]>([]);
  const [index, setIndex] = useState(0);
  const readFile = async (file: File) => {
    if (file.size > MAX_CONFIG_FILE_SIZE) {
      message.error(
        intl.formatMessage({ id: 'common.file.size.limit' }, { size: '1MB' })
      );
      return Upload.LIST_IGNORE;
    }
    try {
      const items = parseBenchmarkConfigs(await file.text());
      setIndex(0);
      setConfigs(items);
    } catch {
      message.error(intl.formatMessage({ id: 'benchmark.import.invalid' }));
    }
    return Upload.LIST_IGNORE;
  };

  return (
    <>
      <Upload accept=".json" showUploadList={false} beforeUpload={readFile}>
        <Button icon={<UploadOutlined />}>
          {intl.formatMessage({ id: 'benchmark.button.import' })}
        </Button>
      </Upload>
      {configs.length > 0 && (
        <ImportForm
          key={index}
          config={configs[index]}
          clusterList={clusterList}
          onCancel={() => setConfigs([])}
          onImported={() => {
            setConfigs([]);
            onImported();
          }}
        >
          {configs.length > 1 && (
            <Select
              label={intl.formatMessage({ id: 'benchmark.import.select' })}
              options={configs.map((config, configIndex) => ({
                label: config.name,
                value: configIndex
              }))}
              value={index}
              onChange={setIndex}
            />
          )}
        </ImportForm>
      )}
    </>
  );
}
