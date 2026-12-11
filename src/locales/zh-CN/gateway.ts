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
    '输入（括号内为缓存命中）/ 输出 Token，色条为三者占比。图片请求显示生成的图片数和像素数。',
  'gateway.audit.col.images.tip': '{images} 张图片 / {pixels} 像素',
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
  'gateway.audit.link': '查看审计'
};
