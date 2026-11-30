import { PageActionType } from '@/config/types';
import {
  AlertBlockInfo,
  FormDrawer,
  ModalFooter,
  useSubmitLock
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import React, { useRef } from 'react';
import { FormData, RouteItem as ListItem } from '../config/types';
import ModelRouteForm from '../forms';

// Wide enough for the policy section's two columns (scoring plugins beside
// target groups) and the targets list's tooltips; 220px is the side nav, so
// the drawer never covers it on a narrow screen.
const ROUTE_DRAWER_WIDTH = 'min(1080px, calc(100vw - 220px))';

type AddModalProps = {
  title: string;
  action: PageActionType;
  realAction?: string;
  open: boolean;
  currentData?: ListItem; // Used when action is EDIT
  onOk: (values: FormData) => void;
  onCancel: () => void;
};
const AddProvider: React.FC<AddModalProps> = ({
  title,
  action,
  realAction,
  open,
  currentData,
  onOk,
  onCancel
}) => {
  const intl = useIntl();
  const [isChanged, setIsChanged] = React.useState(false);
  const form = useRef<any>(null);
  const { loading, guard, run, release } = useSubmitLock();

  const handleSubmit = () => {
    guard(() => form.current?.submit());
  };

  const onFinish = async (data: FormData) => {
    await run(() =>
      onOk({
        ...data
      })
    );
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
      width={ROUTE_DRAWER_WIDTH}
      footer={
        <div style={{ paddingInline: 24, paddingBottom: 8 }}>
          {isChanged && (
            <AlertBlockInfo
              type="warning"
              contentStyle={{ paddingInline: 0 }}
              message={intl.formatMessage({
                id: 'routes.form.fallback.warning'
              })}
            ></AlertBlockInfo>
          )}
          <ModalFooter
            onOk={handleSubmit}
            onCancel={onCancel}
            loading={loading}
            styles={{
              wrapper: {
                paddingTop: 16
              }
            }}
          ></ModalFooter>
        </div>
      }
    >
      <ModelRouteForm
        ref={form}
        action={action}
        realAction={realAction}
        currentData={currentData}
        onFinish={onFinish}
        onFinishFailed={release}
        open={open}
        onFallbackChange={(changed: boolean) => {
          setIsChanged(changed);
        }}
      />
    </FormDrawer>
  );
};

export default AddProvider;
