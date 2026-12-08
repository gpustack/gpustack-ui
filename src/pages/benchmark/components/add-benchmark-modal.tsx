import { PageActionType } from '@/config/types';
import { FormDrawer, useSubmitLock } from '@gpustack/core-ui';
import { createStyles } from 'antd-style';
import React, { useRef } from 'react';
import { FormData, BenchmarkListItem as ListItem } from '../config/types';

import BenchmarkForm from '../forms';

const useStyles = createStyles(({ css }) => ({
  content: css`
    .ant-segmented.segment-line {
      overflow-x: auto;
    }
  `
}));

type AddModalProps = {
  title: string;
  action: PageActionType;
  open: boolean;
  currentData?: ListItem; // Used when action is EDIT
  clusterList?: Global.BaseOption<number>[];
  profilesOptions?: Global.BaseOption<string>[];
  datasetList?: Global.BaseOption<number | string>[];
  onOk: (values: FormData) => void;
  onCancel: () => void;
};
const AddBenchmark: React.FC<AddModalProps> = ({
  title,
  action,
  open,
  currentData,
  clusterList,
  profilesOptions = [],
  datasetList = [],
  onOk,
  onCancel
}) => {
  const { styles } = useStyles();
  const form = useRef<any>(null);
  const { loading, guard, run, release } = useSubmitLock();

  const handleSubmit = () => {
    guard(() => form.current?.submit());
  };

  const handleOk = async (data: FormData) => {
    await run(async () => {
      await onOk(data);
      form.current?.resetFields();
    });
  };

  const handleCancel = () => {
    form.current?.resetFields();
    onCancel();
  };

  return (
    <FormDrawer
      title={title}
      open={open}
      onCancel={handleCancel}
      onSubmit={handleSubmit}
      width="min(600px, 100vw)"
      loading={loading}
    >
      <div className={styles.content}>
        <BenchmarkForm
          ref={form}
          action={action}
          open={open}
          currentData={currentData}
          clusterList={clusterList}
          profilesOptions={profilesOptions}
          datasetList={datasetList}
          onFinish={handleOk}
          onFinishFailed={release}
        />
      </div>
    </FormDrawer>
  );
};

export default AddBenchmark;
