import {
  AudioOutlined,
  PictureOutlined,
  VideoCameraOutlined,
  WechatWorkOutlined
} from '@ant-design/icons';
import { IconFont, ThemeTag } from '@gpustack/core-ui';
import { Flex } from 'antd';
import {
  categoryOptions,
  normalizeModelCategories
} from '../llmodels/config/categories';

const categoryIcons = {
  rank: <IconFont type="icon-rank1" />,
  cube: <IconFont type="icon-cube" />,
  'sound-wave': <IconFont type="icon-sound-wave" />,
  audio: <AudioOutlined />,
  picture: <PictureOutlined />,
  video: <VideoCameraOutlined />,
  chat: <WechatWorkOutlined />,
  'alt-route': <IconFont type="icon-alt-route" />
};

export const categoryConfig = Object.fromEntries(
  categoryOptions.map((option) => [
    option.value,
    {
      ...option,
      icon: categoryIcons[option.icon as keyof typeof categoryIcons]
    }
  ])
);

interface ModelTagProps {
  categoryKey?: string;
  categories?: string[] | null;
  size?: number;
}

const SingleModelTag: React.FC<{
  categoryKey: string;
  size?: number;
}> = ({ categoryKey, size }) => {
  const config = categoryConfig[categoryKey];

  if (!config) return null;

  return (
    <ThemeTag
      opacity={1}
      icon={config.icon}
      variant={'outlined'}
      style={{
        height: size,
        margin: 0,
        paddingInline: 8,
        borderRadius: 12,
        transform: 'scale(0.9)',
        backgroundColor: 'transparent'
      }}
      color={config.color}
    >
      {config.label}
    </ThemeTag>
  );
};

const ModelTag: React.FC<ModelTagProps> = ({
  categoryKey,
  categories,
  size
}) => {
  const keys = normalizeModelCategories(
    categories !== undefined ? categories : categoryKey || []
  ).filter((key) => Boolean(categoryConfig[key]));

  if (keys.length === 0) return null;

  if (keys.length === 1) {
    return <SingleModelTag categoryKey={keys[0]} size={size} />;
  }

  return (
    <Flex align="center" gap={0} style={{ flexShrink: 0 }}>
      {keys.map((key) => (
        <SingleModelTag key={key} categoryKey={key} size={size} />
      ))}
    </Flex>
  );
};

export default ModelTag;
