import { keepAliveRoutes } from './keep-alive';
import { applyRouteExtensions } from './routes.extensions';

const baseRoutes = [
  {
    name: 'dashboard',
    path: '/dashboard',
    key: 'dashboard',
    icon: 'icon-dashboard',
    selectedIcon: 'icon-dashboard-filled',
    defaultIcon: 'icon-dashboard',
    // `canSeeOrgAdmin` widens to anyone the access seam grants
    // admin-ish visibility — by default platform admin, plus
    // whatever the routes extension chooses to allow.
    access: 'canSeeOrgAdmin',
    component: './dashboard',
    routes: []
  },
  {
    name: 'playground',
    icon: 'icon-chat',
    selectedIcon: 'icon-chat-filled',
    defaultIcon: 'icon-chat',
    path: '/playground',
    key: 'playground',
    routes: [
      {
        path: '/playground',
        redirect: '/playground/chat'
      },
      {
        name: 'chat',
        title: 'Chat',
        path: '/playground/chat',
        key: 'chat',
        icon: 'icon-chat',
        selectedIcon: 'icon-chat-filled',
        defaultIcon: 'icon-chat',
        component: './playground/chat/index'
      },
      {
        name: 'embedding',
        title: 'embedding',
        path: '/playground/embedding',
        key: 'embedding',
        icon: 'icon-embedding',
        selectedIcon: 'icon-embedding-filled',
        defaultIcon: 'icon-embedding',
        component: './playground/embedding/index'
      },
      {
        name: 'rerank',
        title: 'Rerank',
        path: '/playground/rerank',
        key: 'rerank',
        icon: 'icon-reranker',
        selectedIcon: 'icon-reranker-filled',
        defaultIcon: 'icon-reranker',
        component: './playground/rerank/index'
      },
      {
        name: 'decision',
        title: 'Decision',
        path: '/playground/decision',
        key: 'decision',
        icon: 'icon-alt-route',
        selectedIcon: 'icon-alt-route',
        defaultIcon: 'icon-alt-route',
        component: './playground/decision/index'
      },
      {
        name: 'text2images',
        title: 'Text2Images',
        path: keepAliveRoutes.text2images,
        key: 'text2images',
        icon: 'icon-image1',
        selectedIcon: 'icon-image-filled',
        defaultIcon: 'icon-image1',
        component: './playground/images/index'
      },
      {
        name: 'speech',
        title: 'Speech',
        path: keepAliveRoutes.speech,
        key: 'speech',
        icon: 'icon-audio1',
        selectedIcon: 'icon-audio-filled',
        defaultIcon: 'icon-audio1',
        component: './playground/speech/index'
      },
      {
        name: 'video',
        title: 'Video',
        path: '/playground/video',
        key: 'video',
        icon: 'icon-video-outline',
        selectedIcon: 'icon-video-filled02',
        defaultIcon: 'icon-video-outline',
        component: './playground/video/index'
      }
    ]
  },
  {
    // The AI gateway: what traffic enters through (routes / providers), what
    // it carried (audit details) and what is attached to it (MCP servers,
    // plugins). Routes and providers live here rather than under Models
    // because they are gateway concerns — they decide where a request goes,
    // not what a deployment runs.
    name: 'gateway',
    path: '/gateway',
    key: 'gateway',
    icon: 'icon-captive_portal',
    selectedIcon: 'icon-captive_portal',
    defaultIcon: 'icon-captive_portal',
    // Every page in this group is a management page, so the group itself is
    // one: without this a user who can open none of its pages still sees the
    // heading in the menu, and following it only bounces them back.
    access: 'canSeeOrgAdmin',
    routes: [
      {
        path: '/gateway',
        redirect: '/gateway/routes'
      },
      {
        name: 'routes',
        path: '/gateway/routes',
        key: 'routes',
        icon: 'icon-captive_portal',
        selectedIcon: 'icon-captive_portal',
        defaultIcon: 'icon-captive_portal',
        access: 'canSeeOrgAdmin',
        component: './model-routes/index'
      },
      {
        name: 'providers',
        path: '/gateway/providers',
        key: 'modelProviders',
        icon: 'icon-extension-outline',
        selectedIcon: 'icon-extension-filled',
        defaultIcon: 'icon-extension-outline',
        access: 'canSeeOrgAdmin',
        component: './maas-provider/index'
      },
      {
        // The per-request audit list. The Usage page's Tokens tab links here
        // with its date range; the list lives under Gateway because it is a
        // gateway concern — what traffic passed through it.
        name: 'audit',
        path: '/gateway/audit',
        key: 'gatewayAudit',
        icon: 'icon-logs',
        selectedIcon: 'icon-logs',
        defaultIcon: 'icon-logs',
        // The per-request trail names an API key on every row, so it is a
        // management view; the server refuses anyone else (403).
        access: 'canSeeOrgAdmin',
        component: './gateway/audit'
      },
      {
        name: 'mcp',
        path: '/gateway/mcp',
        key: 'gatewayMcp',
        icon: 'icon-connection',
        selectedIcon: 'icon-connection',
        defaultIcon: 'icon-connection',
        access: 'canSeeOrgAdmin',
        component: './gateway/mcp'
      },
      {
        name: 'mcpDetail',
        path: '/gateway/mcp/detail',
        key: 'gatewayMcpDetail',
        access: 'canSeeOrgAdmin',
        hideInMenu: true,
        component: './gateway/mcp/detail'
      },
      {
        name: 'plugins',
        path: '/gateway/plugins',
        key: 'gatewayPlugins',
        icon: 'icon-cube',
        selectedIcon: 'icon-cube',
        defaultIcon: 'icon-cube',
        access: 'canSeeOrgAdmin',
        component: './gateway/plugins'
      }
    ]
  },
  {
    name: 'models',
    path: '/models',
    key: 'models',
    icon: 'icon-models',
    selectedIcon: 'icon-models-filled',
    defaultIcon: 'icon-models',
    routes: [
      {
        path: '/models',
        redirect: '/models/deployments'
      },
      {
        name: 'userModels',
        path: '/models/user-models',
        key: 'userModels',
        icon: 'icon-models',
        selectedIcon: 'icon-models-filled',
        defaultIcon: 'icon-models',
        component: './llmodels/user-models'
      },
      {
        name: 'userMcpServers',
        path: '/models/mcp-servers',
        key: 'userMcpServers',
        icon: 'icon-connection',
        selectedIcon: 'icon-connection',
        defaultIcon: 'icon-connection',
        component: './llmodels/user-mcp-servers'
      },
      {
        name: 'userMcpServerDetail',
        path: '/models/mcp-servers/detail',
        key: 'userMcpServerDetail',
        hideInMenu: true,
        component: './llmodels/user-mcp-servers/detail'
      },
      {
        name: 'modelCatalog',
        path: '/models/catalog',
        key: 'modelsCatalog',
        icon: 'icon-layers',
        selectedIcon: 'icon-layers-filled',
        defaultIcon: 'icon-layers',
        access: 'canSeeOrgAdmin',
        component: './llmodels/catalog'
      },
      {
        name: 'deployment',
        path: '/models/deployments',
        key: 'modelDeployments',
        icon: 'icon-rocket-launch1',
        selectedIcon: 'icon-rocket-launch-fill',
        defaultIcon: 'icon-rocket-launch1',
        access: 'canSeeOrgAdmin',
        component: './llmodels/index'
      },
      {
        name: 'deploymentDetail',
        path: '/models/deployments/detail',
        key: 'modelDeploymentDetail',
        access: 'canSeeOrgAdmin',
        hideInMenu: true,
        component: './llmodels/detail'
      },
      {
        // The page moved to the Gateway group; the old URL stays reachable.
        path: '/models/routes',
        redirect: '/gateway/routes'
      },
      {
        // The page moved to the Gateway group; the old URL stays reachable.
        // No `name` here on purpose: a named route renders a menu item, which
        // would duplicate the Providers entry under Gateway.
        path: '/models/providers',
        redirect: '/gateway/providers'
      },
      {
        name: 'benchmark',
        path: '/models/benchmark',
        key: 'benchmark',
        icon: 'icon-speed',
        selectedIcon: 'icon-speed-filled',
        defaultIcon: 'icon-speed',
        access: 'canSeeOrgAdmin',
        component: './benchmark/index'
      },
      {
        name: 'benchmarkDetail',
        path: '/models/benchmark/detail',
        key: 'benchmarkDetail',
        icon: 'icon-speed',
        selectedIcon: 'icon-speed-filled',
        defaultIcon: 'icon-speed',
        access: 'canSeeOrgAdmin',
        hideInMenu: true,
        component: './benchmark/details'
      },
      {
        name: 'backendsList',
        path: '/models/backends',
        key: 'backendsList',
        icon: 'icon-backend',
        selectedIcon: 'icon-backend-filled',
        defaultIcon: 'icon-backend',
        access: 'canSeeOrgAdmin',
        component: './backends/index'
      },
      {
        name: 'kvCache',
        path: '/models/kv-cache',
        key: 'kvCache',
        icon: 'icon-kvcache-outlined',
        selectedIcon: 'icon-kvcache-filled',
        defaultIcon: 'icon-kvcache-outlined',
        access: 'canSeeOrgAdmin',
        component: './kv-cache/index'
      },
      {
        name: 'kvCacheDetail',
        path: '/models/kv-cache/detail',
        key: 'kvCacheDetail',
        icon: 'icon-storage-outlined',
        selectedIcon: 'icon-storage-filled',
        defaultIcon: 'icon-storage-outlined',
        access: 'canSeeOrgAdmin',
        hideInMenu: true,
        component: './kv-cache/detail'
      },
      {
        name: 'modelfiles',
        path: '/models/modelfiles',
        key: 'modelfiles',
        icon: 'icon-files',
        selectedIcon: 'icon-files-filled',
        defaultIcon: 'icon-files',
        access: 'canSeeOrgAdmin',
        component: './resources/components/model-files'
      }
    ]
  },
  {
    name: 'gpuService',
    path: '/gpu-service',
    key: 'gpuService',
    icon: 'icon-cloud-outlined',
    selectedIcon: 'icon-cloud-filled',
    defaultIcon: 'icon-cloud-outlined',
    access: 'canSeeGpuService',
    routes: [
      {
        path: '/gpu-service',
        redirect: '/gpu-service/instances'
      },
      {
        name: 'instances',
        path: '/gpu-service/instances',
        key: 'gpuServiceList',
        icon: 'icon-cloud-outlined',
        selectedIcon: 'icon-cloud-filled',
        defaultIcon: 'icon-cloud-outlined',
        component: './gpu-service/instances'
      },
      {
        name: 'instanceTypes',
        path: '/gpu-service/instance-types',
        key: 'gpuServiceInstanceTypes',
        icon: 'icon-instance-type-outlined',
        access: 'canSeeOrgAdmin',
        selectedIcon: 'icon-instance-type-filled',
        defaultIcon: 'icon-instance-type-outlined',
        component: './gpu-service/instance-types'
      },
      {
        name: 'templates',
        path: '/gpu-service/templates',
        key: 'gpuServiceTemplates',
        icon: 'icon-instance-template-outlined',
        selectedIcon: 'icon-instance-template-filled',
        defaultIcon: 'icon-instance-template-outlined',
        component: './gpu-service/templates'
      },
      {
        name: 'storage',
        path: '/gpu-service/storage',
        key: 'gpuServiceStorage',
        icon: 'icon-database-outlined',
        selectedIcon: 'icon-database-filled',
        defaultIcon: 'icon-database-outlined',
        component: './gpu-service/storage'
      },
      {
        name: 'storageTypes',
        path: '/gpu-service/storage-types',
        key: 'gpuServiceStorageTypes',
        icon: 'icon-storage-outlined',
        // Storage types are tenant-scoped on the backend (Org owners
        // can create/list their own), so the menu shouldn't be
        // platform-admin-only. ``canSeeOrgAdmin`` keeps the gate at
        // "admin or current-org owner" — Org members still don't see
        // it, which matches the read/write model in the route.
        access: 'canSeeOrgAdmin',
        selectedIcon: 'icon-storage-filled',
        defaultIcon: 'icon-storage-outlined',
        component: './gpu-service/storage-types'
      },
      {
        name: 'publicKeys',
        path: '/gpu-service/public-keys',
        key: 'gpuServicePublicKeys',
        icon: 'icon-ssh-outlined',
        selectedIcon: 'icon-ssh-filled',
        defaultIcon: 'icon-ssh-outlined',
        component: './gpu-service/public-keys'
      }
    ]
  },
  {
    name: 'resources',
    path: '/resources',
    key: 'resources',
    icon: 'icon-cluster-outline',
    selectedIcon: 'icon-cluster-filled',
    defaultIcon: 'icon-cluster-outline',
    access: 'canSeeOrgAdmin',
    routes: [
      {
        path: '/resources',
        redirect: '/resources/workers'
      },
      {
        name: 'clusters',
        path: '/resources/clusters/list',
        key: 'clusters',
        icon: 'icon-cluster2-outline',
        selectedIcon: 'icon-cluster2-filled',
        defaultIcon: 'icon-cluster2-outline',
        component: './cluster-management/clusters',
        subMenu: ['/resources/clusters/create', '/resources/clusters/detail']
      },
      {
        name: 'clusterDetail',
        path: '/resources/clusters/detail',
        key: 'clusterDetail',
        access: 'canSeeOrgAdmin',
        hideInMenu: true,
        component: './cluster-management/detail'
      },
      {
        name: 'workers',
        path: '/resources/workers',
        key: 'workers',
        icon: 'icon-resources',
        selectedIcon: 'icon-resources-filled',
        defaultIcon: 'icon-resources',
        component: './resources/components/workers',
        subMenu: ['/resources/workers/detail']
      },
      {
        name: 'gpus',
        path: '/resources/gpus',
        key: 'gpus',
        icon: 'icon-gpu1',
        selectedIcon: 'icon-gpu-filled',
        defaultIcon: 'icon-gpu1',
        component: './resources/components/gpus',
        subMenu: ['/resources/gpus/detail']
      },
      {
        name: 'workerDetail',
        path: '/resources/workers/detail',
        key: 'workerDetail',
        access: 'canSeeOrgAdmin',
        hideInMenu: true,
        component: './resources/detail'
      },
      {
        name: 'gpuDetail',
        path: '/resources/gpus/detail',
        key: 'gpuDetail',
        access: 'canSeeOrgAdmin',
        hideInMenu: true,
        component: './resources/detail'
      }
    ]
  },
  {
    // Cross-resource consumption (tokens + GPU/CPU instances + storage).
    // A folder so it matches the other top-level groups; more usage views can
    // graduate in here later.
    name: 'billingAndUsage',
    path: '/usage',
    key: 'usageGroup',
    icon: 'icon-usage-outlined',
    selectedIcon: 'icon-usage-filled',
    defaultIcon: 'icon-usage-outlined',
    routes: [
      {
        path: '/usage',
        redirect: '/usage/overview'
      },
      {
        name: 'usage',
        path: '/usage/overview',
        key: 'usage',
        icon: 'icon-usage-outlined',
        selectedIcon: 'icon-usage-filled',
        defaultIcon: 'icon-usage-outlined',
        component: './usage/index'
      },
      {
        name: 'billing',
        path: '/usage/billing',
        key: 'billing',
        icon: 'icon-billing-outlined',
        selectedIcon: 'icon-billing-filled',
        defaultIcon: 'icon-billing-outlined',
        hideInMenu: process.env.ENABLE_ENTERPRISE === 'true',
        // OSS exposes the menu as a teaser for the enterprise billing
        // module. The page itself just renders an upsell notice — the real
        // billing UI lives in the enterprise plugin and shadows this route
        // via `routes.extensions.ts`.
        component: './billing'
      }
    ]
  },
  {
    name: 'accessControl',
    path: '/access-control',
    key: 'accessControl',
    icon: 'icon-shield',
    selectedIcon: 'icon-shield-filled',
    defaultIcon: 'icon-shield',
    routes: [
      {
        path: '/access-control',
        redirect: '/access-control/users'
      },
      {
        name: 'organizations',
        path: '/access-control/organizations',
        key: 'organizations',
        icon: 'icon-org-outlined',
        selectedIcon: 'icon-org-filled',
        defaultIcon: 'icon-org-outlined',
        // OSS exposes the menu to platform admins as a teaser for the
        // enterprise multi-tenancy module. The page itself just renders
        // an upsell notice — the real CRUD UI lives in the enterprise
        // plugin and shadows this route via `routes.extensions.ts`.
        access: 'canSeeAdmin',
        component: './organizations'
      },
      {
        name: 'users',
        path: '/access-control/users',
        key: 'users',
        icon: 'icon-users',
        selectedIcon: 'icon-users-filled',
        defaultIcon: 'icon-users',
        access: 'canSeeAdmin',
        component: './users'
      },
      {
        name: 'apikeys',
        path: '/access-control/api-keys',
        key: 'apikeys',
        selectedIcon: 'icon-key-filled',
        icon: 'icon-key',
        defaultIcon: 'icon-key',
        component: './api-keys'
      }
    ]
  },
  {
    name: 'apikeys',
    path: '/api-keys',
    key: 'apikeys',
    hideInMenu: true,
    selectedIcon: 'icon-key-filled',
    icon: 'icon-key',
    defaultIcon: 'icon-key',
    component: './api-keys'
  },
  {
    name: 'assistant',
    path: '/assistant',
    key: 'assistant',
    hideInMenu: true,
    component: './assistant'
  },
  {
    // The classes lived under Gateway before Settings existed; a bookmark or
    // a link in a doc still points there.
    path: '/gateway/priority-classes',
    redirect: '/settings',
    hideInMenu: true
  },
  {
    // What the platform administrator configures once for the deployment.
    // Reached from the gear in the header rather than the sidebar, and its
    // sections are tabs within the page, not child routes.
    name: 'settings',
    path: '/settings',
    key: 'settings',
    hideInMenu: true,
    access: 'canSeeAdmin',
    component: './settings'
  },
  {
    name: 'profile',
    path: '/preferences',
    key: 'preferences',
    hideInMenu: true,
    component: './profile',
    icon: 'User'
  },
  {
    name: 'login',
    path: '/login',
    key: 'login',
    layout: false,
    hideInMenu: true,
    component: './login'
  },
  {
    name: '404',
    path: '*',
    key: '404',
    hideInMenu: true,
    component: './404'
  }
];

export default applyRouteExtensions(baseRoutes);
