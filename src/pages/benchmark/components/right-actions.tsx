import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { DropdownButtons, IconFont } from '@gpustack/core-ui';
import { Button, Space } from 'antd';
import React from 'react';
import ArchiveStorageSettings from './archive-storage-settings';
import ImportBenchmark from './import-benchmark';

export interface RightActionsProps {
  handleDeleteByBatch: () => void;
  handleClickPrimary?: () => void;
  handleExport?: () => void;
  handleExportConfig: () => void;
  clusterList: Global.BaseOption<number>[];
  onImported: () => void;
  settingButton?: React.ReactNode;
  buttonText?: string;
  rowSelection: {
    selectedRowKeys: React.Key[];
  };
}

const RightActions: React.FC<RightActionsProps> = ({
  handleDeleteByBatch,
  handleClickPrimary,
  handleExport,
  handleExportConfig,
  clusterList,
  onImported,
  settingButton,
  buttonText,
  rowSelection
}) => {
  const ButtonList = [
    {
      label: 'benchmark.table.export.config',
      key: 'export-config',
      icon: <IconFont type="icon-export" />
    },
    {
      label: 'benchmark.table.export.results',
      key: 'export',
      icon: (
        <IconFont type="icon-export" style={{ lineHeight: 1, fontSize: 16 }} />
      )
    },
    {
      label: 'common.button.delete',
      key: 'delete',
      props: {
        danger: true
      },
      icon: <DeleteOutlined />
    }
  ];

  const handleActionSelect = (val: string) => {
    if (val === 'delete') {
      handleDeleteByBatch();
    } else if (val === 'export-config') {
      handleExportConfig();
    } else if (val === 'export') {
      handleExport?.();
    }
  };

  return (
    <Space size={16}>
      <ArchiveStorageSettings />
      {settingButton}
      <ImportBenchmark clusterList={clusterList} onImported={onImported} />
      <Button
        icon={<PlusOutlined></PlusOutlined>}
        type="primary"
        onClick={handleClickPrimary}
      >
        {buttonText}
      </Button>
      <DropdownButtons
        items={ButtonList}
        extra={
          rowSelection.selectedRowKeys.length > 0 && (
            <span>({rowSelection.selectedRowKeys.length})</span>
          )
        }
        size="large"
        showText={true}
        disabled={!rowSelection.selectedRowKeys.length}
        onSelect={handleActionSelect}
      />
    </Space>
  );
};

export default RightActions;
