export default {
  'clusters.title': '集群',
  'clusters.table.provider': '提供商',
  'clusters.table.deployments': '部署',
  'clusters.button.add': '添加集群',
  'clusters.button.addCredential': '添加凭证',
  'clusters.button.editCredential': '编辑云凭证',
  'clusters.filterBy.cluster': '按集群过滤',
  'clusters.add.cluster': '添加 {cluster} 集群',
  'clusters.edit.cluster': '编辑 {cluster}',
  'clusters.provider.custom': '自定义',
  'clusters.button.register': '注册集群',
  'clusters.button.addNodePool': '添加节点池',
  'clusters.button.add.credential': '添加 {provider} 凭证',
  'clusters.credential.title': '云凭证',
  'clusters.credential.filter.allProviders': '全部厂商',
  'clusters.credential.signinToCreate':
    '还没有{name}？<a href="{link}" target="_blank">登录或注册</a>后创建。',
  'clusters.credential.token': '访问令牌',
  'clusters.workerpool.region': '区域',
  'clusters.workerpool.zone': '可用区',
  'clusters.workerpool.instanceType': '实例类型',
  'clusters.workerpool.replicas': '副本数',
  'clusters.workerpool.batchSize': '批大小',
  'clusters.workerpool.osImage': '操作系统镜像',
  'clusters.workerpool.volumes': '存储卷',
  'clusters.workerpool.format': '文件系统格式',
  'clusters.workerpool.size': '容量（GiB）',
  'clusters.workerpool.title': '节点池',
  'clusters.workerpool.cloudOptions': '添加云配置',
  'clusters.workerpool.volumes.add': '添加存储卷',
  'clusters.create.provider.self': '自建环境',
  'clusters.create.provider.cloud': '云环境',
  'clusters.create.steps.selectProvider': '选择环境',
  'clusters.create.configBasic': '基本配置',
  'clusters.create.execCommand': '执行命令',
  'clusters.create.supportedGpu': '支持的 GPU',
  'clusters.create.skipfornow': '暂时跳过',
  'clusters.create.noImages': '无可用的镜像',
  'clusters.create.noInstanceTypes': '无可用的实例类型',
  'clusters.create.noRegions': '无可用的区域',
  'clusters.workerpool.batchSize.desc': '节点池中同时创建的节点数量。',
  'clusters.create.addworker.tips':
    '在执行以下命令之前，请确保已满足<a href={link} target="_blank">先决条件</a>。',
  'clusters.create.addCommand.tips':
    '在需要添加的节点上运行以下命令，将其加入到集群中。',
  'clusters.create.addCommand.k8s.tips':
    '在需要注册的 Kubernetes 集群中运行以下命令，创建 Kubernetes 资源，注册该集群。',
  'clusters.create.addCommand.k8s.version.warning':
    'Kubernetes 版本最低支持 1.23，如果要使用 GPU Service 功能，Kubernetes 版本最低支持 1.27。',
  'clusters.create.register.tips':
    '在需要添加的 Kubernetes 集群上运行以下命令，将其中的节点加入到集群中。',
  'cluster.create.checkEnv.tips': '使用以下命令检查环境是否准备妥当。',
  'cluster.provider.comingsoon': '即将推出',
  'clusters.addworker.nvidiaNotes-01':
    '如果节点有多个出站 IP 地址，请填写 <span class="bold-text">WORKER_IP</span>，以确保使用指定的 IP。可通过命令 <span class="bold-text">hostname -I | xargs -n1</span> 进行确认。',
  'clusters.addworker.nvidiaNotes-02':
    '如果节点上已经存在模型目录，你可以指定该路径进行挂载。',
  'clusters.addworker.hygonNotes': `如果 <span class="bold-text">/opt/hyhal</span> 或 <span class="bold-text">/opt/dtk</span> 不存在，请创建指向对应海光安装路径的符号链接，例如：
  <span class="desc-fill line-6">ln -s /path/to/hyhal /opt/hyhal</span>
  <span class="desc-fill line-6">ln -s /path/to/dtk /opt/dtk</span>`,
  'clusters.addworker.corexNotes': `如果 <span class="bold-text">/usr/local/corex</span> 目录不存在，请创建指向天数智芯 SDK 安装路径的符号链接：
    <span class="bold-text">ln -s /path/to/corex /usr/local/corex</span>。`,
  'clusters.addworker.metaxNotes': `如果 <span class="bold-text">/opt/mxdriver</span> 或 <span class="bold-text">/opt/maca</span> 目录不存在，请创建指向沐曦驱动和 SDK 安装路径的符号链接：
    <span class="desc-fill">ln -s /path/to/mxdriver /opt/mxdriver</span>
    <span class="desc-fill">ln -s /path/to/maca /opt/maca</span>。`,
  'clusters.addworker.cambriconNotes': `如果 <span class="bold-text">/usr/local/neuware</span> 目录不存在，请创建指向寒武纪安装路径的符号链接：
  <span class="bold-text">ln -s /path/to/neuware /usr/local/neuware</span>。`,
  'clusters.addworker.hygonNotes-02':
    '如果未能检测到设备，请尝试移除 <span class="bold-text">--env ROCM_SMI_LIB_PATH=/opt/hyhal/lib</span>。',
  'clusters.addworker.ascendNotes':
    '如果使用昇腾 A5（Ascend 950），请添加 <span class="bold-text">--volume /:/host:ro</span> 将宿主机根目录 <span class="bold-text">/</span> 以只读方式挂载到容器，以便 GPUStack 检查 <span class="bold-text">/etc/hccl_rootinfo.json</span>、<span class="bold-text">/lib/route.conf</span> 和 <span class="bold-text">/etc/hixlep</span>（宿主机存在时）等宿主机配置文件。',
  'clusters.addworker.selectCluster': '选择集群',
  'clusters.addworker.selectCluster.tips':
    '<span class="bold-text">非 Docker</span> 集群请前往集群页面注册集群或管理节点池。',
  'clusters.addworker.selectGPU': '选择 GPU 厂商',
  'clusters.addworker.selectGPU.multiTag': '可多选',
  'clusters.addworker.selectHardware': '选择硬件类型',
  'clusters.addworker.selectHardware.subtitle':
    '选择该集群需要部署 Worker 的所有硬件类型',
  'clusters.addworker.cpuNode.tips':
    '在所有没有 GPU 的节点上部署 Worker。若控制平面与 GPU 节点在同一集群，且不希望 CPU 节点上运行 Worker，请不要选中。',
  'clusters.addworker.noWorkerSelected.error':
    '请至少选择一种硬件类型 —— CPU Node 和 GPU 厂商都不选时，不会部署任何 Worker。',
  'clusters.addworker.checkEnv': '检查环境',
  'clusters.addworker.checkEnv.cpuOnlyTips':
    '使用以下命令验证 Kubernetes 集群中至少有一个就绪节点。你正在注册仅 CPU 的集群。',
  'clusters.addworker.specifyArgs': '指定参数',
  'clusters.addworker.dtkVersion': 'DTK 版本',
  'clusters.addworker.runCommand': '运行指令',
  'clusters.addworker.specifyWorkerIP': '节点 IP',
  'clusters.addworker.detectWorkerIP': '自动检测节点 IP',
  'clusters.addworker.specifyWorkerAddress': '节点外部地址',
  'clusters.addworker.detectWorkerAddress': '节点外部地址',
  'clusters.addworker.detectWorkerAddress.tips':
    '如果未指定，则默认为节点 IP。',
  'clusters.addworker.externalIP.tips':
    '如运行在 VPC 或私有网络时，请指定 GPUStack Server 可达的节点外部地址。',
  'clusters.addworker.enterWorkerIP': '输入节点 IP',
  'clusters.addworker.enterWorkerIP.error': '请输入节点 IP',
  'clusters.addworker.enterWorkerAddress': '输入节点外部地址',
  'clusters.addworker.enterWorkerAddress.error': '请输入节点外部地址',
  'clusters.addworker.kvTransferInterface.tips':
    '适用于内置的 vLLM NIXL 和 SGLang NIXL 部署。节点有多张网卡时，请指定用于 KV 传输的网卡。',
  'clusters.addworker.findRdmaPorts': '查询 RDMA 端口',
  'clusters.addworker.rdmaPorts.tips':
    '在节点宿主机运行此命令，填写用于 KV 传输的活跃 HCA 端口。多个端口用逗号分隔。',
  'clusters.addworker.extraVolume': '额外卷挂载',
  'clusters.addworker.cacheVolume': '缓存卷挂载',
  'clusters.addworker.cacheVolume.tips':
    '如果要自定义模型缓存目录，可以指定路径进行挂载。',
  'clusters.addworker.configSummary': '配置摘要',
  'clusters.addworker.gpuVendor': 'GPU 厂商',
  'clusters.addworker.workerIP': '节点 IP',
  'clusters.addworker.workerExternalIP': '节点外部地址',
  'clusters.addworker.notSpecified': '未指定',
  'clusters.addworker.autoDetect': '自动检测',
  'clusters.addworker.extraVolume.holder':
    '例如：/data/models（路径需以 / 开头），添加多个请用逗号分隔。',
  'clusters.addworker.cacheVolume.holder':
    '例如：/data/cache（路径需以 / 开头）',
  'clusters.addworker.vendorNotes.title': '{vendor}设备注意事项',
  'clusters.addworker.amdNotes-01': `如果 <span class="bold-text">/opt/rocm</span> 目录不存在，请创建一个指向已安装 ROCm 路径的符号链接：
    <span class="bold-text">ln -s /path/to/rocm /opt/rocm</span>。`,
  'clusters.addworker.amdNotes-02': `如果主机上管理了多个 ROCm 版本，必须挂载 <span class="bold-text">/opt/rocm/lib</span>，以避免设备检测失败。`,
  'clusters.addworker.message.success_single':
    '已将 {count} 个新节点添加到集群中。',
  'clusters.addworker.message.success_multiple':
    '已将 {count} 个新节点添加到集群中。',
  'clusters.create.serverUrl': 'GPUStack Server URL',
  'clusters.create.workerConfig': '节点配置',
  'clusters.chartValues.title': 'Chart Values（YAML）',
  'clusters.chartValues.tip':
    'GPUStack Helm chart 的 values，key 就是 chart 自己的 key，原样合并到服务端派生的值之上。上面没有对应字段、但 chart 及其子 chart 提供的能力都可以在这里配置 —— 例如关掉集群已自备的组件。与 Helm 一致，list 是整体替换而非追加。',
  'clusters.chartValues.reapply.tip':
    '保存集群不会改动 Kubernetes 里的任何东西。改完需要重新走「注册集群」拿到 manifest 并再次 apply —— 集群内的 Job 会比较 manifest 要求的配置与 release 实际安装的配置，只在不同时才升级。',
  'clusters.chartValues.doc.chart': 'Chart values',
  'clusters.chartValues.doc.operator': 'Operator chart',
  'clusters.chartValues.error.invalidYaml': 'YAML 格式错误：{reason}',
  'clusters.chartValues.error.notJson':
    '{path} 的值不是字符串、数字、布尔、列表或映射 —— YAML 把它解析成了日期或二进制值，无法原样传递。加引号可以让它保持为文本。',
  'clusters.chartValues.error.unsafeInteger':
    '{path} 的整数超出了可精确表示的范围 —— 解析 YAML 时已经发生舍入，发送出去的会是另一个值。加引号可以保住原始数字。',
  'clusters.chartValues.error.notMapping':
    'Chart values 必须是 YAML 键值映射，不能是单个值或数组。',
  'clusters.edit.registration.changed.tip':
    '您已修改注册节点时生效的配置，需要在目标集群上重新运行注册命令才会生效。',
  'clusters.addworker.containerName': '节点容器名称',
  'clusters.addworker.containerName.tips': '为节点容器指定一个名称。',
  'clusters.addworker.dataVolume': 'GPUStack 数据卷',
  'clusters.addworker.dataVolume.tips': '为 GPUStack 指定数据存储路径。',
  'clusters.table.ip.internal': '内',
  'clusters.table.ip.external': '外',
  'clusters.form.serverUrl.tips':
    '如果节点无法直接访问 GPUStack Server，则指定一个可访问的外部 GPUStack Server 地址。例如：{example}',
  'clusters.form.setDefault': '设为默认',
  'clusters.form.setDefault.tips': '部署时的默认集群。',
  'clusters.addworker.noClusters': '无可用的 Docker 集群',
  'clusters.create.steps.complete.tips': '集群创建成功！',
  'clusters.create.steps.complete': '完成',
  'clusters.create.steps.configure': '配置',
  'clusters.create.dockerTips1': '接下来，为该集群添加节点。',
  'clusters.create.dockerTips2': '你也可以跳过此步骤，稍后在集群列表中添加。',
  'clusters.create.k8sTips1': '接下来，注册已有的 Kubernetes 集群。',
  'clusters.create.k8sTips2': '你也可以跳过此步骤，稍后在集群列表中进行注册。',
  'clusters.addworker.theadNotes':
    '如果 <span class="bold-text">/usr/local/PPU_SDK</span> 目录不存在，请创建一个指向已安装平头哥（T-Head）PPU SDK 路径的符号链接：<span class="bold-text">ln -s /path/to/PPU_SDK /usr/local/PPU_SDK</span>。',
  'clusters.addworker.theadNotes-02':
    '平头哥（T-Head）PPU 使用容器设备接口（CDI）进行设备注入，因此需要确保 <span class="bold-text">/var/run/cdi</span> 目录可用以生成 CDI。',
  'clusters.addworker.intelNotes':
    'Intel GPU 使用 Docker 容器设备接口（CDI）进行设备注入，请确保 Docker 已启用 CDI 且 <span class="bold-text">/var/run/cdi</span> 目录可用以生成 CDI。由于 CDI 策略对整个 Worker 生效，在混合厂商宿主机（例如 Intel + NVIDIA）上，请确保其他厂商也已生成 CDI 规范（如通过 <span class="bold-text">nvidia-ctk</span>）。',
  'clusters.addworker.denglinNotes':
    '登临 GPU 需要 <span class="bold-text">dlrt</span> 容器运行时。添加 Worker 前请先在 Docker 中注册该运行时；DLRT 会向 Worker 容器注入 DLML 和设备节点。',
  'clusters.addworker.nvidiaNotes':
    'GPUStack 内置推理后端依赖 <span class="bold-text">CUDA 12.8</span> 及以上版本，请确保 NVIDIA 驱动版本为 <span class="bold-text">570</span> 或以上。',
  'clusters.volume.title': '卷挂载',
  'clusters.volume.name': '卷名称',
  'clusters.volume.mountPath': '容器内路径',
  'clusters.volume.mountPath.format': '路径必须以 / 开头',
  'clusters.volume.readOnly': '只读',
  'clusters.volume.sourceType': '存储来源',
  'clusters.volume.sourceType.hostPath': '主机路径',
  'clusters.volume.sourceType.pvc': '存储卷声明（PVC）',
  'clusters.volume.sourceType.configMap': '配置映射（ConfigMap）',
  'clusters.volume.hostPath.path': '宿主机路径',
  'clusters.volume.hostPath.type': '路径类型',
  'clusters.volume.hostPath.type.directory': '目录',
  'clusters.volume.hostPath.type.directoryOrCreate': '目录（不存在则创建）',
  'clusters.volume.hostPath.type.file': '文件',
  'clusters.volume.hostPath.type.fileOrCreate': '文件（不存在则创建）',
  'clusters.volume.hostPath.type.socket': '套接字',
  'clusters.volume.hostPath.type.charDevice': '字符设备',
  'clusters.volume.hostPath.type.blockDevice': '块设备',
  'clusters.volume.pvc.claimName': 'PVC 名称',
  'clusters.volume.pvc.readOnly': '只读',
  'clusters.volume.configMap.name': '配置名称',
  'clusters.volume.configMap.optional': '可选',
  'clusters.volume.add': '添加卷挂载',
  'clusters.systemDefaultContainerRegistry.title': '默认容器镜像仓库',
  'clusters.systemDefaultContainerRegistry.tip':
    '用于解析该集群 GPUStack 镜像的默认镜像仓库。未设置时回退到服务端默认值。',
  'clusters.systemDefaultContainerRegistry.dockerHubUnreachable':
    '{provider} 的实例无法访问 Docker Hub，请填写镜像加速地址或私有仓库。',
  'clusters.k8sOptions.title': 'Kubernetes 部署选项',
  'clusters.imageCredentials.title': '镜像仓库凭证',
  'clusters.imageCredentials.add': '添加凭证',
  'clusters.imageCredentials.registry': '镜像仓库地址',
  'clusters.imageCredentials.username': '用户名',
  'clusters.imageCredentials.password': '密码',
  'clusters.nodeSelector.title': '节点选择器',
  'clusters.nodeSelector.tip':
    '应用到每个 worker DaemonSet 的 Pod nodeSelector，只有标签匹配的节点才会被调度运行 worker。',
  'clusters.operatorImage.title': 'Operator 镜像',
  'clusters.operatorImage.tip':
    'GPUStack Operator 容器镜像的覆盖值。留空则使用服务端默认值。',
  'clusters.namespace.title': '命名空间',
  'clusters.namespace.tip':
    '集群清单渲染所使用的 Kubernetes 命名空间。留空则使用 gpustack-system。',
  'clusters.clusterType.title': '集群类型',
  'clusters.modelService.title': '模型服务',
  'clusters.modelService.tip':
    '适用于大模型推理与 API 服务化场景，例如对外提供模型 API 与 Token 服务能力。',
  'clusters.gpuInstances.title': 'GPU 服务',
  'clusters.gpuInstances.tip':
    '适用于按需分配 GPU 计算资源的场景，例如交互式开发、训练任务或自定义运行环境。',
  'clusters.gpuInstances.staticAddress': 'GPU 服务静态访问地址',
  'clusters.gpuInstances.staticAddress.tip':
    'Operator 访问该集群 GPU 实例所使用的静态地址（例如 LoadBalancer VIP）。Operator 默认值：留空，此时访问地址由主机 IP 生成。修改后不会改写已部署实例的访问地址，仅对新建的实例生效。',
  'clusters.gpuInstances.derivedFromNode': '从节点自动推导实例类型',
  'clusters.gpuInstances.derivedFromNode.tip':
    'Operator 是否根据节点硬件自动推导实例类型（及其对应的队列）。启用：Operator 为每种节点规格自动创建实例类型。禁用：Operator 仅对齐资源规格，实例类型全部由管理员自行定义。Operator 默认值：启用。',
  'clusters.gpuInstances.mixedOnNode': '允许节点混合实例类型',
  'clusters.gpuInstances.mixedOnNode.tip':
    '同一个节点是否可以同时提供加速型和纯 CPU 实例类型。启用：节点会被归入其所能承载的每一种类型。禁用：带加速卡的节点只产生加速型实例类型，纯 CPU 节点只产生通用实例类型。Operator 默认值：启用。',
  'clusters.gpuInstances.setting.enabled': '启用',
  'clusters.gpuInstances.setting.disabled': '禁用',
  'clusters.gpuInstances.setting.unmanaged': '未托管（沿用集群自身的设置）',

  // 拓扑：这个集群的 worker 相距多远。
  // Topology: where this cluster's workers sit.
  'clusters.topology.title': '拓扑配置',
  'clusters.topology.load.failed': '拓扑信息加载失败。',
  'clusters.topology.save.failed': '保存失败。',
  'clusters.topology.preview.failed': '无法按这份映射预览。',
  'clusters.topology.preview.noWorkers': '这个集群还没有 worker。',
  'clusters.topology.preview.capacity':
    '{workers} 台 · {gpus} 卡 · 未分配 {free}',
  'clusters.topology.cluster': '集群',
  'clusters.topology.discard.ok': '放弃修改',
  'clusters.topology.field.region': '地域',
  'clusters.topology.field.zone': '可用区',
  'clusters.topology.field.room': '机房',
  'clusters.topology.field.row': '机柜列',
  'clusters.topology.field.rack': '机柜',
  'clusters.topology.field.switch': '接入交换机',
  'clusters.topology.field.acceleratorDomain': '加速器域',
  'clusters.topology.field.host': '主机',
  'clusters.topology.field.region.tips': '云地域或数据中心',
  'clusters.topology.field.zone.tips': '云可用区或机房',
  'clusters.topology.field.room.tips': '机房',
  'clusters.topology.field.row.tips': '机柜所在的列',
  'clusters.topology.field.rack.tips': '机柜',
  'clusters.topology.field.switch.tips': '手填，或由 Topograph 等工具写入',
  'clusters.topology.field.acceleratorDomain.tips': '设备未自报时手填',
  'clusters.topology.overview.workers': '{count} 台 worker',
  'clusters.topology.overview.domains': '{field} {count} 个',
  'clusters.topology.overview.unfilled': '{count} 台还没有{field}',
  'clusters.topology.previewing': '● 预览中',
  'clusters.topology.previewing.long': '● 预览中：主抽屉正按未保存的映射显示',
  'clusters.topology.view.table': '表格',
  'clusters.topology.view.tree': '树',
  'clusters.topology.search.placeholder': '搜索主机',
  'clusters.topology.columns': '列设置',
  'clusters.topology.columns.fields': '拓扑层级',
  'clusters.topology.columns.manage': '管理层级',
  'clusters.topology.columns.mapping': '管理层级',
  'clusters.topology.batch.button': '设置层级值',
  'clusters.topology.batch.title': '设置层级值',
  'clusters.topology.batch.selected': '已选 {count} 台',
  'clusters.topology.batch.field': '拓扑层级',
  'clusters.topology.batch.value': '标签值',
  'clusters.topology.batch.value.placeholder': '选择或输入标签值',
  'clusters.topology.batch.labelKey': '标签：{key}',
  'clusters.topology.batch.summary':
    '将为 {count} 台 Worker 设置{field}值：{value}',
  'clusters.topology.batch.noWritableLayers':
    '暂无可设置的层级，请先在「管理层级」中配置标签键。',
  'clusters.topology.batch.clearHint':
    '移除写入的标签后，层级可能恢复为其他候选标签或设备自报的值。',
  'clusters.topology.batch.clearSummary':
    '将从 {count} 台 Worker 移除该层级写入的标签。',
  'clusters.topology.batch.clearExisting':
    '将移除 {count} 台 Worker 的标签：{names}',
  'clusters.topology.batch.overwrite':
    '将覆盖 {count} 台 Worker 的已有值：{names}',
  'clusters.topology.batch.overwriteAuto':
    '将覆盖 {count} 台 Worker 的设备自报值',
  'clusters.topology.batch.more': '{names} 等 {count} 台',
  'clusters.topology.batch.apply': '应用到 {count} 台',
  'clusters.topology.toast.setOne': '{host} 的{field}已设为 {value}',
  'clusters.topology.toast.clearedOne': '{host} 的{field}已清除',
  'clusters.topology.toast.set': '{count} 台的{field}已设为 {value}',
  'clusters.topology.toast.cleared': '{count} 台的{field}已清除',
  'clusters.topology.toast.firstWrite': '（只影响之后的调度）',
  'clusters.topology.undo': '撤销',
  'clusters.topology.undo.done': '已撤销',
  'clusters.topology.undo.failed': '撤销失败：{reason}',
  'clusters.topology.cell.fill': '填写{field}',
  'clusters.topology.cell.unfilled': '未设置层级值',
  'clusters.topology.cell.noKeys.tips':
    '请先在「管理层级」中为该层级设置标签键。',
  'clusters.topology.cell.aria': '{field}，{state}，{host}',
  'clusters.topology.state.unfilled': '未填',
  'clusters.topology.state.discovered.aria': '{value}，设备自报',
  'clusters.topology.state.override.aria': '{value}，手填覆盖',
  'clusters.topology.state.discovered.tips':
    '设备自报（{key}）。手填会覆盖它。',
  'clusters.topology.state.override.tips':
    '手填。清除后恢复为设备自报的 {value}',
  'clusters.topology.state.user.tips': '来自标签：{key}',
  'clusters.topology.override.confirm': '这个值来自设备自报，手填会覆盖它。',
  'clusters.topology.override.ok': '覆盖',
  'clusters.topology.value.count': '{count} 台',
  'clusters.topology.value.create': '新建 “{value}”',
  'clusters.topology.value.clear': '清除',
  'clusters.topology.value.empty': '暂无可选值，请输入标签值',
  'clusters.topology.column.menu': '{field} 列菜单',
  'clusters.topology.column.fillUnfilled': '给未填的 {count} 台批量填…',
  'clusters.topology.column.fillBySwitch': '按接入交换机分批填（{count} 组）…',
  'clusters.topology.source.user': '手填',
  'clusters.topology.source.discovered': '自动',
  'clusters.topology.source.node': 'K8s 节点',
  'clusters.topology.host.online': '在线',
  'clusters.topology.host.offline': '离线',
  'clusters.topology.tree.byLayer': '按层级',
  'clusters.topology.tree.byField': '按{field}',
  'clusters.topology.tree.expandAll': '全部展开',
  'clusters.topology.tree.collapseAll': '全部折叠',
  'clusters.topology.tree.unfilled': '未设置',
  'clusters.topology.tree.unmatched.tips':
    '这些 Worker 尚未匹配到该层级的标签值。',
  'clusters.topology.tree.candidateKeys': '候选标签键（设置任一标签即可）',
  'clusters.topology.tree.more': '还有 {count} 台',
  'clusters.topology.tree.hostCapacity': '{gpus} 卡 · 未分配 {free}',
  'clusters.topology.mapping.title': '管理层级',
  'clusters.topology.mapping.intro':
    '层级值按候选标签键从 Worker 标签中读取。键的排列顺序决定优先级，优先使用第一个非空值。',
  'clusters.topology.mapping.keysPriority': '候选标签键（按优先级排序）',
  'clusters.topology.mapping.classified': '识别 {classified} / {total}',
  'clusters.topology.mapping.noKeys': '未设置标签键',
  'clusters.topology.mapping.noKeys.add': '未设置标签键（点击添加）',
  'clusters.topology.layer.builtin': '[内置]',
  'clusters.topology.layer.labelKeys': '标签键',
  'clusters.topology.layer.addKey': '添加候选键',
  'clusters.topology.layer.insert': '插入层级',
  'clusters.topology.layer.rename': '重命名',
  'clusters.topology.layer.rename.tips':
    '只改显示名称，不影响该层级的标识、标签键，以及模型里已保存的拓扑亲和性设置。留空可恢复默认名称。层级标识：',
  'clusters.topology.layer.rename.taken':
    '该名称已被同一条链上的其他层级使用。',
  'clusters.topology.layer.disable': '停用',
  'clusters.topology.layer.disabled': '（已停用）',
  'clusters.topology.layer.enable': '启用',
  'clusters.topology.layer.inUse': '该层级仍被模型使用',
  'clusters.topology.layer.inUse.tips':
    '以下模型的拓扑亲和性指向该层级，删除会使它们失去约束：{models}。请先修改这些模型。',
  'clusters.topology.layer.name': '名称',
  'clusters.topology.advanced.hostKeys': '内置，按 worker 名',
  'clusters.topology.advanced.locked':
    'GPUStack 自有键：表格里手填的值写在这里，不可删、不可移。',
  'clusters.topology.advanced.suggestions': '发现的标签键',
  'clusters.topology.advanced.suggestion':
    '{workers} 台 · {values} 个值 · 看起来像 {field}',
  'clusters.topology.advanced.discard': '放弃未保存的层级修改？',
  'clusters.topology.advanced.discard.tips':
    '本次对层级及候选标签键的修改将不会保存。',
  'clusters.topology.advanced.discard.cancel': '继续编辑',
  'clusters.topology.advanced.saved':
    '已保存，只影响之后的调度；已运行的组不会被重新放置。',
  'clusters.topology.keys.workerLabels': 'Worker 标签',
  'clusters.topology.keys.placeholder': '输入或选择标签键',
  'clusters.topology.keys.invalid':
    '不是合法的 Kubernetes 标签键（前缀 ≤ 253、名称 ≤ 63、字母数字 - _ .）',
  'clusters.topology.keys.usage': '{count} 台 worker 带这个键（{values} 个值）',
  'clusters.topology.keys.exists': '这个键已经加过了',
  'clusters.topology.custom.title': '添加层级',
  'clusters.topology.custom.insertHere': '在此插入层级',
  'clusters.topology.custom.name.placeholder': '层级名称',
  'clusters.topology.custom.name.required': '请输入名称',
  'clusters.topology.custom.name.taken': '这个名称已被占用或是保留字',
  'clusters.topology.custom.name.tips': '会出现在部署表单的档位里',
  'clusters.topology.custom.position': '放在链里的哪一层',
  'clusters.topology.custom.slot.insert': '插入到这里',
  'clusters.topology.custom.slot.placeholder': '新层级',
  'clusters.topology.custom.slot.explain':
    '一个{parent}里有多个{name}，一个{name}里有多个{child}',
  'clusters.topology.custom.slot.explain.top': '一个{name}里有多个{child}',
  'clusters.topology.custom.keys.tips':
    '自定义层级没有自有键；表格里要能手填，请把第一个键设为你打算写入的键。',
  'clusters.topology.custom.referenced':
    '不能删除「{name}」：以下模型的 KV 传输局部性引用了它',
  'clusters.table.gpuLoad': 'GPU 利用率',
  'clusters.table.vramLoad': '显存利用率',
  'clusters.table.cpuLoad': 'CPU 利用率',
  'clusters.table.ramLoad': '内存利用率',
  'clusters.load.avg': '平均值',
  'clusters.load.peak': '峰值',
  'clusters.load.onlineGpus': '在线 GPU',
  'clusters.load.liveSnapshot': '实时负载快照',
  'clusters.load.liveSnapshotHelp':
    '基于集群内在线（Ready）Worker 实时汇总的资源利用率与容量压力。',
  'clusters.load.noGpus': '当前集群无 GPU',
  'clusters.load.noReadyWorkers': '无就绪 Worker',
  'clusters.monitoring.historyHelp':
    '数据来源：Prometheus 采集的集群内授权 Worker 硬件监控样本。',
  'clusters.monitoring.helpValues':
    '图例右侧为末个有效采样值；— 表示无有效数据，0 为真实采得值。',
  'clusters.monitoring.helpAvgPeak':
    '均值与峰值按单卡/单节点汇总，避免平均值掩盖单点热点。',
  'clusters.monitoring.vramCapacity': '显存容量',
  'clusters.monitoring.ramCapacity': '主机内存容量',
  'clusters.monitoring.gpuUtilHelp':
    '所选时间窗内集群 GPU 的平均与单卡峰值算力利用率。',
  'clusters.monitoring.vramUtilHelp':
    '所选时间窗内集群 GPU 的平均与单卡峰值显存利用率。',
  'clusters.monitoring.vramCapacityHelp':
    '所选时间窗内集群 GPU 实际已用显存总量与物理总显存容量对比。',
  'clusters.monitoring.cpuUtilHelp':
    '集群内 Worker 的平均与单节点峰值 CPU 利用率。',
  'clusters.monitoring.ramUtilHelp':
    '集群内 Worker 的平均与单节点峰值内存利用率。',
  'clusters.monitoring.ramCapacityHelp':
    '集群内 Worker 实际已用内存总量与物理总内存容量对比。',
  'clusters.monitoring.gpuSectionHelp':
    '集群级 GPU 算力与显存趋势，同时展示均值与峰值以避免掩盖单卡热点。',
  'clusters.monitoring.hostSectionHelp':
    '集群级主机 CPU 与内存趋势，同时展示均值与峰值以避免掩盖单节点热点。',
  'clusters.monitoring.loadError': '监控数据加载失败。'
};
