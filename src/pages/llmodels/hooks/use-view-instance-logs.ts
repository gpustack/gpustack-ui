import { PageSize, useBodyScroll } from '@gpustack/core-ui';
import { useState } from 'react';
import { MODEL_INSTANCE_API } from '../apis';
import { InstanceRealtimeLogStatus } from '../config';
import { ModelInstanceListItem as ListItem } from '../config/types';

const useViewInstanceLogs = () => {
  const { saveScrollHeight, restoreScrollHeight } = useBodyScroll();
  const [openModalStatus, setOpenModalStatus] = useState<{
    open: boolean;
    currentData: {
      url: string;
      status: string;
      restartCount?: number | null;
      workerId?: number | null;
      name?: string;
      id?: number;
      modelId?: number;
      tail?: number;
    };
  }>({
    open: false,
    currentData: {
      url: '',
      status: ''
    }
  });

  const openModal = (row: ListItem) => {
    setOpenModalStatus({
      open: true,
      currentData: {
        url: `${MODEL_INSTANCE_API}/${row.id}/logs`,
        status: row.state,
        restartCount: row.restart_count,
        workerId: row.worker_id,
        id: row.id,
        name: row.name,
        modelId: row.model_id,
        tail: InstanceRealtimeLogStatus.includes(row.state)
          ? undefined
          : PageSize - 1
      }
    });
    saveScrollHeight();
  };

  const closeModal = () => {
    setOpenModalStatus({
      open: false,
      currentData: {
        url: '',
        status: ''
      }
    });
    restoreScrollHeight();
  };

  return {
    openViewLogsModalStatus: openModalStatus,
    setOpenViewLogsModalStatus: setOpenModalStatus,
    openViewLogsModal: openModal,
    closeViewLogsModal: closeModal
  };
};

export default useViewInstanceLogs;
