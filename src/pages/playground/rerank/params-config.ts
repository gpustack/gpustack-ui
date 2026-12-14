import { ParamsSchema } from '../config/types';

export const fieldConfig: ParamsSchema[] = [
  {
    type: 'InputNumber',
    name: 'top_n',
    label: {
      text: 'Top N',
      isLocalized: false
    },
    description: {
      text: 'playground.rerank.topN.tips',
      html: false,
      isLocalized: true
    },
    placeholder: {
      text: 'playground.rerank.topN.placeholder',
      isLocalized: true
    },
    attrs: {
      min: 1,
      precision: 0,
      alwaysFocus: true
    },
    formItemAttrs: {
      // clearing InputNumber yields null; normalize to undefined so top_n is
      // omitted from the request (backends like vLLM reject explicit null)
      normalize(value: number | null | undefined) {
        return value ?? undefined;
      }
    },
    rules: [
      {
        required: false
      }
    ]
  }
];
