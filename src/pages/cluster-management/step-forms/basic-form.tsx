import { PageActionType } from '@/config/types';
import { forwardRef, useImperativeHandle, useRef } from 'react';
import ClusterForm from '../components/cluster-form';
import { ProviderType } from '../config';
import { CredentialListItem, CredentialOption } from '../config/types';

interface BasicFormProps {
  provider: ProviderType;
  action: PageActionType;
  credentialList: CredentialOption[];
  credentialsLoaded?: boolean;
  onCredentialCreated?: (credential: CredentialListItem) => void;
  currentData?: any;
}

const BasicForm = forwardRef((props: BasicFormProps, ref) => {
  const {
    provider,
    credentialList,
    credentialsLoaded,
    onCredentialCreated,
    action,
    currentData
  } = props;
  const formRef = useRef<any>(null);

  const handleOnFinish = (values: any) => {
    console.log(values);
  };

  // Forward through to the live ClusterForm ref on each call instead of
  // snapshotting its methods. ClusterForm rebuilds these closures whenever its
  // internal state (e.g. clusterType) changes, but BasicForm does not re-render
  // with it — a frozen snapshot would keep calling stale closures (reading the
  // initial clusterType) and be null on the first render before the ref attaches.
  useImperativeHandle(ref, () => ({
    validateFields: (...args: any[]) =>
      formRef.current?.validateFields(...args),
    getFieldsValue: (...args: any[]) =>
      formRef.current?.getFieldsValue(...args),
    submit: (...args: any[]) => formRef.current?.submit(...args),
    // The wizard calls this after a 422 to put the server's message under the
    // Chart Values editor. Missing here, `?.` would only have guarded `current`
    // — the call itself would throw a TypeError and swallow the original error.
    setChartValuesError: (...args: any[]) =>
      formRef.current?.setChartValuesError(...args)
  }));

  return (
    <ClusterForm
      provider={provider}
      action={action}
      ref={formRef}
      credentialList={credentialList}
      credentialsLoaded={credentialsLoaded}
      onCredentialCreated={onCredentialCreated}
      onFinish={handleOnFinish}
      currentData={currentData}
    ></ClusterForm>
  );
});

export default BasicForm;
