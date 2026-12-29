export default {
  'resources.filter.label': 'Filter by label',
  'resources.filter.label.action': 'Filter by label {label}',
  'resources.title': 'Resources',
  'resources.nodes': 'Workers',
  'resources.worker': 'Worker',
  'resources.worker.kvTransferInterface': 'KV Transfer Interface',
  'resources.worker.kvTransferInterface.placeholder': 'e.g. ens5f0 or mlx5_2:1',
  'resources.worker.kvTransferInterface.inherit':
    'Applies to built-in vLLM NIXL and SGLang NIXL deployments. Leave blank to use the Worker startup setting or cluster default.',
  'resources.container': 'Container',
  'resources.button.create': 'Add Worker',
  'resources.button.edit': 'Edit Worker',
  'resources.button.edittags': 'Edit Labels',
  'resources.button.update': 'Update Labels',
  'resources.table.labels': 'Labels',
  'resources.table.hostname': 'Hostname',
  'resources.table.key.tips': 'The same key exists.',
  'resources.form.label': 'Label',
  'resources.form.advanced': 'Advanced',
  'resources.form.enablePartialOffload': 'Allow CPU Offloading',
  'resources.form.placementStrategy': 'Placement Strategy',
  'resources.form.workerSelector': 'Worker Selector',
  'resources.form.enableDistributedInferenceAcrossWorkers':
    'Allow Distributed Inference Across Workers',
  'resources.form.spread.tips':
    'Make the resources of the entire cluster relatively evenly distributed among all workers. It may produce more resource fragmentation on a single worker.',
  'resources.form.binpack.tips':
    'Prioritize the overall utilization of cluster resources, reducing resource fragmentation on GPUs/Workers.',
  'resources.form.workerSelector.description':
    'The system selects the most suitable Worker for deploying model instances based on predefined labels.',
  'resources.table.ip': 'IP',
  'resources.table.cpu': 'CPU',
  'resources.table.memory': 'RAM',
  'resources.table.gpu': 'GPU',
  'resources.table.disk': 'Storage',
  'resources.table.vram': 'VRAM',
  'resources.table.index': 'Index',
  'resources.table.gpuIndex': 'Index',
  'resources.table.workername': 'Worker Name',
  'resources.table.vendor': 'Vendor',
  'resources.table.temperature': 'Temperature',
  'resources.table.core': 'Cores',
  'resources.table.utilization': 'Utilization',
  'resources.table.gpuutilization': 'GPU Utilization',
  'resources.table.vramutilization': 'VRAM Utilization',
  'resources.table.total': 'Total',
  'resources.table.used': 'Used',
  'resources.table.allocated': 'Allocated',
  'resources.table.vramallocated': 'VRAM Allocated',
  'resources.table.allocatable': 'Allocatable',
  'resources.table.systemReserved': 'System Reserved',
  'resources.gpu.allocation.view':
    'View the VRAM allocation of GPU {index}, {percent}% allocated',
  'resources.gpu.allocation.tips':
    'Allocated VRAM is what the scheduler set aside for model instances. It can differ from the VRAM they actually use.',
  'resources.gpu.allocation.empty': 'No model instance holds VRAM on this GPU',
  'resources.gpu.allocation.hidden': 'Instances you cannot view',
  'resources.gpu.allocation.failed': 'Failed to load the VRAM allocation',
  'resources.table.wokers': 'workers',
  'resources.worker.linuxormaxos': 'Linux or macOS',
  'resources.table.unified': 'Unified Memory',
  'resources.worker.add.step1':
    'Get Token <span class="note-text">(Run on the server)</span>',
  'resources.worker.add.step2': 'Register Worker',
  'resources.worker.add.step2.tips': '(Run on the worker to be added.)',
  'resources.worker.add.step3':
    'After success, refresh the workers list to view the new worker.',
  'resources.worker.container.supported': 'Do not support macOS or Windows.',
  'resources.worker.current.version': 'Current version is {version}.',
  'resources.worker.driver.install':
    'Install <a href="https://docs.gpustack.ai/latest/installation/installation-requirements/" target="_blank">required drivers and libraries</a> prior to GPUStack installation.',
  'resources.worker.select.command':
    'Select a label to generate the command and copy it using the copy button.',
  'resources.worker.script.install': 'Script Installation',
  'resources.worker.container.install': 'Container Installation(Linux Only)',
  'resources.worker.cann.tips': `Set <span class="bold-text">--device /dev/davinci{index}</span> according to the required NPU index. For example, to mount NPU0 and NPU1, add <span class="bold-text">--device /dev/davinci0 --device /dev/davinci1</span>.`,
  'resources.modelfiles.form.path': 'Storage Path',
  'resources.modelfiles.modelfile': 'Model Files',
  'resources.modelfiles.download': 'Add Model File',
  'resources.modelfiles.size': 'Size',
  'resources.modelfiles.selecttarget': 'Select Target',
  'resources.modelfiles.form.localdir': 'Local Directory',
  'resources.modelfiles.form.localdir.tips':
    'The default storage directory is <span class="desc-block">/var/lib/gpustack/cache</span>, or the directory specified by <span class="desc-block">--cache-dir</span> (preferred) or <span class="desc-block">--data-dir</span>.',
  'resources.modelfiles.retry.download': 'Retry Download',
  'resources.modelfiles.storagePath.holder':
    'Waiting for the download to complete...',
  'resources.filter.worker': 'Filter by worker',
  'resources.filter.source': 'Filter by source',
  'resources.filter.status': 'Filter by status',
  'resources.modelfiles.delete.tips': 'Also delete the file from disk',
  'resources.modelfiles.delete.disabled.tips':
    'Disk cleanup is not supported for local path or custom local directory model files.',
  'resources.modelfiles.delete.mixed.tips':
    'Local path and custom local directory model files will only have their records removed; their files on disk will not be deleted.',
  'resources.modelfiles.copy.tips': 'Copy Full Path',
  'resources.modelfiles.deploy.workerNotFound':
    'The worker holding this model file could not be found. Refresh the page and try again.',
  'resources.modelfiles.deploy.clusterNotFound':
    'The cluster for this model file is not available for deployment. Refresh the page and try again.',
  'resources.modelfiles.deploy.workerLoadFailed':
    'Failed to load worker and cluster information for this model file. Please try again.',
  'resources.filter.path': 'Filter by path',
  'resources.register.worker.step1':
    'Click the <span class="bold-text">Copy Token</span> menu in the application.',
  'resources.register.worker.step2':
    'Click the <span class="bold-text">Quick Config</span> menu in the application.',
  'resources.register.worker.step3':
    'Click the <span class="bold-text">General</span> tab.',
  'resources.register.worker.step4':
    'Select <span class="bold-text">Worker</span> as the service role.',
  'resources.register.worker.step5':
    'Enter the <span class="bold-text">Server URL</span>: {url}.',
  'resources.register.worker.step6':
    'Paste the <span class="bold-text">Token</span>.',
  'resources.register.worker.step7':
    'Click <span class="bold-text">Restart</span> to apply the settings.',
  'resources.register.install.title': 'Install GPUStack on {os}',
  'resources.register.download':
    'Download and install the <a href={url} target="_blank">installer</a>. Only supported: {versions}.',
  'resource.register.maos.support': 'Apple Silicon (M series), macOS 14+',
  'resource.register.windows.support': 'win 10, win 11',
  'resources.model.instance': 'Model Instance',
  'resources.worker.download.privatekey': 'Download Private Key',
  'resources.worker.ssh.view': 'View SSH Access',
  'resources.worker.ssh.title': 'SSH Access',
  'resources.worker.ssh.host': 'Host',
  'resources.worker.ssh.port': 'Port',
  'resources.worker.ssh.command': 'Connection Command',
  'resources.worker.ssh.privatekey': 'Private Key',
  'resources.worker.ssh.pending': 'Not available yet',
  'resources.worker.ssh.tip':
    'Authentication uses the private key of this worker. Download it, run chmod 600 on the file, then connect.',
  'resources.modelfiles.form.exsting': 'Downloaded',
  'resources.modelfiles.form.added': 'Added',
  'resources.modelfiles.form.isLora': 'Is LoRA',
  'resources.worker.maintenance.title': 'System Maintenance',
  'resources.worker.maintenance.enable': 'Enter Maintenance Mode',
  'resources.worker.maintenance.disable': 'Exit Maintenance Mode',
  'resources.worker.maintenance.remark': 'Remark',
  'resources.worker.maintenance.remark.rules':
    'Please enter maintenance remarks',
  'resources.worker.maintenance.tips':
    'When enter the maintenance mode, the node will stop scheduling new model deployment tasks. Running instances will not be affected.',
  'resources.worker.noCluster.tips':
    'No available clusters. Please create a cluster before adding a node.',
  'resources.metrics.details': 'Monitoring',
  'resoureces.worker.upgrade.tips':
    'The Worker version does not match the GPUStack Server version. Please keep them consistent.',
  'resources.worker.version': 'Worker Version: {version}',
  'resources.server.version': 'Server Version: {version}',
  'resources.worker.currentVersion': 'Current Version: {version}',
  'resources.worker.targetVersion': 'Target Version: {version}',
  'resources.driver.version': 'Driver Version: {version}',

  'resources.worker.setLabels': 'Set Labels',
  'resources.worker.setLabels.count': '{count} workers selected',
  'resources.worker.setLabels.hint':
    'Adds new labels and updates matching keys on all selected workers. Other labels are preserved. To remove labels, edit a worker individually.',
  'resources.worker.maintenance.tag': 'Maintenance',
  'resources.gpu.edit': 'Edit GPU',
  'resources.gpu.maintenance.title': 'GPU Maintenance',
  'resources.gpu.maintenance.tips':
    'When entering maintenance mode, this GPU will stop receiving new model deployment tasks. Other healthy GPUs on the same worker and running instances will not be affected.',
  'resources.gpu.setLabels': 'Set Labels',
  'resources.gpu.setLabels.count': '{count} GPUs selected',
  'resources.gpu.setLabels.hint':
    'Adds new labels and updates matching keys on all selected GPUs. Other labels are preserved. To remove labels, edit a GPU individually.',
  'resources.gpu.filter.maintenance': 'Filter by maintenance',
  'resources.gpu.filter.maintenance.enabled': 'In Maintenance',
  'resources.gpu.filter.maintenance.disabled': 'Schedulable',
  'resources.form.gpuLabelSelector': 'GPU Label Selector',
  'resources.form.gpuLabelSelector.description':
    'Schedule model instances onto GPUs matching all specified GPU labels. GPU labels are independent from worker labels.'
};
