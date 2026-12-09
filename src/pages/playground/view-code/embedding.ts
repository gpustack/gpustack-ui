import { MODEL_PROXY, OPENAI_COMPATIBLE } from '../apis';
import { sanitizeBase64ForViewCode } from '../utils/multimodal-input';
import {
  fomatNodeJsParams,
  formatCurlArgs,
  formatPyObject,
  formatPyParams
} from './utils';

export const generateEmbeddingCurlCode = ({
  api: url,
  modelProxy,
  routeID,
  parameters
}: Record<string, any>) => {
  const host = window.location.origin;
  const api = modelProxy ? `${MODEL_PROXY}/${routeID}/\${YOUR_API_PATH}` : url;
  const sanitizedParams = sanitizeBase64ForViewCode(parameters);

  // ========================= Curl =========================
  const curlCode = `
curl ${host}${api} \\
-H "Content-Type: application/json" \\
-H "Authorization: Bearer \${YOUR_GPUSTACK_API_KEY}" \\
${formatCurlArgs(sanitizedParams, false)}`.trim();

  return curlCode;
};

export const generateEmbeddingCode = ({
  api: url,
  parameters
}: Record<string, any>) => {
  const host = window.location.origin;
  const sanitizedParams = sanitizeBase64ForViewCode(parameters);
  const isMultimodal = Boolean(
    sanitizedParams?.messages ||
    (Array.isArray(sanitizedParams?.input) &&
      sanitizedParams.input.some(
        (item: any) => item && typeof item === 'object'
      ))
  );

  // ========================= Curl =========================
  const curlCode = generateEmbeddingCurlCode({
    api: url,
    parameters: sanitizedParams
  });

  // ========================= Python =========================
  // Multimodal embeddings use vLLM's `messages` extension, which is not a
  // typed argument of OpenAI's `embeddings.create`, so emit an HTTP request.
  const pythonCode = isMultimodal
    ? `
import requests

url = "${host}${url}"
headers = {
  "Content-Type": "application/json",
  "Authorization": "Bearer \${YOUR_GPUSTACK_API_KEY}"
}
data = ${formatPyObject(sanitizedParams)}

response = requests.post(url, headers=headers, json=data)
print(response.json()["data"][0]["embedding"])`.trim()
    : `
from openai import OpenAI\n
client = OpenAI(
  base_url="${host}/${OPENAI_COMPATIBLE}", 
  api_key="YOUR_GPUSTACK_API_KEY"
)

response = client.embeddings.create(\n${formatPyParams({ ...sanitizedParams })})\n
print(response.data[0].embedding)`.trim();

  // ========================= Node.js =========================
  const params = fomatNodeJsParams({
    ...sanitizedParams
  });

  const nodeJsCode = isMultimodal
    ? `
const axios = require("axios");

const url = "${host}${url}";
const headers = {
  "Content-Type": "application/json",
  "Authorization": "Bearer \${YOUR_GPUSTACK_API_KEY}"
};
const data = ${JSON.stringify(sanitizedParams, null, 2)};

axios.post(url, data, { headers }).then((response) => {
  console.log(response.data.data[0].embedding);
});`.trim()
    : `
const OpenAI = require("openai");

const openai = new OpenAI({
  "apiKey": "YOUR_GPUSTACK_API_KEY",
  "baseURL": "${host}/${OPENAI_COMPATIBLE}"
});

async function main() {
  const params = ${params}; 
  const response = await openai.embeddings.create(params);
  console.log(response.data[0].embedding);
}
main();`.trim();

  return {
    curlCode,
    pythonCode,
    nodeJsCode
  };
};
