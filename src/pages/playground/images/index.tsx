import breakpoints from '@/config/breakpoints';
import HotKeys from '@/config/hotkeys';
import { modelCategoriesMap } from '@/pages/llmodels/config';
import {
  DiffOutlined,
  HighlightOutlined,
  OneToOneOutlined
} from '@ant-design/icons';
import { useWindowResize } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Segmented, Tabs, TabsProps } from 'antd';
import _ from 'lodash';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';
import {
  HeaderLeft,
  HeaderRight,
  usePageContentStyle
} from '../../_components/page-box';
import { queryModelsList } from '../apis';
import ViewCodeButtons from '../components/view-code-buttons';
import '../style/play-ground.less';
import ImageCompare from './compare';
import ImageCreate from './create';
import ImageEdit from './edit';

const TabsValueMap = {
  Tab1: 'generate',
  Tab2: 'edit',
  Compare: 'compare'
};

const TextToImages: React.FC = () => {
  const intl = useIntl();
  const { size } = useWindowResize();
  const [activeKey, setActiveKey] = useState(TabsValueMap.Tab1);
  const groundTabRef1 = useRef<any>(null);
  const groundTabRef2 = useRef<any>(null);
  const [modelList, setModelList] = useState<Global.BaseOption<string>[]>([]);
  const [loaded, setLoaded] = useState(false);

  const optionsList = useMemo(() => {
    return [
      {
        label: intl.formatMessage({ id: 'playground.image.generate' }),
        value: TabsValueMap.Tab1,
        icon: <DiffOutlined />
      },
      {
        label: intl.formatMessage({ id: 'playground.image.edit' }),
        value: TabsValueMap.Tab2,
        icon: <HighlightOutlined />
      },
      {
        label: intl.formatMessage({ id: 'menu.compare' }),
        value: TabsValueMap.Compare,
        icon: <OneToOneOutlined />
      }
    ];
  }, [intl]);

  const handleViewCode = useMemoizedFn(() => {
    if (activeKey === TabsValueMap.Tab1) {
      groundTabRef1.current?.viewCode?.();
    } else if (activeKey === TabsValueMap.Tab2) {
      groundTabRef2.current?.viewCode?.();
    }
  });

  const handleToggleCollapse = useMemoizedFn(() => {
    if (activeKey === TabsValueMap.Tab1) {
      groundTabRef1.current?.setCollapse?.();
      return;
    }
    if (activeKey === TabsValueMap.Tab2) groundTabRef2.current?.setCollapse?.();
  });

  const items: TabsProps['items'] = useMemo(() => {
    return [
      {
        key: TabsValueMap.Tab1,
        label: 'Generate',
        children: (
          <ImageCreate
            active={activeKey === TabsValueMap.Tab1}
            ref={groundTabRef1}
            modelList={modelList}
          ></ImageCreate>
        )
      },
      {
        key: TabsValueMap.Tab2,
        label: 'Edit',
        children: (
          <ImageEdit
            active={activeKey === TabsValueMap.Tab2}
            modelList={modelList}
            ref={groundTabRef2}
          />
        )
      },
      {
        key: TabsValueMap.Compare,
        label: 'Compare',
        children: (
          <ImageCompare
            active={activeKey === TabsValueMap.Compare}
            modelList={modelList}
            loaded={loaded}
          />
        )
      }
    ];
  }, [modelList, loaded, activeKey]);

  useEffect(() => {
    if (size.width < breakpoints.lg) {
      if (!groundTabRef1.current?.collapse) {
        groundTabRef1.current?.setCollapse?.();
      }
      if (!groundTabRef2.current?.collapse) {
        groundTabRef2.current?.setCollapse?.();
      }
    }
  }, [size.width]);

  useEffect(() => {
    const getModelList = async () => {
      try {
        const params = {
          categories: modelCategoriesMap.image,
          with_meta: true
        };
        const res = await queryModelsList(params);
        const list = _.map(res.data || [], (item: any) => {
          return {
            value: item.id,
            label: item.id,
            meta: item.meta
          };
        }) as Global.BaseOption<string>[];
        return list;
      } catch (error) {
        console.error(error);
        return [];
      }
    };

    const fetchData = async () => {
      try {
        const modelist = await getModelList();
        setModelList(modelist);
      } catch (error) {
        // error
      } finally {
        setLoaded(true);
      }
    };
    fetchData();
  }, []);

  const header = useMemo(() => {
    return {
      title: (
        <div className="flex items-center">
          <span className="font-600">
            {intl.formatMessage({ id: 'menu.playground.text2images' })}
          </span>
          {
            <Segmented
              options={optionsList}
              size="middle"
              className="m-l-24 font-600"
              value={activeKey}
              onChange={(key) => setActiveKey(key)}
              style={{ fontSize: 13 }}
            ></Segmented>
          }
        </div>
      )
    };
  }, [activeKey, optionsList, intl]);

  useHotkeys(
    HotKeys.RIGHT.join(','),
    () => {
      handleToggleCollapse();
    },
    {
      preventDefault: true
    }
  );

  usePageContentStyle({ padding: 0 });

  return (
    <>
      <HeaderLeft>
        <div className="flex items-center">
          <span className="flex-center">
            {intl.formatMessage({ id: 'menu.playground.text2images' })}
          </span>
          <Segmented
            shape="round"
            style={{
              backgroundColor: 'var(--ant-color-fill-secondary)'
            }}
            size="middle"
            className="m-l-24 font-400"
            options={optionsList}
            value={activeKey}
            onChange={(key) => setActiveKey(key)}
          ></Segmented>
        </div>
      </HeaderLeft>
      <HeaderRight>
        <ViewCodeButtons
          handleViewCode={handleViewCode}
          handleToggleCollapse={handleToggleCollapse}
          activeKey={activeKey}
          key="view-code-buttons"
        ></ViewCodeButtons>
      </HeaderRight>
      <div className="play-ground">
        <div className="chat">
          <Tabs items={items} activeKey={activeKey}></Tabs>
        </div>
      </div>
    </>
  );
};

export default TextToImages;
