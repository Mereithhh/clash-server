import axios from 'axios';

const http = axios.create({ baseURL: '/api', timeout: 30000 });

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.token = token;
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 || err.response?.status === 403) {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/') {
        window.location.href = '/';
      } else {
        window.dispatchEvent(new Event('pm-auth-expired'));
      }
    }
    return Promise.reject(err);
  },
);

export const api = {
  // Auth
  login: (username: string, password: string) =>
    http.post('/login', { username, password }).then((r) => r.data),
  me: () => http.get('/auth/me').then((r) => r.data),

  // Telemetry & SSE
  getOverview: () => http.get('/telemetry/overview').then((r) => r.data.data),
  getTraffic: (hours = 24) =>
    http.get('/telemetry/traffic', { params: { hours } }).then((r) => r.data.data),
  getAccessLogs: (subId?: string, limit = 100) =>
    http
      .get('/telemetry/access-logs', { params: { subId, limit } })
      .then((r) => r.data.data),

  // Hosts & Direct sing-box / Clash API
  listHosts: () => http.get('/hosts').then((r) => r.data.data),
  createHost: (dto: Record<string, unknown>) =>
    http.post('/hosts', dto).then((r) => r.data.data),
  updateHost: (id: string, dto: Record<string, unknown>) =>
    http.put(`/hosts/${id}`, dto).then((r) => r.data.data),
  deleteHost: (id: string) =>
    http.delete(`/hosts/${id}`).then((r) => r.data.data),
  probeHost: (id: string) =>
    http.post(`/hosts/${id}/probe`).then((r) => r.data.data),
  probeAllHosts: () =>
    http.post('/hosts/probe-all').then((r) => r.data.data),
  getHostProxies: (id: string) =>
    http.get(`/hosts/${id}/proxies`).then((r) => r.data.data),
  testHostProxyDelay: (id: string, proxyName: string, url?: string) =>
    http
      .get(`/hosts/${id}/proxies/${encodeURIComponent(proxyName)}/delay`, {
        params: { url },
      })
      .then((r) => r.data.data),
  selectHostProxy: (id: string, groupName: string, name: string) =>
    http
      .put(`/hosts/${id}/proxies/${encodeURIComponent(groupName)}`, { name })
      .then((r) => r.data.data),
  getHostConnections: (id: string) =>
    http.get(`/hosts/${id}/connections`).then((r) => r.data.data),
  closeHostConnection: (id: string, connId: string) =>
    http
      .delete(`/hosts/${id}/connections/${encodeURIComponent(connId)}`)
      .then((r) => r.data.data),
  reloadHostConfig: (id: string) =>
    http.post(`/hosts/${id}/reload`, {}).then((r) => r.data.data),
  generateSetupPackage: (id: string, panelBaseUrl?: string) =>
    http
      .post(`/hosts/${id}/setup-package`, { panelBaseUrl })
      .then((r) => r.data.data),
  runSshSetup: (id: string, panelBaseUrl?: string) =>
    http
      .post(`/hosts/${id}/ssh-setup`, { panelBaseUrl }, { timeout: 130000 })
      .then((r) => r.data.data),

  // Subscriptions & User Traffic Quotas
  listSubs: () => http.get('/sub/custom').then((r) => r.data.data),
  createSub: (dto: Record<string, unknown>) =>
    http.post('/sub/custom', dto).then((r) => r.data.data),
  updateSub: (id: string, dto: Record<string, unknown>) =>
    http.put(`/sub/custom/${id}`, dto).then((r) => r.data.data),
  deleteSub: (id: string) =>
    http.delete(`/sub/custom/${id}`).then((r) => r.data.data),
  updateSubQuota: (id: string, dto: Record<string, unknown>) =>
    http.put(`/sub/custom/${id}/quota`, dto).then((r) => r.data.data),
  resetSubTraffic: (id: string) =>
    http.post(`/sub/custom/${id}/reset-traffic`).then((r) => r.data.data),
  rotateSubPath: (id: string) =>
    http.post(`/sub/custom/${id}/rotate-path`).then((r) => r.data.data),
  validateSub: (pathname: string) =>
    http.post(`/sub/validate/${pathname}`).then((r) => r.data.data),

  // Config Layers & Templates
  listLayers: () => http.get('/layers').then((r) => r.data.data),
  createLayer: (dto: Record<string, unknown>) =>
    http.post('/layers', dto).then((r) => r.data.data),
  updateLayer: (id: string, dto: Record<string, unknown>) =>
    http.put(`/layers/${id}`, dto).then((r) => r.data.data),
  deleteLayer: (id: string) =>
    http.delete(`/layers/${id}`).then((r) => r.data.data),
  listTemplates: () => http.get('/template/all').then((r) => r.data.data),
  createTemplate: (dto: Record<string, unknown>) =>
    http.post('/template', dto).then((r) => r.data.data),
  updateTemplate: (id: string, dto: Record<string, unknown>) =>
    http.put(`/template/${id}`, dto).then((r) => r.data.data),
  deleteTemplate: (id: string) =>
    http.delete(`/template/${id}`).then((r) => r.data.data),
  previewTemplate: (dto: Record<string, unknown>) =>
    http.post('/template/preview', dto).then((r) => r.data.data),
  validateTemplate: (id: string) =>
    http.post(`/template/${id}/validate`).then((r) => r.data.data),
  routeTest: (body: { templateId?: string; yamlString?: string; urls: string[] }) =>
    http.post('/template/route-test', body).then((r) => r.data.data),

  // Nodes, Groups, Planes, Settings
  listNodes: () => http.get('/node').then((r) => r.data.data),
  listTags: () => http.get('/node/tag').then((r) => r.data.data),
  createNode: (dto: Record<string, unknown>) =>
    http.post('/node', dto).then((r) => r.data.data),
  updateNode: (id: string, dto: Record<string, unknown>) =>
    http.put(`/node/${id}`, dto).then((r) => r.data.data),
  deleteNode: (id: string) =>
    http.delete(`/node/${id}`).then((r) => r.data.data),
  importNodes: (content: string) =>
    http.post('/node/import', { content }).then((r) => r.data.data),
  batchNodeTags: (body: { ids: string[]; type: 'add' | 'delete'; name: string }) =>
    http.post('/node/tag/batch', body).then((r) => r.data.data),
  listGroups: () => http.get('/group').then((r) => r.data.data),
  createGroup: (dto: Record<string, unknown>) =>
    http.post('/group', dto).then((r) => r.data.data),
  updateGroup: (id: string, dto: Record<string, unknown>) =>
    http.put(`/group/${id}`, dto).then((r) => r.data.data),
  deleteGroup: (id: string) =>
    http.delete(`/group/${id}`).then((r) => r.data.data),
  listPlanes: () => http.get('/plane').then((r) => r.data.data),
  createPlane: (dto: Record<string, unknown>) =>
    http.post('/plane', dto).then((r) => r.data.data),
  updatePlane: (id: string, dto: Record<string, unknown>) =>
    http.put(`/plane/${id}`, dto).then((r) => r.data.data),
  deletePlane: (id: string) =>
    http.delete(`/plane/${id}`).then((r) => r.data.data),
  getUrlTestConfig: () =>
    http.get('/config/urlTestConfig').then((r) => r.data.data),
  updateUrlTestConfig: (dto: { interval: number; tolerance: number }) =>
    http.put('/config/urlTestConfig', dto).then((r) => r.data.data),
};
