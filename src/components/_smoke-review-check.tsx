import { AutoTooltip, CardWrapper } from '@gpustack/core-ui';
import { Button, Divider } from 'antd';

export default function SmokeReviewCheck({ name }: { name: string }) {
  return (
    <CardWrapper>
      <Divider titlePlacement="left">Advanced</Divider>
      <AutoTooltip>{name}</AutoTooltip>
      <Button type="primary">Apply</Button>
    </CardWrapper>
  );
}
