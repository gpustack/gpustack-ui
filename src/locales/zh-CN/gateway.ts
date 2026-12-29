export default {
  'gateway.comingSoon.title': '即将推出',
  'gateway.comingSoon.subtitle': '{name}正在开发中，完成后将在此页面提供。',

  // --- Gateway > Audit: the per-request audit list ---
  'gateway.audit.filter.caller': '用户 / API 密钥',
  'gateway.audit.filter.route': '路由',
  'gateway.audit.filter.model': '模型',
  'gateway.audit.filter.provider': '服务商',
  'gateway.audit.filter.cluster': '集群',
  'gateway.audit.filter.method': '请求方法',
  'gateway.audit.filter.uri': 'URI，支持 * 和 ? 通配符',
  'gateway.audit.filter.tagValue': '值，支持 * 和 ? 通配符',
  'gateway.audit.filter.tag': '按标签筛选',
  'gateway.audit.filter.tagTruncated':
    '仅列出了范围内的部分标签，仍可输入任意值进行筛选。',
  'gateway.audit.requestId': 'Request ID',
  'gateway.audit.col.tags': '标签',
  'gateway.audit.col.request': '请求',
  'gateway.audit.col.uri': 'URI',
  'gateway.audit.col.status': '状态',
  'gateway.audit.apiKey': 'API Key：{name}',
  'gateway.audit.apiKeyDeleted': '已删除 · API Key：{name}',
  'gateway.audit.col.caller': '调用方',
  'gateway.audit.col.route': '路由',
  'gateway.audit.col.modelProvider': '模型 / 服务商',
  'gateway.audit.col.tokens': '用量',
  'gateway.audit.col.tokens.shares':
    '输入（未命中缓存）{input} · 缓存命中 {cached} · 输出 {output}',
  'gateway.audit.col.tokens.tip':
    '输入（括号内为缓存命中）/ 输出 Token，色条为三者占比。多媒体请求显示原生计量（图像张数/像素、视频条数/时长、TTS 字符数或 STT 时长）。',
  'gateway.audit.col.images.tip': '{images} 张图片 / {pixels} 像素',
  'gateway.audit.col.videos.tip': '{videos} 段视频 / {seconds} 秒',
  'gateway.audit.col.videosWithSize.tip':
    '{videos} 段视频 / {seconds} 秒 · {width}×{height}',
  'gateway.audit.col.audioSpeech.tip': 'TTS：{characters} 字符',
  'gateway.audit.col.audioTranscription.tip': 'STT：{seconds} 秒',
  'gateway.audit.col.duration': '耗时',
  'gateway.audit.col.duration.tip':
    '请求耗时 / {ttft}（首响应耗时）；第二行为 {tps}（解码速度，首 token 之后的每秒 token 数）。流式相关数值仅流式请求有。',
  'gateway.audit.col.tps': 'tokens/s',
  'gateway.audit.col.ttft.tip':
    '{ttft}：从请求进入到收到第一个响应片段的时间，仅流式请求有值。',
  'gateway.audit.col.ttft': 'TTFT',
  'gateway.audit.upstreamResponseId': '响应 ID：{id}',
  'gateway.audit.provider': '服务商：{name}',
  'gateway.audit.cluster': '集群：{name}',
  'gateway.audit.status.allOf': '全部{status}',
  'gateway.audit.status.ok': '成功',
  'gateway.audit.status.failed': '失败',
  'gateway.audit.archived': '已归档',
  'gateway.audit.link': '查看审计',

  // --- Gateway > Priority Classes: what a request priority is granted as ---
  'gateway.priorityClasses.add': '添加档位',
  'gateway.priorityClasses.edit': '编辑档位',
  'gateway.priorityClasses.delete.tips':
    '仍授予某个用户或 API 密钥的档位无法删除；请先重新分配。',
  'gateway.priorityClasses.filter.name': '按名称搜索',
  'gateway.priorityClasses.builtin': '内置',
  'gateway.priorityClasses.table.name': '档位',
  'gateway.priorityClasses.table.value': '数值',
  'gateway.priorityClasses.form.rule.name':
    '以小写字母开头，只能使用 a-z、0-9、- 或 _，至多 32 个字符。',
  'gateway.priorityClasses.form.name.placeholder': '小写字母，如 realtime',
  'gateway.priorityClasses.form.value.description':
    '取值 -100 到 100；数值越大越紧急，0 为基线。每个数值只能属于一个档位。',
  'gateway.priorityClasses.default': '默认',
  'gateway.priorityClasses.setDefault': '设为默认',
  'gateway.priorityClasses.builtin.urgent':
    '队列最前：必须优先处理的实时交互请求。只在确实需要时授予。',
  'gateway.priorityClasses.builtin.elevated':
    '高于基线：对时延敏感的在线服务。',
  'gateway.priorityClasses.builtin.baseline':
    '基线：未指定优先级的请求都在此运行，新用户默认获得。',
  'gateway.priorityClasses.builtin.deferred':
    '低于基线：可以接受排队等待的请求。'
};
