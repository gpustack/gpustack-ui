export default {
  'backends.title': '后端',
  'backend.button.add': '添加后端',
  'backend.button.marketplace': '社区市场',
  'backend.button.browseMarketplace': '浏览社区市场',
  'backend.button.edit': '编辑后端',
  'backend.versions': '版本列表',
  'backend.defaultVersion': '默认版本',
  'backend.version': '版本',
  'backend.imageName': '镜像名称',
  'backend.runCommand': '执行命令',
  'backend.framework': '框架',
  'backend.builtin': '内置',
  'backend.custom': '自定义',
  'backend.community': '社区',
  'backend.isDefault': '默认',
  'backend.availableFrameworks': '支持框架',
  'backend.addVersion': '添加版本',
  'backend.filter.framework': '按框架筛选',
  'backend.export.yaml': '导出 YAML',
  'backend.mode.form': '表单模式',
  'backend.mode.yaml': 'YAML 模式',
  'backend.form.family': '兼容引擎',
  'backend.form.family.tips':
    '仅当此后端支持对应引擎的启动参数和分布式推理时，才选择该引擎。',
  'backend.form.healthCheckPath': '健康检查路径',
  'backend.form.defaultEntrypoint': '默认镜像入口命令',
  'backend.form.defaultExecuteCommand': '默认执行命令',
  'backend.form.defaultExecuteCommand.tips': `'{{'model_path'}}'、'{{'port'}}'、'{{'worker_ip'}}' 和 '{{'model_name'}}' 都是占位符，在部署过程中会被替换为实际的值。`,
  'backend.form.defaultBackendParameters': '默认后端参数',
  'backend.form.flagFormat': '参数格式',
  'backend.form.flagFormat.tips':
    '选项名与取值之间使用的连接格式。留空则保留每个参数原本的写法，不做统一转换。',
  'backend.form.flagFormat.space': '空格分隔 (--key value)',
  'backend.form.flagFormat.equal': '等号连接 (--key=value)',
  'backend.form.commonParameters': '常用后端参数',
  'backend.form.commonParameters.tips': '部署模型时作为后端参数候选项展示。',
  'backend.form.versionConfig': '版本配置',
  'backend.form.addParameter': '添加参数',
  'backend.form.noVersion': '未添加版本',
  'backend.noVersion': '未找到版本',
  'backend.versionInfo.autoImage': '运行时自动选择',
  'backend.version.rules.builtin': '须以 "-custom" 结尾',
  'backend.version.no.tips': '内置后端自定义版本名称必须以 "-custom" 结尾。',
  'backend.backend.rules.custom': '自定义后端名称须以 "-custom" 结尾。',
  'backend.quickConfig': '快速配置',
  'backend.version.default.not.exists': '默认版本不存在于 {versions}。',
  'backend.replaceEntrypoint': '覆盖镜像入口命令',
  'backend.entrypoint': '镜像入口命令',
  'backend.entrypoint.tips':
    '如指定，镜像中定义的 ENTRYPOINT 将被忽略，下面的命令将作为容器启动入口命令使用。',
  'backend.form.defaultEnvironment': '默认环境变量',
  'backend.recommendModels': '推荐模型',
  'backend.filter.source': '按来源筛选',
  'backend.community.title': '社区后端市场',
  'backend.form.add.hint':
    '如果需要使用内置后端（如 vLLM、SGLang、MindIE）的其他版本，请在对应后端中添加新版本，而不是添加自定义后端。',
  // Backend source configuration (built-in backend versions + community library + built-in routers)
  'backend.source.title': '后端来源',
  'backend.source.builtin.title': '内置后端',
  'backend.source.builtin.official':
    '跟随 GPUStack 发布的内置后端（vLLM、SGLang、MindIE、VoxBox）镜像版本。',
  'backend.source.community.title': '社区后端',
  'backend.source.community.official':
    '在随本版本打包的社区后端清单之上，跟随 GPUStack 发布的官方清单。',
  'backend.source.router.title': '内置 Router',
  'backend.source.router.official':
    '跟随 GPUStack 为 PD 分离部署发布的官方 vLLM Router、SGLang Router 与 MindIE-Motor 镜像版本。仅在自定义 Router 版本目录本身时才需配置自定义 URL，仅使用私有镜像仓库镜像时无需配置。',
  'backend.source.router.empty.hint':
    '填入自定义 URL 会完整替换官方 Router 版本目录。仅需从私有镜像仓库拉取时，使用镜像仓库或命名空间覆盖即可。',
  'backend.source.router.siblingHint':
    '内置后端已配置自定义 runner.py.json 地址，可填入同目录下的 Router 目录地址：{url}',
  'backend.source.router.siblingHint.fill': '填入',
  'backend.yaml.error.unquotedDate':
    '切换到表单模式时不支持未加引号的日期值。如果希望按文本保存，请使用引号包裹。',
  'backend.yaml.error.numericVersionName':
    '纯数字版本名称必须使用引号包裹（例如 "24.10"）。'
};
