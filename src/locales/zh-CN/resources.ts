export default {
  'resources.filter.label': '按标签筛选',
  'resources.filter.label.action': '按标签 {label} 筛选',
  'resources.title': '资源',
  'resources.button.create': '添加节点',
  'resources.button.edit': '编辑节点',
  'resources.button.edittags': '编辑标签',
  'resources.button.update': '更新标签',
  'resources.nodes': '节点',
  'resources.worker': '节点',
  'resources.worker.kvTransferInterface': 'KV 传输网卡',
  'resources.worker.kvTransferInterface.placeholder': '例如 ens5f0 或 mlx5_2:1',
  'resources.worker.kvTransferInterface.inherit':
    '适用于内置的 vLLM NIXL 和 SGLang NIXL 部署。留空时使用节点启动配置或集群默认值。',
  'resources.container': '容器',
  'resources.table.hostname': '主机名',
  'resources.table.key.tips': '存在相同的 key.',
  'resources.form.label': '标签',
  'resources.table.labels': '标签',
  'resources.form.advanced': '高级',
  'resources.form.enablePartialOffload': '允许 CPU 卸载',
  'resources.form.placementStrategy': '放置策略',
  'resources.form.workerSelector': '节点选择器',
  'resources.form.enableDistributedInferenceAcrossWorkers':
    '允许跨节点分布式推理',
  'resources.form.spread.tips':
    '使得集群整体的资源在所有节点之间分配得相对均匀。可能会在单个节点上产生较多资源碎片。',
  'resources.form.binpack.tips':
    '优先考虑整体集群的资源最大化利用，减少 GPU/节点上的资源碎片。',
  'resources.form.workerSelector.description':
    '系统在部署模型实例时，会根据预定义的标签来选择最符合要求的节点。',
  'resources.table.ip': 'IP',
  'resources.table.cpu': 'CPU',
  'resources.table.memory': '内存',
  'resources.table.gpu': 'GPU',
  'resources.table.disk': '磁盘',
  'resources.table.vram': '显存',
  'resources.table.index': '序号',
  'resources.table.gpuIndex': '卡号',
  'resources.table.workername': '节点名称',
  'resources.table.vendor': '厂商',
  'resources.table.temperature': '温度',
  'resources.table.core': '核数',
  'resources.table.gpuutilization': 'GPU 利用率',
  'resources.table.vramutilization': '显存利用率',
  'resources.table.utilization': '利用率',
  'resources.table.total': '总量',
  'resources.table.used': '已用',
  'resources.table.allocated': '已分配',
  'resources.table.vramallocated': '已分配显存',
  'resources.table.allocatable': '可分配',
  'resources.table.systemReserved': '系统预留',
  'resources.gpu.allocation.view':
    '查看 GPU {index} 的显存分配，已分配 {percent}%',
  'resources.gpu.allocation.tips':
    '已分配显存是调度器为模型实例预留的显存，可能与实际使用的显存不同。',
  'resources.gpu.allocation.empty': '没有模型实例占用该 GPU 的显存',
  'resources.gpu.allocation.hidden': '无权查看的实例',
  'resources.gpu.allocation.failed': '显存分配信息加载失败',
  'resources.table.wokers': '节点',
  'resources.table.unified': '统一内存',
  'resources.worker.linuxormaxos': 'Linux 或 macOS',
  'resources.worker.add.step1':
    '获取 Token<span class="note-text">（在 Server 上运行）</span>',
  'resources.worker.add.step2': '注册节点',
  'resources.worker.add.step2.tips': '（在需要添加的节点上运行。）',
  'resources.worker.add.step3': '成功后，刷新节点列表即可看到新的节点。',
  'resources.worker.container.supported': '不支持 macOS 和 Windows',
  'resources.worker.current.version': '当前版本为 {version}',
  'resources.worker.select.command': '选择一个标签生成命令并使用复制按钮复制',
  'resources.worker.driver.install':
    '在安装 GPUStack 之前，请安装<a href="https://docs.gpustack.ai/latest/installation/installation-requirements/" target="_blank">所需的驱动程序和库</a>。',
  'resources.worker.script.install': '脚本安装',
  'resources.worker.container.install': '容器安装(仅支持 Linux)',
  'resources.worker.cann.tips':
    '按需要挂载的 NPU index 设置 <span class="bold-text">--device /dev/davinci{index}</span>，如需挂载 NPU0 - NPU1，则添加 <span class="bold-text">--device /dev/davinci0 --device /dev/davinci1</span>',
  'resources.modelfiles.form.path': '存储路径',
  'resources.modelfiles.modelfile': '模型文件',
  'resources.modelfiles.download': '添加模型文件',
  'resources.modelfiles.size': '文件大小',
  'resources.modelfiles.selecttarget': '选择目标位置',
  'resources.modelfiles.form.localdir': '本地目录',
  'resources.modelfiles.form.localdir.tips':
    '默认存储目录为 <span class="desc-block">/var/lib/gpustack/cache</span>，或使用 <span class="desc-block">--cache-dir</span>（优先）、<span class="desc-block">--data-dir</span> 指定的目录。',
  'resources.modelfiles.retry.download': '重新下载',
  'resources.modelfiles.storagePath.holder': '等待下载完成...',
  'resources.filter.worker': '按节点筛选',
  'resources.filter.source': '按来源筛选',
  'resources.filter.status': '按状态筛选',
  'resources.modelfiles.delete.tips': '同时从磁盘删除文件',
  'resources.modelfiles.delete.disabled.tips':
    '本地路径或自定义本地目录的模型文件不支持从磁盘删除。',
  'resources.modelfiles.delete.mixed.tips':
    '本地路径和自定义本地目录的模型文件仅删除记录，不会删除磁盘上的文件。',
  'resources.modelfiles.copy.tips': '复制完整路径',
  'resources.modelfiles.deploy.workerNotFound':
    '未找到该模型文件所在的节点，请刷新页面后重试。',
  'resources.modelfiles.deploy.clusterNotFound':
    '该模型文件所属集群当前不可用于部署，请刷新页面后重试。',
  'resources.modelfiles.deploy.workerLoadFailed':
    '加载该模型文件的节点和集群信息失败，请重试。',
  'resources.filter.path': '路径查询',
  'resources.register.worker.step1':
    '点击应用菜单<span class="bold-text">复制 Token</span>。',
  'resources.register.worker.step2':
    '点击应用菜单<span class="bold-text">快速配置</span>。',
  'resources.register.worker.step3':
    '点击页签<span class="bold-text">通用</span>。',
  'resources.register.worker.step4':
    '选择服务角色 <span class="bold-text">节点</span>。',
  'resources.register.worker.step5':
    '输入 <span class="bold-text">Server URL</span>：{url}。',
  'resources.register.worker.step6':
    '粘贴 <span class="bold-text">Token</span>。',
  'resources.register.worker.step7':
    '点击<span class="bold-text">重启</span>，应用设置。',
  'resources.register.install.title': '在 {os} 上安装 GPUStack',
  'resources.register.download':
    '下载并安装<a href={url} target="_blank">安装包</a>，仅支持 {versions}。',
  'resource.register.maos.support': 'M 芯片，macOS 14+',
  'resource.register.windows.support': 'win 10, win 11',
  'resources.model.instance': '模型实例',
  'resources.worker.download.privatekey': '下载私钥',
  'resources.worker.ssh.view': '查看 SSH 访问信息',
  'resources.worker.ssh.title': 'SSH 访问信息',
  'resources.worker.ssh.host': '主机',
  'resources.worker.ssh.port': '端口',
  'resources.worker.ssh.command': '连接命令',
  'resources.worker.ssh.privatekey': '私钥',
  'resources.worker.ssh.pending': '暂不可用',
  'resources.worker.ssh.tip':
    '使用该节点的私钥登录：先下载私钥，对文件执行 chmod 600，然后连接。',
  'resources.modelfiles.form.exsting': '已下载',
  'resources.modelfiles.form.added': '已添加',
  'resources.modelfiles.form.isLora': '是否 LoRA',
  'resources.worker.maintenance.title': '系统维护',
  'resources.worker.maintenance.enable': '进入维护模式',
  'resources.worker.maintenance.disable': '退出维护模式',
  'resources.worker.maintenance.remark': '备注',
  'resources.worker.maintenance.remark.rules': '请输入维护备注',
  'resources.worker.maintenance.tips':
    '进入维护模式后，节点将停止调度新的模型实例部署任务，正在运行的实例不会受到影响。',
  'resources.worker.noCluster.tips': '当前无可用集群，请先创建集群再添加节点。',
  'resources.metrics.details': '监控',
  'resoureces.worker.upgrade.tips':
    '节点版本与 GPUStack Server 版本不一致，请将两者保持一致。',
  'resources.worker.version': '节点版本：{version}',
  'resources.server.version': 'Server 版本：{version}',
  'resources.worker.currentVersion': '当前版本：{version}',
  'resources.worker.targetVersion': '目标版本：{version}',
  'resources.driver.version': '驱动版本：{version}',

  'resources.worker.setLabels': '设置标签',
  'resources.worker.setLabels.count': '已选 {count} 台 worker',
  'resources.worker.setLabels.hint':
    '为所有选中的 worker 添加新标签，并更新同名标签的值，其他标签保持不变。如需删除标签，请单独编辑 worker。',
  'resources.worker.maintenance.tag': '维护中',
  'resources.gpu.edit': '编辑 GPU',
  'resources.gpu.maintenance.title': 'GPU 维护',
  'resources.gpu.maintenance.tips':
    '进入维护模式后，该 GPU 将停止调度新的模型部署任务。同一节点上其余健康 GPU 及已运行实例不受影响。',
  'resources.gpu.setLabels': '设置标签',
  'resources.gpu.setLabels.count': '已选 {count} 张 GPU',
  'resources.gpu.setLabels.hint':
    '为所有选中的 GPU 添加新标签，并更新同名标签的值，其他标签保持不变。如需删除标签，请单独编辑 GPU。',
  'resources.gpu.filter.maintenance': '按维护状态筛选',
  'resources.gpu.filter.maintenance.enabled': '维护中',
  'resources.gpu.filter.maintenance.disabled': '可调度',
  'resources.form.gpuLabelSelector': 'GPU 标签选择器',
  'resources.form.gpuLabelSelector.description':
    '将模型实例调度到匹配所有指定 GPU 标签的 GPU 上。GPU 标签与节点标签相互独立。'
};
