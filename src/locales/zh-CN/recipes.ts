export default {
  'models.recipe.contribute.action': '贡献社区配方',
  'models.recipe.contribute.title': '向 GPUStack 社区贡献配方',
  'models.recipe.contribute.export': '选中要分享的配置，点击「导出 YAML」。',
  'models.recipe.contribute.review':
    '检查文件，移除凭据、私有模型名称、本地路径和内网地址。',
  'models.recipe.contribute.paste':
    '将完整的 YAML 粘贴到 GitHub Issue 表单中，可补充硬件环境和测试结果。',
  'models.recipe.contribute.notice':
    'Issue 将公开显示。校验通过后，系统会自动创建草稿 PR，供维护者审核。',
  'models.recipe.contribute.create': '创建 GitHub Issue',
  'models.recipe.title': '配方',
  'models.recipe.identifying': '正在识别部署配方...',
  'models.recipe.waiting.model': '选择模型后查找部署配方',
  'models.recipe.waiting.path': '填写模型路径后查找部署配方',
  'models.recipe.none': '未找到该模型的部署配方',
  'models.recipe.search': '搜索部署配方',
  'models.recipe.backend': '推理后端',
  'models.recipe.noVariants': '没有为该模型权重编写的配置。',
  'models.recipe.fit.matched': '与集群吻合',
  'models.recipe.fit.matched.tips': '可部署，且集群满足该配置声明的硬件条件。',
  'models.recipe.fit.compatible': '可部署',
  'models.recipe.fit.compatible.tips':
    '可部署，但集群硬件不在该配置声明的范围内。',
  'models.recipe.fit.incompatible': '不可部署',
  'models.recipe.fit.incompatible.tips': '无法在该集群上部署。',
  'models.recipe.verification.upstream-verified': '上游已验证',
  'models.recipe.verification.upstream-supported': '上游支持',
  'models.recipe.verification.upstream-provided': '上游提供',
  'models.recipe.verification.gpustack-verified': 'GPUStack 已验证',
  'models.recipe.verification.upstream-verified.by': '{upstream} 已验证',
  'models.recipe.verification.upstream-supported.by': '{upstream} 支持',
  'models.recipe.verification.upstream-provided.by': '{upstream} 提供',
  'models.recipe.features': '功能',
  'models.recipe.notes': '注意事项',
  'models.recipe.apply': '应用',
  'models.recipe.from': '来自 {source}',
  'models.recipe.evaluating': '正在评估集群硬件...',
  'models.recipe.gpus': '{label} × {count}',
  'models.recipe.verification.custom-provided': '自定义提供',
  'models.recipe.anyHardware': '不限硬件',
  'models.recipe.hardware': '硬件',
  'models.recipe.checkpoint': '版本',
  'models.recipe.strategy': '策略',
  'models.recipe.parallel.single': '单卡',
  'models.recipe.parallel.multiStage': '多阶段部署',
  'models.recipe.parallel.tensor': '张量并行',
  'models.recipe.parallel.pipeline': '流水线并行',
  'models.recipe.parallel.data': '数据并行',
  'models.recipe.parallel.prefillContext': '预填充上下文并行',
  'models.recipe.parallel.dataAttention': '注意力数据并行',
  'models.recipe.parallel.expert': '专家并行',
  'models.recipe.advanced': '高级',
  'models.recipe.advanced.tips': '性能调优',
  'models.recipe.advanced.batchedTokens':
    '可调的批处理 token 预算，8192 是常用的平衡点',
  'models.recipe.advanced.numSeqs':
    '单批最大并发序列数；调低偏重延迟，调高偏重吞吐',
  'models.recipe.advanced.memoryUtilization':
    '给 KV cache 更多显存；共享 GPU 时慎用',
  'models.recipe.advanced.modelLen':
    '按 KV cache 可容纳的大小自动确定上下文长度',
  'models.recipe.preview.empty': '无额外参数',
  'models.recipe.preview.router': '由 GPUStack 托管',
  'models.recipe.orientation.latency': '延迟优先',
  'models.recipe.orientation.throughput': '吞吐优先',
  'models.recipe.orientation.balanced': '均衡',
  'models.recipe.orientation.production': '面向生产',
  'models.recipe.orientation.balanced.tips':
    '不确定怎么选时，可以先试均衡。它兼顾单次响应速度和同时处理的请求数。',
  'models.recipe.orientation.latency.tips':
    '适合实时聊天、代码补全等场景。用户较少时，优先让每个请求更快得到响应。',
  'models.recipe.orientation.throughput.tips':
    '适合批量处理或多人同时使用。优先提高每秒处理的总量，单个请求可能等得更久。',
  'models.recipe.orientation.production.tips':
    '适合持续高负载的在线服务。处理输入和生成回复分别使用不同的 GPU，需要为两组任务预留资源。',
  'models.recipe.orientation.standard.tips':
    '使用模型目录的默认配置，没有针对特定性能目标调优。',
  'models.recipe.none.manual': '该模型没有部署配方，请在下方手动配置。',
  'models.recipe.anyCard': '不限型号',
  'models.recipe.needsVendor': '需要 {vendor} GPU，集群中没有。',
  'models.recipe.none.fit': '没有适用于该集群的部署配方',
  'models.recipe.needsModelScope':
    '该配置启动时要下载的模型 {repos} 在 ModelScope 上没有对应。',
  'models.recipe.needsMemory':
    '此配置需要约 {required} GiB 显存。集群中单个节点最多可提供 {available} GiB 显存。',
  'models.recipe.needsVersion':
    '需要 {backend} {version}，集群中没有满足的版本。',
  'models.recipe.needsAnyVersion': '集群中没有可用的 {backend} 版本。',
  'models.recipe.offHardware':
    '集群中没有 {hardware} 的节点，部署未经该配方验证。',
  'models.recipe.gpusOnWorkers': '{workers} 个节点 × {label} × {count}',
  'models.recipe.needsWorkers':
    '需要 {required} 个节点，集群中有这类 GPU 的节点只有 {available} 个。',
  'models.recipe.needsGpusOnWorker':
    '需要单个节点上有 {gpus} 张这类 GPU，集群中没有这样的节点。',
  'models.recipe.needsGpusOnWorkers':
    '需要 {required} 个节点各有 {gpus} 张这类 GPU，集群中这样的节点只有 {available} 个。',
  'models.recipe.needsMemoryWorkers':
    '此配置需要约 {required} GiB 显存。集群中 {workers} 个节点合计最多可提供 {available} GiB 显存。',
  'models.recipe.needsMemoryForGpus':
    '此配置需要约 {required} GiB 显存。使用单个节点上的 {gpus} 张 GPU 时，集群最多可提供 {available} GiB 显存。',
  'models.recipe.needsMemoryForGpusOnWorkers':
    '此配置需要约 {required} GiB 显存。使用 {workers} 个节点、每个节点 {gpus} 张 GPU 时，集群合计最多可提供 {available} GiB 显存。',
  'models.recipe.offHardwareWorkers':
    '集群中有 {hardware} 的节点不足 {workers} 个，部署未经该配方验证。',
  'models.catalog.view.models': '模型',
  'models.catalog.view.recipes': '配方',
  'models.recipe.manage.model': '模型',
  'models.recipe.manage.modelName': '模型名称',
  'models.recipe.manage.modelNameTips':
    '输入已有模型的名称，配置会归入该模型；输入新名称则作为新模型。新模型只在配方中列出，需要在模型库中显示时，请通过模型库来源添加该模型。已包含此模型版本的模型会自动填入；结构相同的模型（如微调前的原模型）作为建议。',
  'models.recipe.manage.alike': '结构相同',
  'models.recipe.manage.localPathTips':
    '模型在 Server 或 Worker 上的目录。保存时从这里读取 config.json 识别模型，不访问模型仓库；离线环境中以本地路径部署时也能识别为该模型。',
  'models.recipe.manage.nameTaken': '该配方中已有同名配置',
  'models.recipe.manage.displayName': '显示名称',
  'models.recipe.manage.nameTips':
    '前缀由下方选择的模型版本、硬件和后端生成，后面填写名称加以区分。',
  'models.recipe.manage.namePlaceholder': '名称，如 long-context',
  'models.recipe.manage.version': '版本要求',
  'models.recipe.manage.version.any': '任意版本',
  'models.recipe.manage.version.atLeast': '不低于',
  'models.recipe.manage.version.exactly': '等于',
  'models.recipe.manage.card': '指定显卡',
  'models.recipe.manage.vendor': 'GPU 厂商',
  'models.recipe.manage.gpuModel': '显卡型号',
  'models.recipe.manage.gpuModelPlaceholder': '选择或输入 GPU 型号',
  'models.recipe.manage.gpuModelTips':
    'GPU 名称中的型号，不含厂商名。H200 也匹配 H200 NVL、H200-SXM，但不匹配 H20。',
  'models.recipe.manage.gpuCount': '每节点卡数',
  'models.recipe.manage.workerCount': '节点数',
  'models.recipe.manage.features': '默认开启的功能',
  'models.recipe.manage.pdMode': '传输方案',
  'models.recipe.manage.pdTips':
    '上面的参数和环境变量两个角色都会使用，下面各角色的参数会追加在其后。KV 连接器、端口和路由由 GPUStack 配置。',
  'models.recipe.manage.new': '添加配方',
  'models.recipe.manage.add': '为 {name} 添加配置',
  'models.recipe.manage.copy': '克隆配置',
  'models.recipe.manage.edit': '编辑配置',
  'models.recipe.manage.delete': '删除配置',
  'models.recipe.manage.delete.confirm': '确定删除配置 {name} 吗？',
  'models.recipe.manage.addAction': '添加配置',
  'models.recipe.manage.verification': '验证',
  'models.recipe.manage.sourceColumn': '来源',
  'models.recipe.manage.filter.all': '全部来源',
  'models.recipe.manage.community': '社区',
  'models.recipe.manage.source.custom': '自定义',
  'models.recipe.manage.source.gpustack-catalog': 'GPUStack 模型库',
  'models.recipe.manage.source.custom-catalog': '自定义模型库',
  'models.recipe.manage.noCard': '该配方的模型不在模型库中，无法从这里部署。',
  'models.recipe.manage.includeEnv': '带入部署环境变量',
  'models.recipe.manage.loadFailed': '加载部署配方失败。',
  'models.recipe.manage.changed': '配置已变更，请检查刷新后的列表。',
  'models.recipe.manage.platform': '所有组织',
  'models.recipe.manage.visibility':
    '此配方对 {scope} 可见。保存前请检查启动参数和环境变量中是否包含凭据。',
  'models.recipe.manage.ownRouterLeftOut':
    '部署自带的 Router（后端、镜像或启动命令）不会保存到配方：配方只把参数和环境变量加到 PD 模式由 GPUStack 运行的 Router 上。',
  'models.recipe.manage.saveFromDeployment': '保存为配方',
  'models.recipe.manage.exportTips': '勾选要导出的配置',
  'models.recipe.manage.import.tips':
    '配方文档，格式与“导出 YAML”相同。每个配置加入其模型的自定义配方；与模型已有配置同名的，会替换原配置。',
  'models.recipe.manage.import.empty': '请上传或粘贴配方文档',
  'models.recipe.manage.import.done': '已导入 {count} 个配置',
  'models.recipe.generic': '通用配方',
  'models.recipe.generic.tips':
    '适用于任何模型的配置：只设置后端、版本和参数，模型保持部署时选择的不变。',
  'models.recipe.manage.search': '搜索模型或配方',
  'models.recipe.manage.verified': '已验证',
  'models.recipe.manage.verifiedOnly': '仅已验证',
  'models.recipe.manage.anyModel': '任意模型',
  'models.recipe.manage.anyModelDeployTips':
    '此配方适用于任意模型，请先选择模型再部署。',
  'models.recipe.manage.scope.model': '指定模型',
  'models.recipe.manage.any': '任意',
  'models.recipe.manage.recipe': '配方',
  'models.recipe.title.nodes': '×{count} 节点',
  'models.recipe.builder': '配方构建器',
  'models.recipe.group.matched': '适用于当前集群',
  'models.recipe.group.others': '其他硬件',
  'models.recipe.group.showOthers': '显示其他硬件的配方（{count}）',
  'models.recipe.group.hideOthers': '隐藏其他硬件的配方',
  'models.recipe.adjusted': '{title}（已调整）',
  'models.recipe.select.placeholder': '选择部署配方'
};
