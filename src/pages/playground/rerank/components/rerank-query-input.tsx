import { SendOutlined } from '@ant-design/icons';
import {
  IconFont,
  ImageURLInput,
  SmallCloseButton,
  ThumbImage
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Input, Tooltip, Typography, message } from 'antd';
import classNames from 'classnames';
import React, { useRef, useState } from 'react';
import SingleImageUploadButton from '../../components/single-image-upload-button';
import {
  ACCEPTED_IMAGE_FORMATS_LABEL,
  MAX_IMAGE_FILE_SIZE_MB,
  MultimodalImageItem,
  extractClipboardImageFiles,
  isValidImageUrl,
  readImageFilesAsDataUrls,
  validateImageFile
} from '../../utils/multimodal-input';
import styles from './rerank-query-input.module.less';

const { Text } = Typography;

export interface RerankQueryInputProps {
  value: string;
  imgs: MultimodalImageItem[];
  loading?: boolean;
  isEmpty?: boolean;
  placeholder?: string;
  onChange: (value: string) => void;
  onUploadImages: (imgs: MultimodalImageItem[]) => void;
  onDeleteImage: (updatedImgs: MultimodalImageItem[]) => void;
  onClear: () => void;
  onSubmit: () => void;
  onStop?: () => void;
}

const RerankQueryInput: React.FC<RerankQueryInputProps> = ({
  value,
  imgs,
  loading = false,
  isEmpty = false,
  placeholder,
  onChange,
  onUploadImages,
  onDeleteImage,
  onClear,
  onSubmit,
  onStop
}) => {
  const intl = useIntl();
  const inputImgRef = useRef<any>(null);
  const uidCounterRef = useRef(0);
  const [isFromUrl, setIsFromUrl] = useState(false);
  const [openImgTips, setOpenImgTips] = useState(false);

  const nextImgUid = () => {
    uidCounterRef.current += 1;
    return `query-img-${Date.now()}-${uidCounterRef.current}`;
  };

  const handleAddImgFromUrl = () => {
    setIsFromUrl(true);
    setOpenImgTips(false);
    setTimeout(() => {
      inputImgRef.current?.focus?.();
    }, 50);
  };

  const handleCloseUrlInput = (e?: any) => {
    e?.stopPropagation?.();
    setIsFromUrl(false);
    setOpenImgTips(false);
  };

  const handleInputImageUrl = (e: any) => {
    const rawUrl = e?.target?.value?.trim() || '';
    if (!rawUrl) {
      handleCloseUrlInput();
      return;
    }
    if (!isValidImageUrl(rawUrl)) {
      setOpenImgTips(true);
      return;
    }
    onUploadImages([
      {
        uid: nextImgUid(),
        dataUrl: rawUrl
      }
    ]);
    handleCloseUrlInput();
  };

  const handleUrlEscape = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      handleCloseUrlInput();
    }
  };

  const handleDeleteImg = (uid: number | string) => {
    onDeleteImage(imgs.filter((item) => item.uid !== uid));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!loading) {
        onSubmit();
      }
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const imageFiles = extractClipboardImageFiles(e.clipboardData);
    if (imageFiles.length > 0) {
      e.preventDefault();
      const file = imageFiles[0];
      const errorType = validateImageFile(file);
      if (errorType === 'format') {
        message.error(
          intl.formatMessage(
            { id: 'common.file.format.limit' },
            { formats: ACCEPTED_IMAGE_FORMATS_LABEL }
          )
        );
        return;
      }
      if (errorType === 'size') {
        message.error(
          intl.formatMessage(
            { id: 'common.file.size.limit' },
            { size: `${MAX_IMAGE_FILE_SIZE_MB}MB` }
          )
        );
        return;
      }
      const pastedImgs = await readImageFilesAsDataUrls([file], () =>
        nextImgUid()
      );
      if (pastedImgs.length > 0) {
        onUploadImages(pastedImgs);
      }
    }
  };

  const hasAnyContent = Boolean(value || imgs.length > 0);

  return (
    <div className={styles.container}>
      <div
        className={classNames(styles.inputBox, {
          [styles.inputBoxError]: isEmpty
        })}
      >
        {imgs.length > 0 && (
          <div className={styles.thumbStrip}>
            <ThumbImage editable dataList={imgs} onDelete={handleDeleteImg} />
          </div>
        )}
        <Flex align="flex-end" gap={8}>
          <Input.TextArea
            variant="borderless"
            disabled={loading}
            className={styles.textarea}
            autoSize={{ minRows: 1, maxRows: 4 }}
            value={value}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
          />
          <Flex align="center" gap={4} className={styles.actions}>
            {hasAnyContent && !loading && (
              <SmallCloseButton onClick={onClear} />
            )}
            {!loading && (
              <SingleImageUploadButton
                size="small"
                onUpdateImgList={onUploadImages}
                onAddFromUrl={handleAddImgFromUrl}
              />
            )}
            {!loading ? (
              <Tooltip
                title={intl.formatMessage({ id: 'common.button.submit' })}
              >
                <Button
                  className={styles.submitBtn}
                  size="middle"
                  type="primary"
                  onClick={onSubmit}
                  icon={<SendOutlined rotate={0} className="font-size-14" />}
                  aria-label={intl.formatMessage({
                    id: 'common.button.submit'
                  })}
                />
              </Tooltip>
            ) : (
              <Tooltip title={intl.formatMessage({ id: 'common.button.stop' })}>
                <Button
                  className={styles.submitBtn}
                  size="middle"
                  type="primary"
                  onClick={onStop}
                  icon={<IconFont type="icon-stop1" className="font-size-12" />}
                  aria-label={intl.formatMessage({ id: 'common.button.stop' })}
                />
              </Tooltip>
            )}
          </Flex>
        </Flex>
        {isFromUrl && (
          <div className={styles.urlRow}>
            <ImageURLInput
              ref={inputImgRef}
              open={openImgTips}
              inputProps={{
                variant: 'filled',
                onChange: () => {
                  if (openImgTips) {
                    setOpenImgTips(false);
                  }
                }
              }}
              onSubmit={handleInputImageUrl}
              onClose={handleCloseUrlInput}
              onEscape={handleUrlEscape}
            />
          </div>
        )}
      </div>
      {isEmpty && (
        <Text type="danger" className={styles.errorText}>
          {intl.formatMessage({ id: 'playground.rerank.query.validate' })}
        </Text>
      )}
    </div>
  );
};

export default RerankQueryInput;
