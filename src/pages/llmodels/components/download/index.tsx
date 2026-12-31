import { ColumnWrapper, GSDrawer, ModalFooter } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { debounce } from 'lodash';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { modelSourceMap } from '../../config';
import { ClusterOption, FormData } from '../../config/types';
import HFModelFile from '../model-source/hf-model-file';
import ModelCard from '../model-source/model-card';
import SearchModel from '../model-source/search-model';
import Separator from '../separator';
import TitleWrapper from '../title-wrapper';
import TargetForm from './target-form';

type AddModalProps = {
  title: string;
  open: boolean;
  source: string;
  width?: string | number;
  clusterList: ClusterOption[];
  onRefreshClusters?: () => Promise<any>;
  onOk: (values: FormData) => void;
  onCancel: () => void;
};

const ColWrapper = styled.div`
  display: flex;
  flex: 1;
  max-width: 33.33%;
`;

const FormWrapper = styled.div`
  display: flex;
  flex: 1;
  maxwidth: 100%;
`;

const DownloadModel: React.FC<AddModalProps> = (props) => {
  const {
    title,
    open,
    onOk,
    onCancel,
    source,
    width = 600,
    clusterList,
    onRefreshClusters
  } = props || {};
  const SEARCH_SOURCE = [
    modelSourceMap.huggingface_value,
    modelSourceMap.modelscope_value
  ];

  const form = useRef<any>({});
  const intl = useIntl();
  const [selectedModel, setSelectedModel] = useState<any>({});
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [isGGUF, setIsGGUF] = useState<boolean>(false);
  const [fileName, setFileName] = useState<string>('');
  const modelFileRef = useRef<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [clustersReady, setClustersReady] =
    useState<boolean>(!onRefreshClusters);
  const onRefreshClustersRef = useRef(onRefreshClusters);
  onRefreshClustersRef.current = onRefreshClusters;

  const generateModelInfo = () => {
    if (source === modelSourceMap.huggingface_value) {
      const huggingFaceModel = {
        huggingface_repo_id: selectedModel.name,
        huggingface_filename: fileName || null
      };
      return huggingFaceModel;
    }

    if (source === modelSourceMap.modelscope_value) {
      const modelScopeModel = {
        model_scope_model_id: selectedModel.name,
        model_scope_file_path: fileName || null
      };
      return modelScopeModel;
    }
    return {};
  };

  const handleOnSelectModel = (item: any) => {
    setSelectedModel(item);
    setFileName('');
  };

  const handleOk = async (values: any) => {
    setLoading(true);
    await onOk({
      ...values,
      source: source,
      ...generateModelInfo()
    });
    setLoading(false);
  };

  const handleSumit = () => {
    if (loading) {
      return;
    }
    form.current?.form?.submit?.();
  };

  const debounceFetchModelFiles = debounce(() => {
    modelFileRef.current?.fetchModelFiles?.();
  }, 300);

  const handleSetIsGGUF = (flag: boolean) => {
    setIsGGUF(flag);
    if (flag) {
      debounceFetchModelFiles();
    }
  };
  const handleSelectModelFile = useCallback((item: any) => {
    setFileName(item.fakeName);
  }, []);

  const handleCancel = useCallback(() => {
    onCancel?.();
  }, [onCancel]);

  useEffect(() => {
    let active = true;
    if (!open) {
      setIsGGUF(false);
      setClustersReady(!onRefreshClustersRef.current);
    } else if (onRefreshClustersRef.current) {
      setClustersReady(false);
      Promise.resolve(onRefreshClustersRef.current())
        .catch(() => {})
        .finally(() => {
          if (active) {
            setClustersReady(true);
          }
        });
    } else {
      setClustersReady(true);
    }

    return () => {
      active = false;
      setSelectedModel({});
    };
  }, [open, source]);

  return (
    <GSDrawer
      title={title}
      open={open}
      onClose={handleCancel}
      destroyOnHidden={true}
      closeIcon={false}
      mask={{
        closable: false
      }}
      keyboard={false}
      zIndex={2000}
      styles={{
        wrapper: { width: width }
      }}
      footer={false}
    >
      <div style={{ display: 'flex', height: '100%' }}>
        {SEARCH_SOURCE.includes(props.source) && (
          <>
            <ColWrapper>
              <SearchModel
                modelSource={props.source}
                onSelectModel={handleOnSelectModel}
                isDownload={true}
              ></SearchModel>
              <Separator></Separator>
            </ColWrapper>
            <ColWrapper>
              <ColumnWrapper styles={{ container: { padding: 0 } }}>
                <ModelCard
                  selectedModel={selectedModel}
                  onCollapse={setCollapsed}
                  collapsed={collapsed}
                  modelSource={props.source}
                  isGGUF={isGGUF}
                  setIsGGUF={handleSetIsGGUF}
                ></ModelCard>
                {isGGUF && (
                  <HFModelFile
                    ref={modelFileRef}
                    selectedModel={selectedModel}
                    modelSource={props.source}
                    onSelectFile={handleSelectModelFile}
                    collapsed={collapsed}
                    isDownload={true}
                  ></HFModelFile>
                )}
              </ColumnWrapper>
              <Separator></Separator>
            </ColWrapper>
          </>
        )}
        <FormWrapper>
          <ColumnWrapper
            styles={{
              container: { paddingBlock: 0 }
            }}
            footer={
              <>
                <ModalFooter
                  onCancel={handleCancel}
                  onOk={handleSumit}
                  okBtnProps={{
                    loading: loading
                  }}
                  style={{
                    padding: '16px 24px 8px',
                    display: 'flex',
                    justifyContent: 'flex-end'
                  }}
                ></ModalFooter>
              </>
            }
          >
            <>
              {SEARCH_SOURCE.includes(source) && (
                <TitleWrapper>
                  {intl.formatMessage({
                    id: 'resources.modelfiles.selecttarget'
                  })}
                  <span style={{ display: 'flex', height: 24 }}></span>
                </TitleWrapper>
              )}
              <TargetForm
                ref={form}
                onOk={handleOk}
                source={source}
                selectedModel={selectedModel}
                fileName={fileName}
                clusterList={clusterList}
                clustersReady={clustersReady}
              ></TargetForm>
            </>
          </ColumnWrapper>
        </FormWrapper>
      </div>
    </GSDrawer>
  );
};

export default DownloadModel;
