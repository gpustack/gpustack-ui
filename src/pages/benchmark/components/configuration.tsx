import { CardWrapper, SectionTitle } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex } from 'antd';
import React from 'react';
import ConfigSourceAlert from './config-source-alert';
import BenchMark from './summary/benchmark';
import Instance from './summary/instance';

// Configuration tab: two clearly-labelled groups — Deployment (model /
// instance / backend) on top, Benchmark (load / dataset / advanced) below.
const Configuration: React.FC = () => {
  const intl = useIntl();
  return (
    <Flex vertical gap={16} style={{ paddingBottom: 16 }}>
      <ConfigSourceAlert />
      <CardWrapper style={{ paddingBlock: 16 }}>
        <Flex vertical gap={16}>
          <SectionTitle>
            {intl.formatMessage({ id: 'benchmark.detail.config.deployment' })}
          </SectionTitle>
          <Instance />
        </Flex>
      </CardWrapper>
      <CardWrapper style={{ paddingBlock: 16 }}>
        <Flex vertical gap={16}>
          <SectionTitle>
            {intl.formatMessage({ id: 'benchmark.detail.config.benchmark' })}
          </SectionTitle>
          <BenchMark />
        </Flex>
      </CardWrapper>
    </Flex>
  );
};

export default Configuration;
