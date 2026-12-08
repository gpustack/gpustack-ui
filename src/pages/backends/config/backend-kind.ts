export const mindieMotorBackend = 'MindIE-Motor';

export function backendDisplayName(name: string, kind?: 'engine' | 'router') {
  if (kind !== 'router') return name;
  if (name === 'sgl-router') return 'SGLang Router';
  if (name === mindieMotorBackend) return 'MindIE-Motor Coordinator';
  return name;
}
