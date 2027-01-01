import { CloudServerOutlined } from '@ant-design/icons';
import { icons } from '@gpustack/core-ui';
import React from 'react';
import { ProviderLabelMap, ProviderValueMap } from '.';
import ShuihuaIcon from '../components/shuihua-icon';

export default [
  {
    label: 'Docker',
    locale: false,
    value: ProviderValueMap.Docker,
    key: ProviderValueMap.Docker,
    icon: React.cloneElement(icons.DockerOutlined, {
      style: { color: 'var(--ant-blue-6)' }
    }),
    group: 'clusters.create.provider.self'
  },
  {
    label: 'Kubernetes',
    locale: false,
    value: ProviderValueMap.Kubernetes,
    key: ProviderValueMap.Kubernetes,
    icon: React.cloneElement(icons.KubernetesFilled, {
      style: { color: 'var(--ant-blue-6)' }
    }),
    group: 'clusters.create.provider.self'
  },
  {
    label: 'DigitalOcean',
    locale: false,
    value: ProviderValueMap.DigitalOcean,
    key: ProviderValueMap.DigitalOcean,
    icon: React.cloneElement(icons.DigitalOcean, {
      style: {
        color: 'var(--ant-blue-6)'
      }
    }),
    group: 'clusters.create.provider.cloud'
  },
  {
    label: ProviderLabelMap[ProviderValueMap.Shuihua],
    locale: false,
    value: ProviderValueMap.Shuihua,
    key: ProviderValueMap.Shuihua,
    // No `color` here: unlike its siblings this mark carries its own brand
    // fill. See the icon note in `config/index.ts`.
    icon: React.createElement(ShuihuaIcon),
    group: 'clusters.create.provider.cloud'
  },
  {
    label: ProviderLabelMap[ProviderValueMap.Fluence],
    locale: false,
    value: ProviderValueMap.Fluence,
    key: ProviderValueMap.Fluence,
    // A generic cloud glyph: the iconfont set has no Fluence mark.
    icon: React.createElement(CloudServerOutlined, {
      style: { color: 'var(--ant-blue-6)' }
    }),
    group: 'clusters.create.provider.cloud'
  },
  {
    label: 'AWS',
    locale: false,
    disabled: true,
    value: ProviderValueMap.AWS,
    key: ProviderValueMap.AWS,
    icon: icons.AWS,
    description: 'cluster.provider.comingsoon',
    group: 'clusters.create.provider.cloud'
  },
  {
    label: 'Alibaba Cloud',
    locale: false,
    disabled: true,
    value: ProviderValueMap.AliCloud,
    key: ProviderValueMap.AliCloud,
    icon: icons.AliCloud,
    description: 'cluster.provider.comingsoon',
    group: 'clusters.create.provider.cloud'
  }
];
