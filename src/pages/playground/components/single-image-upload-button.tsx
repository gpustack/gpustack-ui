import {
  LinkOutlined,
  PictureOutlined,
  UploadOutlined
} from '@ant-design/icons';
import { DropdownActions } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Upload, message } from 'antd';
import React, { useRef } from 'react';
import {
  ACCEPTED_IMAGE_FORMATS_LABEL,
  ACCEPTED_IMAGE_MIME_TYPES,
  MAX_IMAGE_FILE_SIZE_MB,
  MultimodalImageItem,
  readImageFilesAsDataUrls,
  validateImageFile
} from '../utils/multimodal-input';

export interface SingleImageUploadButtonProps {
  size?: 'small' | 'middle' | 'large';
  onOpenChange?: (open: boolean) => void;
  onUpdateImgList: (list: MultimodalImageItem[]) => void;
  onAddFromUrl: () => void;
}

const SingleImageUploadButton: React.FC<SingleImageUploadButtonProps> = ({
  size = 'small',
  onOpenChange,
  onUpdateImgList,
  onAddFromUrl
}) => {
  const intl = useIntl();
  const uidCounterRef = useRef(0);

  const handleBeforeUpload = (file: File) => {
    const errorType = validateImageFile(file);
    if (errorType === 'format') {
      message.error(
        intl.formatMessage(
          { id: 'common.file.format.limit' },
          { formats: ACCEPTED_IMAGE_FORMATS_LABEL }
        )
      );
      return Upload.LIST_IGNORE;
    }
    if (errorType === 'size') {
      message.error(
        intl.formatMessage(
          { id: 'common.file.size.limit' },
          { size: `${MAX_IMAGE_FILE_SIZE_MB}MB` }
        )
      );
      return Upload.LIST_IGNORE;
    }

    uidCounterRef.current += 1;
    const uid = `upload-img-${Date.now()}-${uidCounterRef.current}`;
    readImageFilesAsDataUrls([file], () => uid).then((imgs) => {
      if (imgs.length > 0) {
        onUpdateImgList(imgs);
      }
    });
    return Upload.LIST_IGNORE;
  };

  return (
    <DropdownActions
      onOpenChange={onOpenChange}
      placement="topLeft"
      menu={{
        items: [
          {
            label: (
              <Upload
                accept={ACCEPTED_IMAGE_MIME_TYPES.join(',')}
                multiple={false}
                showUploadList={false}
                beforeUpload={handleBeforeUpload}
              >
                <span>
                  <UploadOutlined className="m-r-8" />
                  {intl.formatMessage({ id: 'playground.img.upload' })}
                </span>
              </Upload>
            ),
            key: 'upload_image'
          },
          {
            label: intl.formatMessage({
              id: 'playground.uploadImage.url.button'
            }),
            key: 'add_image_url',
            icon: <LinkOutlined />,
            onClick: onAddFromUrl
          }
        ]
      }}
    >
      <Button
        type="text"
        size={size}
        icon={<PictureOutlined />}
        aria-label={intl.formatMessage({ id: 'playground.img.upload' })}
        onClick={(e) => {
          e.stopPropagation();
        }}
      />
    </DropdownActions>
  );
};

export default SingleImageUploadButton;
