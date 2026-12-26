import PluginExtraFields from '@/components/plugin-extra-fields';
import GPUList from './components/gpus';

/** The GPUs page. A plugin may put more beside the list of the GPUs. */
const GPUsPage: React.FC = () => (
  <PluginExtraFields name="GPUsPage" fallback={<GPUList />} />
);

export default GPUsPage;
