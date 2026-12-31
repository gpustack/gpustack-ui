export const mindieMotorBackend = 'MindIE-Motor';
export const sglRouterBackend = 'sgl-router';
export const sglangModelGatewayBackend = 'SGLang Model Gateway';

export function backendDisplayName(name: string, kind?: 'engine' | 'router') {
  if (kind !== 'router') return name;
  if (name === sglRouterBackend) return 'SGLang Router';
  if (name === mindieMotorBackend) return 'MindIE-Motor Coordinator';
  return name;
}
