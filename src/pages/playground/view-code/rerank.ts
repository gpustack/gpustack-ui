import { MODEL_PROXY } from '../apis';
import { sanitizeBase64ForViewCode } from '../utils/multimodal-input';
import { formatCurlArgs, formatPyObject } from './utils';

export const generateRerankCurlCode = ({
  api,
  modelProxy,
  routeID,
  parameters
}: Record<string, any>) => {
  const host = window.location.origin;
  const apiUrl = modelProxy
    ? `${MODEL_PROXY}/${routeID}/\${YOUR_API_PATH}`
    : api;
  const sanitizedParams = sanitizeBase64ForViewCode(parameters);

  // ========================= Curl =========================
  const curlCode = `
curl ${host}${apiUrl} \\
-H "Content-Type: application/json" \\
-H "Authorization: Bearer $\{YOUR_GPUSTACK_API_KEY}" \\
${formatCurlArgs(sanitizedParams, false)}`.trim();

  return curlCode;
};

export const generateRerankCode = ({
  api,
  parameters
}: Record<string, any>) => {
  const host = window.location.origin;
  const sanitizedParams = sanitizeBase64ForViewCode(parameters);

  // ========================= Curl =========================
  const curlCode = generateRerankCurlCode({
    api,
    parameters: sanitizedParams
  });

  // ========================= Python =========================
  const pythonCode = `
import requests\n
url="${host}${api}"
headers = {
  "Content-type": "application/json",
  "Authorization": "Bearer $\{YOUR_GPUSTACK_API_KEY}"
}
data = ${formatPyObject(sanitizedParams)}\n
response = requests.post(url, headers=headers, json=data)
print(response.json())`.trim();

  // ========================= Node.js =========================
  const nodeJsCode = `
const axios = require('axios');

const url = "${host}${api}";
const headers = {
  "Content-type": "application/json",
  "Authorization": "Bearer $\{YOUR_GPUSTACK_API_KEY}"
};
const data = ${JSON.stringify(sanitizedParams, null, 2)};

axios.post(url, data, { headers }).then((response) => {
  console.log(response.data);
});`.trim();

  return {
    curlCode,
    pythonCode,
    nodeJsCode
  };
};
