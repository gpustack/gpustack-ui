import { MODEL_PROXY, OPENAI_COMPATIBLE } from '../apis';
import { fomatNodeJsParams, formatCurlArgs, formatPyParams } from './utils';

export const generateLLmCurlCode = ({
  api: url,
  modelProxy,
  routeID,
  parameters
}: Record<string, any>) => {
  const host = window.location.origin;
  const api = modelProxy ? `${MODEL_PROXY}/${routeID}/\${YOUR_API_PATH}` : url;

  // ========================= Curl =========================
  const curlCode = `
curl ${host}${api} \\
-H "Content-Type: application/json" \\
-H "Authorization: Bearer $\{YOUR_GPUSTACK_API_KEY}" \\
${formatCurlArgs(parameters, false)}`.trim();

  return curlCode;
};

export const generateLLMCode = ({
  api: url,
  parameters
}: Record<string, any>) => {
  const host = window.location.origin;
  const hasTools =
    Array.isArray(parameters?.tools) && parameters.tools.length > 0;

  // ========================= Curl =========================
  const curlCode = generateLLmCurlCode({ api: url, parameters });

  // ========================= Python =========================
  const pythonOutputLine = hasTools
    ? 'print(response.choices[0].message.tool_calls or response.choices[0].message.content)'
    : 'print(response.choices[0].message.content)';

  const pythonCode = `
from openai import OpenAI\n
client = OpenAI(
  base_url="${host}/${OPENAI_COMPATIBLE}", 
  api_key="YOUR_GPUSTACK_API_KEY"
)

response = client.chat.completions.create(\n${formatPyParams({ ...parameters })})\n
${pythonOutputLine}`.trim();

  // ========================= Node.js =========================
  const params = fomatNodeJsParams({
    ...parameters
  });

  const nodeOutputLine = hasTools
    ? 'console.log(response.choices[0].message.tool_calls || response.choices[0].message.content);'
    : 'console.log(response.choices[0].message.content);';

  const nodeJsCode = `
const OpenAI = require("openai");

const openai = new OpenAI({
  "apiKey": "YOUR_GPUSTACK_API_KEY",
  "baseURL": "${host}/${OPENAI_COMPATIBLE}"
});

async function main() {
  const params = ${params}; 
  const response = await openai.chat.completions.create(params);
  ${nodeOutputLine}
}
main();`.trim();

  return {
    curlCode,
    pythonCode,
    nodeJsCode
  };
};
