import WorkerSelect from '@/pages/_components/worker-select';

interface WorkerFilterProps {
  clusterId?: number;
  state?: string;
  onChange?: (value?: number) => void;
}

export default function WorkerFilter({
  clusterId,
  state,
  onChange
}: WorkerFilterProps) {
  return (
    <WorkerSelect
      control="filter"
      clusterId={clusterId}
      state={state}
      onChange={onChange}
    />
  );
}
