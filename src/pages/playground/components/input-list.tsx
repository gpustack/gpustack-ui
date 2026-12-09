import { useIntl } from '@umijs/max';
import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import '../style/input-list.less';
import { MultimodalImageItem } from '../utils/multimodal-input';
import MultimodalRowInput from './multimodal-row-input';

interface InputListProps {
  ref?: any;
  height?: number;
  showUpload?: boolean;
  disabled?: boolean;
  extra?: (data: any) => React.ReactNode;
  showLabel?: boolean;
  textList: {
    content: string;
    imgs?: MultimodalImageItem[];
    uid: number | string;
    name: string;
    role: string;
  }[];
  onChange?: (
    textList: {
      content: string;
      imgs?: MultimodalImageItem[];
      uid: number | string;
      name: string;
      role: string;
    }[]
  ) => void;
  onPaste?: (e: any, index: number) => void;
  onDeleteImage?: (
    itemUid: number | string,
    updatedImgs: MultimodalImageItem[]
  ) => void;
  onUploadImage?: (list: MultimodalImageItem[], index: number) => void;
  onSelect?: (data: {
    start: number;
    end: number;
    beforeText: string;
    afterText: string;
    index: number;
  }) => void;
}

const InputList: React.FC<InputListProps> = forwardRef(
  (
    {
      textList,
      showLabel = true,
      showUpload = true,
      disabled = false,
      onUploadImage,
      onDeleteImage,
      onChange,
      extra,
      onPaste,
      onSelect
    },
    ref
  ) => {
    const intl = useIntl();
    const messageId = useRef(0);
    const containerRef = useRef<any>(null);

    const setMessageId = () => {
      messageId.current = messageId.current + 1;
      return messageId.current;
    };

    const handleAdd = () => {
      setMessageId();
      const dataList = [...textList];
      dataList.push({
        content: '',
        uid: messageId.current,
        name: `Document ${dataList.length + 1}`,
        role: 'user'
      });
      onChange?.(dataList);
    };

    const handleDelete = (dataItem: { uid: number | string }) => {
      const dataList = [...textList];
      const index = dataList.findIndex((item) => item.uid === dataItem.uid);
      if (index !== -1) {
        dataList.splice(index, 1);
        onChange?.(dataList);
      }
    };

    const handleTextChange = (
      value: string,
      dataItem: { uid: number | string }
    ) => {
      const dataList = textList.map((item) =>
        item.uid === dataItem.uid ? { ...item, content: value } : item
      );
      onChange?.(dataList);
    };

    useImperativeHandle(ref, () => ({
      handleAdd,
      handleDelete,
      handleTextChange,
      setMessageId
    }));

    return (
      <div className="input-list" ref={containerRef}>
        {textList.map((item, index) => {
          const extraNode = extra?.(item);
          return (
            <div key={item.uid} className="input-item" data-uid={item.uid}>
              <div className="input-wrap">
                <MultimodalRowInput
                  showUpload={showUpload}
                  disabled={disabled}
                  hasExtra={Boolean(extraNode)}
                  label={showLabel ? `${index + 1}` : null}
                  data={item}
                  placeholder={intl.formatMessage({
                    id: 'playground.embedding.inputyourtext'
                  })}
                  onChange={(e) => handleTextChange(e.target.value, item)}
                  onPaste={(e) => onPaste?.(e, index)}
                  onSelect={(data) => onSelect?.({ ...data, index })}
                  onUploadImage={(list) => onUploadImage?.(list, index)}
                  onDeleteImage={(updatedImgs) =>
                    onDeleteImage?.(item.uid, updatedImgs)
                  }
                  onDelete={() => handleDelete(item)}
                />
              </div>
              {extraNode}
            </div>
          );
        })}
      </div>
    );
  }
);

export default InputList;
