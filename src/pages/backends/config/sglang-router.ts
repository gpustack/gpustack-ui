import type { RouterProgram } from './types';

export const sglangRouterFamily = 'SGLang Router';

const programLabels: Record<string, string> = {
  'sgl-router': 'sgl-router',
  'SGLang Model Gateway': 'Model Gateway'
};

export function isSGLangRouterProgram(backend: string | null | undefined) {
  return !!backend && Object.hasOwn(programLabels, backend);
}

export function sglangRouterProgramLabel(backend: string) {
  return programLabels[backend] ?? backend;
}

export function sglangRouterVersionValue(
  backend: string,
  version: string | null
) {
  return JSON.stringify([backend, version]);
}

export function sglangRouterVersionOptions(
  programs: RouterProgram[],
  compatible: readonly string[],
  selected?: { backend: string; version: string | null }
) {
  const options: { backend: string; version: string | null; value: string }[] =
    programs
      .filter((program) => compatible.includes(program.backend_name))
      .flatMap(({ backend_name: backend, versions }) =>
        versions
          .filter((version) => !version.is_deprecated)
          .map(({ version }) => ({
            backend,
            version,
            value: sglangRouterVersionValue(backend, version)
          }))
      );
  if (selected && isSGLangRouterProgram(selected.backend)) {
    const value = sglangRouterVersionValue(selected.backend, selected.version);
    if (!options.some((option) => option.value === value)) {
      options.push({ ...selected, value });
    }
  }
  return options;
}
