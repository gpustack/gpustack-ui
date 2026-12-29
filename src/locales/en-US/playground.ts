export default {
  'playground.video.extraParams': 'Custom parameters (JSON)',
  'playground.video.extraParams.tips':
    'Add model-specific parameters as a JSON object. You can leave this field empty.',
  'playground.video.extraParams.invalid':
    'Enter a valid JSON object or leave this field empty.',
  'playground.video.extraParams.conflict':
    'These parameters are controlled by the form: {keys}.',
  'playground.video.cancelGeneration': 'Cancel generation',
  'playground.video.clearRecord': 'Clear local video record',
  'playground.video.clearTitle': 'Clear the local video record?',
  'playground.video.clearConfirm':
    'The saved video ID and parameters will be removed from this browser. The current task and preview will stay on this page.',
  'playground.video.cacheUnavailable':
    'The browser could not access the saved video record.',
  'playground.video.task.t2va': 'Text to video',
  'playground.video.task.fl2va': 'First/last frame to video',
  'playground.video.task.ref2va': 'Reference to video',
  'playground.video.tasks.preview': 'Video preview',
  'playground.video.tasks.playbackError':
    'Your browser could not play this video.',
  'playground.video.loading': 'Loading video…',
  'playground.video.tasks.status.queued': 'Queued',
  'playground.video.tasks.status.in_progress': 'Generating',
  'playground.video.tasks.status.completed': 'Completed',
  'playground.video.tasks.status.failed': 'Failed',
  'playground.video.tasks.status.cancelled': 'Cancelled',
  'playground.video.tasks.status.expired': 'Expired',

  'playground.params.aspectRatio': 'Aspect ratio',
  'playground.params.modelDefault': 'Model default',
  'playground.image.compare.invalidParameters':
    'Check these parameters: {fields}.',
  'playground.image.compare.applyFailed':
    'Could not apply parameters to these models: {models}.',
  'playground.system.tips': 'Type system instructions here',
  'playground.title': 'Playground',
  'playground.system': 'System',
  'playground.systemMessage': 'System instructions',
  'playground.user': 'User',
  'playground.assistant': 'Assistant',
  'playground.newMessage': 'New Message',
  'playground.viewcode': 'View Code',
  'playground.model': 'Model',
  'playground.parameters': 'Parameters',
  'playground.viewcode.info':
    'You can use the following code to start integrating your current prompt and settings into your application.',
  'playground.completion': 'Completion',
  'playground.prompt': 'Prompt',
  'playground.timeToFirstToken': 'Time to first token',
  'playground.timePerOutputToken': 'Time per output token',
  'playground.tokenusage': 'Token Usage',
  'models.openinplayground': 'Open in Playground',
  'playground.tokenoutput': 'Output',
  'playground.cachehitrate': 'Cache Hit Rate',
  'playground.cached': 'Cached',
  'playground.cachewrite': 'Cache Write',
  'playground.params.temperature.tips':
    'Controls randomness: Lowering results in less random completions. As the temperature approaches zero, the model will become deterministic and repetitive.',
  'playground.params.maxtokens.tips':
    "The maximum number of tokens to generate. The total length of input tokens and generated tokens is limited by the model's context length.",
  'playground.params.topp.tips':
    'Controls diversity via nucleus sampling: 0.5 means half of all likelihood-weighted options are considered.',
  'playground.params.seed.tips':
    'If specified, our system will make a best effort to sample deterministically, such that repeated requests with the same seed and parameters should return the same result.',
  'playground.params.stop.tips':
    'A stop sequence is a predefined or user-specified text string that signals the AI to stop generating further tokens when these sequences appear.',
  'playground.viewcode.tips':
    'Your API Key can be found {here}.You should use environment variables or a secret management tool to expose your key to your applications.',
  'playground.viewcode.here': 'here',
  'playground.delete.img': 'Delete Image',
  'playground.img.upload': 'Upload Image',
  'playground.img.upload.success': 'Upload Success',
  'playground.img.upload.error': 'Upload Error',
  'playground.toolbar.clearmsg': 'Clear Messages',
  'playground.toolbar.autoplay': 'Autoplay',
  'playground.toolbar.prompts': 'Prompts',
  'playground.toolbar.compare2Model': '2-Model Comparison',
  'playground.toolbar.compare3Model': '3-Model Comparison',
  'playground.toolbar.compare4Model': '4-Model Comparison',
  'playground.toolbar.compare6Model': '6-Model Comparison',
  'playground.input.holder': 'Type <kbd>/</kbd> to input message',
  'playground.input.prompt.holder': 'Type <kbd>/</kbd> to input prompt',
  'playground.input.keyword.holder': 'Type <kbd>/</kbd> to input your query',
  'playground.input.text.holder': 'Type <kbd>/</kbd> to input text',
  'playground.compare.apply': 'Apply',
  'playground.compare.applytoall': 'Apply to all models',
  'playground.model.noavailable': 'No available models',
  'playground.model.noavailable.tips':
    'Please deploy a model first, and it should not be an embedding-only model.',
  'playground.params.counts': 'Counts',
  'playground.params.quality': 'Quality',
  'playground.params.style': 'Style',
  'playground.params.size': 'Size',
  'playground.params.voice': 'Voice',
  'playground.params.format': 'Format',
  'playground.params.speed': 'Speed',
  'playground.params.language': 'Language',
  'playground.params.width': 'Width',
  'playground.params.height': 'Height',
  'playground.params.custom': 'Custom',
  'playground.params.empty.tips': 'Generated images will appear here.',
  'playground.video.empty.tips': 'Generated video will appear here.',
  'playground.video.generating': 'Generating…',
  'playground.video.taskUnsupported':
    'This deployment has no task supported by this playground. Check the model partition or use the API for reference-based generation.',
  'playground.video.firstFrame': 'First frame',
  'playground.video.lastFrame': 'Last frame',
  'playground.video.media.uploadImage': 'Upload an image',
  'playground.video.keyframes.required':
    'Provide a first frame, a last frame, or both.',
  'playground.video.references': 'Reference media',
  'playground.video.references.required':
    'Provide a reference URL or upload a file.',
  'playground.video.references.visualRequired':
    'Provide at least one reference image or video.',
  'playground.video.media.image': 'Image',
  'playground.video.media.video': 'Video',
  'playground.video.media.audio': 'Audio',
  'playground.video.media.url': 'Enter an HTTP(S) URL',
  'playground.video.media.invalid': 'Enter a valid HTTP or HTTPS URL.',
  'playground.video.media.formats': '{formats}; up to {size} MiB per file.',
  'playground.params.refImage': 'Reference image',
  'playground.params.refImage.tips':
    'Enter an image URL or upload a PNG or JPEG.',
  'playground.params.refImage.invalid':
    'Enter a valid HTTP or HTTPS image URL.',
  'playground.params.standard': 'Standard',
  'playground.params.hd': 'HD',
  'playground.params.style.vivid': 'Vivid',
  'playground.params.style.natural': 'Natural',
  'playground.embedding.documents': 'Documents',
  'playground.embedding.addtext': 'Add Document',
  'playground.embedding.inputyourtext': 'Input text or add images',
  'playground.embedding.output': 'Output',
  'playground.embedding.chart': 'Chart',
  'playground.rerank.query': 'Query',
  'playground.rerank.rank': 'Rank',
  'playground.rerank.score': 'Score',
  'playground.rerank.query.holder': 'Input your query',
  'playground.rerank.topN.placeholder': 'Leave empty to return all',
  'playground.rerank.topN.tips':
    'The maximum number of most relevant documents to return. Leave empty to return all documents.',
  'playground.image.prompt': 'Text Prompt',
  'playground.audio.textinput': 'Text Input',
  'playground.audio.texttospeech': 'Text to Speech',
  'playground.audio.speechtotext': 'Speech to Text',
  'playground.audio.texttospeech.tips': 'Generated speech will appear here',
  'playground.audio.speechtotext.tips':
    'Upload an audio file or start recording',
  'playground.audio.enablemic':
    "Enable microphone access in your browser's settings.",
  'playground.audio.enablemic.doc': 'Refer to this link',
  'playground.audio.startrecord': 'Start Recording',
  'playground.audio.stoprecord': 'Stop Recording',
  'playground.audio.generating.tips': 'Generated text will appear here.',
  'playground.audio.uploadfile.tips':
    'Upload an audio file, supported formats: {formats}.',
  'playground.input.multiplePaste': 'Batch Input Mode',
  'playground.input.multiplePaste.tips':
    'When enabled, pasted multi-line text will be automatically split by newline into separate entries in the form.',
  'playground.audio.button.generate': 'Generate Text Content',
  'playground.multiple.on': 'Enable',
  'playground.multiple.off': 'Disable',
  'playground.image.params.sampler': 'Sample Method',
  'playground.image.params.schedule': 'Schedule Method',
  'playground.image.params.samplerSteps': 'Sampling Steps',
  'playground.image.params.seed': 'Seed',
  'playground.image.params.randomseed': 'Random Seed',
  'playground.image.params.negativePrompt': 'Negative Prompt',
  'playground.image.params.cfgScale': 'Scale Factor',
  'playground.image.params.custom': 'Advanced',
  'playground.image.params.custom.tips': 'API Style',
  'playground.image.params.openai': 'OpenAI Compatible',
  'playground.embedding.handler.tips': 'Resize Height',
  'playground.embedding.pcatips1':
    'PCA (Principal Component Analysis) is used to reduce the dimensionality of embedding vectors, making them easier to visualize.',
  'playground.embedding.pcatips2':
    'In the chart, the distance between points indicates the similarity between the corresponding documents. Closer points mean higher similarity.',
  'playground.audio.button.play': 'Play',
  'playground.audio.button.download': 'Download',
  'playground.audio.button.stop': 'Stop',
  'playground.image.prompt.random': 'Random Prompt',
  'playground.audio.button.fast': 'Speed Up',
  'playground.audio.button.slow': 'Slow Down',
  'playground.audio.generating': 'Generating',
  'playgorund.audio.voice.error':
    'Voices are unavailable. The model may still be initializing. Please refresh after a brief wait.',
  'playground.params.size.description':
    'The maximum size of the generated image is controlled by the deployment parameters of the model. <a href="https://github.com/gpustack/llama-box" target="_blank">Refer to this link</a>',
  'playground.documents.verify.embedding': 'Add at least two documents.',
  'playground.documents.verify.rerank': 'The documents cannot be empty.',
  'playground.image.guidance.tip':
    'Guidance scale, affecting the quality and diversity of the image.',
  'playground.image.cfg_scale.tip':
    "Classifier-free guidance scale, affecting the image's adherence to the prompt.",
  'playground.image.strength.tip':
    'The higher the value, the greater the modification to the original image.',
  'playground.image.edit.tips': 'Click or drag image to this area to upload',
  'playground.image.saveMask': 'Save Mask',
  'playground.image.negativeMask': 'Invert Mask',
  'playground.image.brushSize': 'Brush Size',
  'playground.image.download': 'Download Image',
  'playground.image.generate': 'Generate',
  'playground.image.edit': 'Edit',
  'playground.image.fitview': 'Fit View',
  'playground.chat.aithought': 'CoT',
  'playground.chat.thinking': 'Thinking...',
  'playground.image.mask.uploaded': 'Mask Uploaded',
  'playground.image.mask.upload':
    'Upload Mask: No additional drawing allowed after upload.',
  'playground.params.frequency_penalty.tips': `Number between -2.0 and 2.0. Positive values penalize new tokens based on their existing frequency in the text so far, decreasing the model's likelihood to repeat the same line verbatim.`,
  'playground.params.presence_penalty.tips': `Number between -2.0 and 2.0. Positive values penalize new tokens based on whether they appear in the text so far, increasing the model's likelihood to talk about new topics.`,
  'playground.image.origin': 'Original',
  'playground.image.mask': 'Mask',
  'playground.image.negativeMask.tips':
    '1. After selection, no further masking can be drawn; therefore, you should draw the mask first and then check the option.\n 2. Once a mask image is uploaded, no further masks can be generated.',
  'playground.model.noavailable.tips2':
    'If the expected model isn’t showing up, make sure it’s running and correctly categorized. If the category is incorrect, you can manually adjust it in the model’s settings.',
  'playground.rerank.query.validate': 'The query is required.',
  'playground.image.generate.error':
    'Something went wrong. The image could not be generated.',
  'playground.uploadfile.sizeError':
    'File size exceeds the limit. Maximum allowed: {size}.',
  'playground.uploadImage.url.invalid':
    'Please enter a direct image URL (e.g. https://.../image.png). Press ESC to cancel.',
  'playground.uploadImage.url.holder': 'Enter an image URL',
  'playground.uploadImage.url.button': 'Add Image from URL',
  'playground.params.duration': 'Duration (seconds)',
  'playground.params.resolution': 'Resolution',
  'playground.params.taskType': 'Task Type',
  'playground.params.instructions': 'Instructions',
  'playground.params.instructions.tips': 'Voice style/emotion instructions',
  'playground.params.maxTokens': 'Max New Tokens',
  'playground.params.refAudio': 'Reference Audio',
  'playground.params.refAudio.tips':
    'Enter a reference audio URL, or upload an audio file.',
  'playground.params.refAudio.text':
    'Transcript of Reference Audio (for ICL mode)',
  'playground.params.refAudio.vectorMode':
    'Use Speaker Embedding Only (no ICL)',
  'playground.params.streamMode': 'Enable Streaming',
  'playground.speech.rules.refAudio':
    'Either the reference audio transcript or speaker embedding must be set.',
  'playground.decision.state': 'State',
  'playground.decision.state.tooltip':
    'Plain text, or a JSON object/array (e.g. chat messages) describing the situation the decision is made against.',
  'playground.decision.state.invalidJson': 'Invalid JSON: {message}',
  'playground.decision.state.required': 'The state is required.',
  'playground.decision.run.noModel': 'Select a model to run.',
  'playground.decision.run': 'Run decision',
  'playground.decision.run.scope':
    'Run with the current state and all questions.',
  'playground.decision.answers.expand': 'Expand answers',
  'playground.decision.answers.collapse': 'Collapse answers',
  'playground.decision.answers.resize': 'Resize the answers panel',
  'playground.decision.answers.resize.tooltip':
    'Drag or use arrow keys to resize.',
  'playground.decision.questions': 'Questions',
  'playground.decision.questions.type.choice': 'Choice',
  'playground.decision.questions.type.score': 'Score',
  'playground.decision.questions.type.noul': 'Yes/No',
  'playground.decision.questions.format': 'Format',
  'playground.decision.questions.invalidJson': 'Invalid JSON: {message}',
  'playground.decision.questions.notObject': 'Questions must be a JSON object.',
  'playground.decision.answers': 'Answers',
  'playground.decision.answers.placeholder': 'Run to see the decision results.',
  'playground.decision.answers.empty': 'The response contained no answers.',
  'playground.decision.answer.choice': 'Choice',
  'playground.decision.answer.score': 'Score',
  'playground.decision.answer.confidence': 'Confidence',
  'playground.decision.images.upload': 'Image',
  'playground.decision.images.copyPlaceholder': 'Copy placeholder',
  'playground.decision.images.notReferenced': 'Not referenced',
  'playground.decision.assets': 'Assets',
  'playground.decision.assets.tooltip':
    'Images sent as the assets map. Reference one by its placeholder (e.g. img-1) inside any string of the state or the questions (instructions, criteria).',
  'playground.decision.assets.empty':
    'No assets. Upload an image to reference it as img-N.',
  'playground.decision.assets.deletedStillReferenced':
    'Removed from Assets, but the questions still reference {placeholders}. Adjust the questions as needed.',
  'playground.decision.error.incompatibleImageParam':
    'This inference engine does not accept the "{field}" image parameter. Remove the uploaded image(s) to retry, or verify the image input format supported by this engine.',
  'playground.decision.error.incompatibleImageInput':
    'This inference engine does not support the image input format sent by this request. Remove the uploaded image(s) to retry, or verify the image input format supported by this engine.',
  'playground.tool': 'Tool',
  'playground.tools.title': 'Tools',
  'playground.tools.tips':
    'Toggle function calling and add OpenAI-compatible function schemas. Built-in example functions (calculator, get_weather, get_current_time) run automatically; other functions pause for mock output.',
  'playground.tools.examples': 'Examples',
  'playground.tools.definition': 'Definition',
  'playground.tools.tag.builtin': 'Built-in',
  'playground.tools.tag.custom': 'Custom',
  'playground.tools.modal.addTitle': 'Add Function',
  'playground.tools.modal.editTitle': 'Edit Function',
  'playground.tools.modal.customHint':
    "Define an OpenAI function schema ('{' name, description, parameters '}') or pick an example.",
  'playground.tools.error.empty': 'Tool definition JSON cannot be empty.',
  'playground.tools.error.invalidJson': 'Invalid JSON: {message}',
  'playground.tools.error.mustBeObject':
    'Tool definition must be a JSON object.',
  'playground.tools.error.invalidType': 'Tool "type" must be "function".',
  'playground.tools.error.missingFunction':
    'Tool definition must include a "function" object.',
  'playground.tools.error.invalidName':
    'Function "name" is required and may only contain letters, digits, underscores, and hyphens (max 64 chars).',
  'playground.tools.error.duplicateName':
    'A tool named "{name}" already exists.',
  'playground.tools.error.invalidParameters':
    'Function "parameters" must be a JSON Schema object.',
  'playground.tools.error.invalidDescription':
    'Function "description" must be a string.',
  'playground.tools.error.invalidStrict':
    'Function "strict" must be a boolean.',
  'playground.tools.error.schemaMustBeObject': '{field} must be an object.',
  'playground.tools.error.schemaMustBeObjectType': '{field} must be "object".',
  'playground.tools.error.schemaInvalidType':
    '{field} must be a valid JSON Schema type (string, number, integer, boolean, object, array, null) or an array of those types.',
  'playground.tools.error.schemaMustBeString': '{field} must be a string.',
  'playground.tools.error.schemaMustBeBoolean': '{field} must be a boolean.',
  'playground.tools.error.schemaMustBeNumber': '{field} must be a number.',
  'playground.tools.error.schemaMustBePositiveNumber':
    '{field} must be a positive number.',
  'playground.tools.error.schemaMustBeNonNegativeInteger':
    '{field} must be a non-negative integer.',
  'playground.tools.error.schemaMustBeStringArray':
    '{field} must be an array of strings.',
  'playground.tools.error.schemaMustBeNonEmptyArray':
    '{field} must be a non-empty array.',
  'playground.tools.error.schemaMustBeSchemaArray':
    '{field} must be a non-empty array of schema objects.',
  'playground.tools.error.schemaInvalidItems':
    '{field} must be a schema object or an array of schema objects.',
  'playground.tools.error.schemaInvalidAdditionalProperties':
    '{field} must be a boolean or a schema object.',
  'playground.tools.error.schemaTooDeep':
    '{field} exceeds the maximum nesting depth.',
  'playground.tools.error.emptyMockOutput': 'Mock tool output cannot be empty.',
  'playground.tools.status.calling': 'Calling...',
  'playground.tools.status.completed': 'Completed',
  'playground.tools.status.error': 'Error',
  'playground.tools.status.awaiting': 'Awaiting Output',
  'playground.tools.arguments': 'Arguments',
  'playground.tools.result': 'Result',
  'playground.tools.mockOutput': 'Mock Tool Output',
  'playground.tools.mockOutput.hint':
    'Provide a mock JSON or text return value to continue',
  'playground.tools.submitOutput': 'Submit Tool Output'
};
