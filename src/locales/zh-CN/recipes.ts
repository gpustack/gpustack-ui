export default {
  'models.recipe.title': '部署配方',
  'models.recipe.identifying': '正在识别部署配方...',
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
  'models.recipe.features': '功能',
  'models.recipe.notes': '注意事项',
  'models.recipe.apply': '应用',
  'models.recipe.from': '来自 {source}',
  'models.recipe.evaluating': '正在评估集群硬件...',
  'models.recipe.gpus': '{label} × {count}',
  'models.recipe.verification.custom-provided': '自定义目录提供',
  'models.recipe.anyHardware': '不限硬件',
  'models.recipe.hardware': '硬件',
  'models.recipe.checkpoint': '版本',
  'models.recipe.strategy': '策略',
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
  'models.recipe.none.manual': '该模型没有部署配方，请在下方手动配置。',
  'models.recipe.anyCard': '不限型号',
  'models.recipe.needsVendor': '需要 {vendor} GPU，集群中没有。',
  'models.recipe.none.fit': '没有适用于该集群的部署配方',
  'models.recipe.needsModelScope':
    '该配置启动时要下载的模型 {repos} 在 ModelScope 上没有对应。',
  'models.recipe.needsMemory':
    '需要约 {required} GB 显存，集群中最大的节点只有 {available} GB。',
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
    '需要约 {required} GB 显存，集群中最大的 {workers} 个节点合计只有 {available} GB。',
  'models.recipe.offHardwareWorkers':
    '集群中有 {hardware} 的节点不足 {workers} 个，部署未经该配方验证。'
};
