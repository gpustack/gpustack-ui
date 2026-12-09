import { DeleteOutlined } from '@ant-design/icons';
import { ImageURLInput, SmallCloseButton, ThumbImage } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Input, Tooltip, message } from 'antd';
import classNames from 'classnames';
import React, { useRef, useState } from 'react';
import {
  ACCEPTED_IMAGE_FORMATS_LABEL,
  MAX_IMAGE_FILE_SIZE_MB,
  MultimodalImageItem,
  extractClipboardImageFiles,
  isValidImageUrl,
  readImageFilesAsDataUrls,
  validateImageFile
} from '../utils/multimodal-input';
import styles from './multimodal-row-input.module.less';
import SingleImageUploadButton from './single-image-upload-button';

export interface MultimodalRowInputProps {
  data: {
    content: string;
    imgs?: MultimodalImageItem[];
    uid: number | string;
    name: string;
    role?: string;
  };
  label?: React.ReactNode;
  placeholder?: string;
  showUpload?: boolean;
  hasExtra?: boolean;
  disabled?: boolean;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onPaste?: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  onSelect?: (data: {
    start: number;
    end: number;
    beforeText: string;
    afterText: string;
  }) => void;
  onUploadImage?: (list: MultimodalImageItem[]) => void;
  onDeleteImage?: (updatedImgs: MultimodalImageItem[]) => void;
  onDelete?: () => void;
}

const MultimodalRowInput: React.FC<MultimodalRowInputProps> = ({
  data,
  label,
  placeholder,
  showUpload = true,
  hasExtra = false,
  disabled = false,
  onChange,
  onPaste,
  onSelect,
  onUploadImage,
  onDeleteImage,
  onDelete
}) => {
  const intl = useIntl();
  const inputImgRef = useRef<any>(null);
  const uidCounterRef = useRef(0);
  const [focused, setFocused] = useState(false);
  const [isFromUrl, setIsFromUrl] = useState(false);
  const [openImgTips, setOpenImgTips] = useState(false);
  const [dropDownOpen, setDropDownOpen] = useState(false);

  const nextImgUid = () => {
    uidCounterRef.current += 1;
    return `img-${Date.now()}-${uidCounterRef.current}`;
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
    onUploadImage?.([
      {
        uid: nextImgUid(),
        dataUrl: rawUrl
      }
    ]);
    handleCloseUrlInput();
  };

  const handleUrlEscape = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      handleCloseUrlInput();
    }
  };

  const handleClear = (e?: any) => {
    e?.stopPropagation?.();
    onChange({
      target: { value: '' }
    } as React.ChangeEvent<HTMLTextAreaElement>);
    onDeleteImage?.([]);
  };

  const handleDeleteImage = (uid: number | string) => {
    const updatedImgs = (data.imgs || []).filter((img) => img.uid !== uid);
    onDeleteImage?.(updatedImgs);
  };

  const handleSelect = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const target = e.currentTarget;
    const start = target.selectionStart ?? 0;
    const end = target.selectionEnd ?? 0;
    onSelect?.({
      start,
      end,
      beforeText: data.content.substring(0, start),
      afterText: data.content.substring(end, data.content.length)
    });
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (showUpload) {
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
        const imgs = await readImageFilesAsDataUrls([file], () => nextImgUid());
        if (imgs.length > 0) {
          onUploadImage?.(imgs);
        }
        return;
      }
    }
    onPaste?.(e);
  };

  const hasImages = Boolean(data.imgs?.length);
  const hasAnyContent = Boolean(data.content || hasImages);

  return (
    <div
      className={classNames(styles.wrapper, {
        [styles.withExtra]: hasExtra
      })}
    >
      <Flex align="flex-start" gap={8} className={styles.body}>
        {label && <span className={styles.label}>{label}</span>}
        <Flex vertical className={styles.contentCol}>
          {hasImages && (
            <div className={styles.thumbStrip}>
              <ThumbImage
                editable
                dataList={data.imgs || []}
                onDelete={handleDeleteImage}
              />
            </div>
          )}
          <Input.TextArea
            variant="borderless"
            disabled={disabled}
            className={styles.textarea}
            placeholder={placeholder}
            value={data.content}
            autoSize={
              focused ? { minRows: 2, maxRows: 6 } : { minRows: 1, maxRows: 2 }
            }
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={onChange}
            onSelect={handleSelect}
            onPaste={handlePaste}
          />
        </Flex>
        <Flex
          align="center"
          gap={4}
          className={classNames(styles.actions, {
            [styles.actionsVisible]: dropDownOpen || isFromUrl
          })}
        >
          {hasAnyContent && !disabled && (
            <SmallCloseButton onClick={handleClear} />
          )}
          {showUpload && !disabled && (
            <SingleImageUploadButton
              size="small"
              onOpenChange={setDropDownOpen}
              onUpdateImgList={(list) => onUploadImage?.(list)}
              onAddFromUrl={handleAddImgFromUrl}
            />
          )}
          <Tooltip title={intl.formatMessage({ id: 'common.button.delete' })}>
            <Button
              danger
              disabled={disabled}
              size="small"
              type="text"
              icon={<DeleteOutlined />}
              onClick={onDelete}
              aria-label={intl.formatMessage({ id: 'common.button.delete' })}
            />
          </Tooltip>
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
  );
};

export default MultimodalRowInput;
