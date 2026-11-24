export default {
  'models.recipe.title': 'Recipe',
  'models.recipe.identifying': 'Identifying the recipe...',
  'models.recipe.none': 'No recipe found for this model',
  'models.recipe.search': 'Search recipes',
  'models.recipe.backend': 'Inference Backend',
  'models.recipe.noVariants':
    "No configuration was written for this model's checkpoint.",
  'models.recipe.fit.matched': 'Matches the cluster',
  'models.recipe.fit.matched.tips':
    'Deployable, and the cluster has the hardware this configuration declares.',
  'models.recipe.fit.compatible': 'Deployable',
  'models.recipe.fit.compatible.tips':
    'Deployable, on hardware this configuration does not declare.',
  'models.recipe.fit.incompatible': 'Not deployable',
  'models.recipe.fit.incompatible.tips': 'Cannot be deployed on this cluster.',
  'models.recipe.verification.upstream-verified': 'Verified upstream',
  'models.recipe.verification.upstream-supported': 'Supported upstream',
  'models.recipe.verification.upstream-provided': 'Provided upstream',
  'models.recipe.verification.gpustack-verified': 'Verified by GPUStack',
  'models.recipe.features': 'Features',
  'models.recipe.notes': 'Notes',
  'models.recipe.apply': 'Apply',
  'models.recipe.from': 'From {source}',
  'models.recipe.evaluating': 'Checking against the cluster...',
  'models.recipe.gpus': '{label} × {count}',
  'models.recipe.verification.custom-provided': 'From a custom catalog',
  'models.recipe.anyHardware': 'Any hardware',
  'models.recipe.hardware': 'Hardware',
  'models.recipe.checkpoint': 'Variant',
  'models.recipe.strategy': 'Strategy',
  'models.recipe.advanced': 'Advanced',
  'models.recipe.advanced.tips': 'Performance tuning',
  'models.recipe.advanced.batchedTokens':
    'Tunable batch budget; 8192 is a common sweet spot',
  'models.recipe.advanced.numSeqs':
    'Max concurrent sequences per batch; lower for latency, higher for throughput',
  'models.recipe.advanced.memoryUtilization':
    'Push KV cache further; use with caution on shared GPUs',
  'models.recipe.advanced.modelLen':
    'Auto-size the context window to what the KV cache can hold',
  'models.recipe.preview.empty': 'No extra parameters',
  'models.recipe.preview.router': 'managed by GPUStack',
  'models.recipe.orientation.latency': 'Latency oriented',
  'models.recipe.orientation.throughput': 'Throughput oriented',
  'models.recipe.orientation.balanced': 'Balanced',
  'models.recipe.orientation.production': 'Production oriented',
  'models.recipe.none.manual':
    'No recipe for this model. Configure the deployment below.',
  'models.recipe.anyCard': 'Any GPU',
  'models.recipe.needsVendor': 'Needs {vendor} GPUs; this cluster has none.',
  'models.recipe.none.fit': 'No recipe fits this cluster',
  'models.recipe.needsModelScope':
    'Downloads {repos}, which ModelScope has no copy of.',
  'models.recipe.needsMemory':
    'Needs about {required} GB of GPU memory; the largest worker has {available} GB.',
  'models.recipe.needsVersion':
    'Needs {backend} {version}; no version on this cluster satisfies it.',
  'models.recipe.needsAnyVersion':
    'Needs a {backend} version this cluster does not have.',
  'models.recipe.offHardware':
    'No worker has {hardware}; untested on this cluster.',
  'models.recipe.gpusOnWorkers': '{workers} workers × {label} × {count}',
  'models.recipe.needsWorkers':
    'Spans {required} workers; this cluster has {available} with these GPUs.',
  'models.recipe.needsGpusOnWorker':
    'Needs {gpus} of these GPUs on one worker; no worker in this cluster has that many.',
  'models.recipe.needsGpusOnWorkers':
    'Needs {gpus} of these GPUs on each of {required} workers; this cluster has {available} such workers.',
  'models.recipe.needsMemoryWorkers':
    'Needs about {required} GB of GPU memory; the {workers} largest workers have {available} GB.',
  'models.recipe.offHardwareWorkers':
    'Fewer than {workers} workers have {hardware}; untested on this cluster.'
};
