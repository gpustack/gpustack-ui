export default {
  'models.recipe.contribute.action': 'Contribute Recipe',
  'models.recipe.contribute.title': 'Contribute a recipe to GPUStack',
  'models.recipe.contribute.export':
    'Select the configurations you want to share and click Export YAML.',
  'models.recipe.contribute.review':
    'Check the file and remove credentials, private model names, local paths and internal addresses.',
  'models.recipe.contribute.paste':
    'Paste the full YAML into the GitHub issue form. Include your hardware and test results if available.',
  'models.recipe.contribute.notice':
    'The issue is public. After validation, a draft pull request opens automatically for maintainers to review.',
  'models.recipe.contribute.create': 'Create GitHub Issue',
  'models.recipe.title': 'Recipe',
  'models.recipe.identifying': 'Identifying the recipe...',
  'models.recipe.waiting.model': 'Select a model to find its recipe',
  'models.recipe.waiting.path': 'Enter the model path to find its recipe',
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
  'models.recipe.verification.gpustack-verified': 'GPUStack verified',
  'models.recipe.verification.upstream-verified.by': '{upstream} verified',
  'models.recipe.verification.upstream-supported.by': '{upstream} supported',
  'models.recipe.verification.upstream-provided.by': '{upstream} provided',
  'models.recipe.features': 'Features',
  'models.recipe.notes': 'Notes',
  'models.recipe.apply': 'Apply',
  'models.recipe.from': 'From {source}',
  'models.recipe.evaluating': 'Checking against the cluster...',
  'models.recipe.gpus': '{label} × {count}',
  'models.recipe.verification.custom-provided': 'Custom-provided',
  'models.recipe.anyHardware': 'Any hardware',
  'models.recipe.hardware': 'Hardware',
  'models.recipe.checkpoint': 'Variant',
  'models.recipe.strategy': 'Strategy',
  'models.recipe.parallel.single': 'Single GPU',
  'models.recipe.parallel.multiStage': 'Multi-stage',
  'models.recipe.parallel.tensor': 'Tensor Parallel',
  'models.recipe.parallel.pipeline': 'Pipeline Parallel',
  'models.recipe.parallel.data': 'Data Parallel',
  'models.recipe.parallel.prefillContext': 'Prefill Context Parallel',
  'models.recipe.parallel.dataAttention': 'Data Parallel Attention',
  'models.recipe.parallel.expert': 'Expert Parallel',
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
  'models.recipe.orientation.latency': 'Latency-oriented',
  'models.recipe.orientation.throughput': 'Throughput-oriented',
  'models.recipe.orientation.balanced': 'Balanced',
  'models.recipe.orientation.production': 'Production-oriented',
  'models.recipe.orientation.balanced.tips':
    'Start here if you’re unsure. This balances response time with the number of requests the model can handle.',
  'models.recipe.orientation.latency.tips':
    'Choose this for live chat or coding assistants when a few users need quick replies.',
  'models.recipe.orientation.throughput.tips':
    'Choose this for batch jobs or many users at once. More work gets done per second, but each reply may take longer.',
  'models.recipe.orientation.production.tips':
    'For busy services with sustained traffic. Separate GPUs process prompts and generate replies, so plan for both groups.',
  'models.recipe.orientation.standard.tips':
    'Uses the model catalog’s default settings, with no specific performance target.',
  'models.recipe.none.manual':
    'No recipe for this model. Configure the deployment below.',
  'models.recipe.anyCard': 'Any GPU',
  'models.recipe.needsVendor': 'Needs {vendor} GPUs; this cluster has none.',
  'models.recipe.none.fit': 'No recipe fits this cluster',
  'models.recipe.needsModelScope':
    'Downloads {repos}, which ModelScope has no copy of.',
  'models.recipe.needsMemory':
    'This configuration needs about {required} GiB of VRAM. A single worker can provide at most {available} GiB.',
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
    'This configuration needs about {required} GiB of VRAM. Across {workers} workers, the cluster can provide at most {available} GiB in total.',
  'models.recipe.needsMemoryForGpus':
    'This configuration needs about {required} GiB of VRAM. With {gpus, plural, one {# GPU} other {# GPUs}} on one worker, the cluster can provide at most {available} GiB.',
  'models.recipe.needsMemoryForGpusOnWorkers':
    'This configuration needs about {required} GiB of VRAM. With {gpus, plural, one {# GPU} other {# GPUs}} on each of {workers} workers, the cluster can provide at most {available} GiB in total.',
  'models.recipe.offHardwareWorkers':
    'Fewer than {workers} workers have {hardware}; untested on this cluster.',
  'models.catalog.view.models': 'Models',
  'models.catalog.view.recipes': 'Recipes',
  'models.recipe.manage.model': 'Model',
  'models.recipe.manage.modelName': 'Model Name',
  'models.recipe.manage.modelNameTips':
    "Enter an existing model's name to add the configuration to it, or a new name for a new model. A new model is listed in Recipes only; to show it in the Model Catalog, add it through a Catalog Source. The model that already has this variant is filled in; models built the same way, such as the one a fine-tune was trained from, are suggested.",
  'models.recipe.manage.alike': 'Built alike',
  'models.recipe.manage.localPathTips':
    "The model's directory on the server or a worker. Its config.json is read from there instead of the hub to identify the model, so a cluster without internet access recognizes deployments from a local path as this model.",
  'models.recipe.manage.nameTaken':
    'The recipe already has a configuration with this name',
  'models.recipe.manage.displayName': 'Display name',
  'models.recipe.manage.nameTips':
    'Starts with the model variant, hardware and backend chosen below; the name you add tells it apart.',
  'models.recipe.manage.namePlaceholder': 'Name, e.g. long-context',
  'models.recipe.manage.version': 'Version requirement',
  'models.recipe.manage.version.any': 'Any version',
  'models.recipe.manage.version.atLeast': 'At least',
  'models.recipe.manage.version.exactly': 'Exactly',
  'models.recipe.manage.card': 'Specific GPU',
  'models.recipe.manage.vendor': 'GPU vendor',
  'models.recipe.manage.gpuModel': 'GPU model',
  'models.recipe.manage.gpuModelPlaceholder': 'Select or enter a GPU model',
  'models.recipe.manage.gpuModelTips':
    'The model in the GPU name, without the vendor. H200 also matches H200 NVL and H200-SXM, but not H20.',
  'models.recipe.manage.gpuCount': 'GPUs per worker',
  'models.recipe.manage.workerCount': 'Workers',
  'models.recipe.manage.features': 'Features on by default',
  'models.recipe.manage.pdFailed': 'Could not load disaggregation options.',
  'models.recipe.manage.pdMode': 'Transport',
  'models.recipe.manage.disaggregation': 'P/D and E/P/D disaggregation',
  'models.recipe.manage.readyAll': 'Require all replicas to be ready',
  'models.recipe.manage.recompute': 'Recompute on KV load failure',
  'models.recipe.manage.pdTips':
    'Engine roles use the shared settings above plus their own. Speculative decoding applies only to Prefill and Decode. Router and KV Conductor use separate settings.',
  'models.recipe.manage.new': 'Add Recipe',
  'models.recipe.manage.add': 'Add a configuration to {name}',
  'models.recipe.manage.copy': 'Clone configuration',
  'models.recipe.manage.edit': 'Edit configuration',
  'models.recipe.manage.delete': 'Delete configuration',
  'models.recipe.manage.delete.confirm': 'Delete the configuration {name}?',
  'models.recipe.manage.addAction': 'Add configuration',
  'models.recipe.manage.verification': 'Verification',
  'models.recipe.manage.sourceColumn': 'Source',
  'models.recipe.manage.filter.all': 'All sources',
  'models.recipe.manage.community': 'Community',
  'models.recipe.manage.source.custom': 'Custom',
  'models.recipe.manage.source.gpustack-catalog': 'GPUStack Catalog',
  'models.recipe.manage.source.custom-catalog': 'Custom Catalog',
  'models.recipe.manage.noCard':
    "This recipe's model is not in the catalog, so it cannot be deployed from here.",
  'models.recipe.manage.includeEnv': 'Include deployment environment variables',
  'models.recipe.manage.loadFailed': 'Could not load deployment recipes.',
  'models.recipe.manage.changed':
    'The configuration changed. Review the refreshed list.',
  'models.recipe.manage.platform': 'All organizations',
  'models.recipe.manage.visibility':
    'Visible to {scope}. Check parameters and environment variables for credentials before saving.',
  'models.recipe.manage.omittedRoleSettings':
    'Custom images, commands, mounts, placement rules and shared cache services are omitted. Check the role settings before saving.',
  'models.recipe.manage.saveFromDeployment': 'Save as Recipe',
  'models.recipe.manage.exportTips': 'Select the configurations to export',
  'models.recipe.manage.import.tips':
    "A recipe document, as Export YAML writes it. Each configuration is added to its model's custom recipe; one with the name of a configuration the model already has replaces it.",
  'models.recipe.manage.import.empty': 'Upload or paste a recipe document',
  'models.recipe.manage.import.done': 'Imported {count} configurations',
  'models.recipe.generic': 'Any model',
  'models.recipe.generic.tips':
    'Configurations written for any model: they set the backend, version and parameters, and keep the model the deployment names.',
  'models.recipe.manage.search': 'Search model or recipe',
  'models.recipe.manage.verified': 'Verified',
  'models.recipe.manage.verifiedOnly': 'Verified only',
  'models.recipe.manage.anyModel': 'Any model',
  'models.recipe.manage.anyModelDeployTips':
    'This recipe works with any model. Select a model first to deploy.',
  'models.recipe.manage.scope.model': 'Specific model',
  'models.recipe.manage.any': 'Any',
  'models.recipe.manage.recipe': 'Recipe',
  'models.recipe.title.nodes': '×{count} nodes',
  'models.recipe.builder': 'Recipe Builder',
  'models.recipe.group.matched': 'Fit this cluster',
  'models.recipe.group.others': 'Other hardware',
  'models.recipe.group.showOthers': 'Show recipes for other hardware ({count})',
  'models.recipe.group.hideOthers': 'Hide recipes for other hardware',
  'models.recipe.adjusted': '{title} (adjusted)',
  'models.recipe.select.placeholder': 'Select a recipe'
};
