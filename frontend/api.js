/* Smart e-District API client */
(function () {
  const BASE = (window.EDISTRICT_API_BASE || 'http://127.0.0.1:8000/api/v1').replace(/\/+$/, '');
  const TOKEN_KEY = 'edistrict.auth';
  let refreshJob = null;

  class ApiError extends Error {
    constructor(message, status, data) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.data = data;
    }
  }

  function tokens() {
    const raw = sessionStorage.getItem(TOKEN_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  function storeTokens(data) {
    if (!data || typeof data.access !== 'string' || typeof data.refresh !== 'string') {
      throw new ApiError('The authentication response did not contain access and refresh tokens.', 502, data);
    }
    const previous = tokens() || {};
    sessionStorage.setItem(TOKEN_KEY, JSON.stringify({
      access: data.access,
      refresh: data.refresh,
      user: data.user || previous.user || null
    }));
  }

  function clearTokens() {
    sessionStorage.removeItem(TOKEN_KEY);
  }

  function messageFrom(data, status) {
    if (data && typeof data.detail === 'string') return data.detail;
    if (data && typeof data.message === 'string') return data.message;
    if (data && typeof data === 'object') {
      const entries = Object.entries(data).map(([field, value]) => {
        const messages = Array.isArray(value) ? value.join(', ') : String(value);
        return `${field}: ${messages}`;
      });
      if (entries.length) return entries.join('; ');
    }
    return `The server returned HTTP ${status}.`;
  }

  async function decode(response) {
    const text = await response.text();
    if (!text) return null;
    try { return JSON.parse(text); }
    catch (_) { return text; }
  }

  async function refreshTokens() {
    if (refreshJob) return refreshJob;
    const current = tokens();
    if (!current || !current.refresh) {
      clearTokens();
      throw new ApiError('Your session has expired. Please sign in again.', 401);
    }
    refreshJob = (async () => {
      let response;
      try {
        response = await fetch(`${BASE}/auth/refresh/`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
          body: JSON.stringify({refresh: current.refresh})
        });
      } catch (error) {
        throw new ApiError(`Unable to refresh your session: ${error.message}`, 0);
      }
      const data = await decode(response);
      if (!response.ok || !data || typeof data.access !== 'string') {
        clearTokens();
        throw new ApiError(messageFrom(data, response.status), response.status, data);
      }
      storeTokens({access: data.access, refresh: data.refresh || current.refresh});
      return data.access;
    })();
    try { return await refreshJob; }
    finally { refreshJob = null; }
  }

  async function request(path, options) {
    const opts = options || {};
    const headers = new Headers(opts.headers || {});
    headers.set('Accept', 'application/json');
    let body = opts.body;
    if (body !== undefined && !(body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
      body = JSON.stringify(body);
    }
    const useAuth = opts.auth !== false;
    const current = useAuth ? tokens() : null;
    if (current && current.access) headers.set('Authorization', `Bearer ${current.access}`);

    const send = async () => {
      try {
        return await fetch(`${BASE}${path}`, {
          method: opts.method || 'GET',
          headers,
          body,
          credentials: 'same-origin'
        });
      } catch (error) {
        throw new ApiError(`Cannot reach the Smart e-District API at ${BASE}: ${error.message}`, 0);
      }
    };

    let response = await send();
    if (response.status === 401 && useAuth && current && !opts.noRefresh && path !== '/auth/refresh/') {
      headers.set('Authorization', `Bearer ${await refreshTokens()}`);
      response = await send();
    }
    const data = await decode(response);
    if (!response.ok) throw new ApiError(messageFrom(data, response.status), response.status, data);
    return data;
  }

  function list(path, params) {
    const query = new URLSearchParams(params || {}).toString();
    return request(path + (query ? `?${query}` : '')).then(data => {
      if (Array.isArray(data)) return data;
      if (data && Array.isArray(data.results)) return data.results;
      throw new ApiError('The API returned an unexpected list response.', 502, data);
    });
  }

  function action(path, payload, options) {
    return request(path, {...options, method: 'POST', body: payload || {}});
  }

  async function downloadBlob(path) {
    const headers = new Headers({Accept: 'application/octet-stream'});
    const current = tokens();
    if (current && current.access) headers.set('Authorization', `Bearer ${current.access}`);
    const send = async () => {
      try {
        return await fetch(`${BASE}${path}`, {headers, credentials: 'same-origin'});
      } catch (error) {
        throw new ApiError(`Cannot reach the Smart e-District API at ${BASE}: ${error.message}`, 0);
      }
    };
    let response = await send();
    if (response.status === 401 && current) {
      headers.set('Authorization', `Bearer ${await refreshTokens()}`);
      response = await send();
    }
    if (!response.ok) throw new ApiError(messageFrom(await decode(response), response.status), response.status);
    return response.blob();
  }

  window.EdApi = {
    ApiError,
    request,
    list,
    getToken: tokens,
    getUser: () => (tokens() || {}).user || null,
    setUser: user => {
      const current = tokens();
      if (current) sessionStorage.setItem(TOKEN_KEY, JSON.stringify({...current, user}));
    },
    isSignedIn: () => !!(tokens() && tokens().access),
    register: payload => action('/auth/register/', payload, {auth: false}),
    login: async payload => {
      const data = await action('/auth/login/', payload, {auth: false, noRefresh: true});
      storeTokens(data);
      return data;
    },
    profile: () => request('/auth/me/'),
    updateProfile: payload => request('/auth/me/', {method: 'PATCH', body: payload}),
    logout: async () => {
      const current = tokens();
      try {
        if (current && current.refresh) await action('/auth/logout/', {refresh: current.refresh});
      } finally {
        clearTokens();
      }
    },
    services: params => list('/services/', params),
    serviceForm: id => list(`/services/${encodeURIComponent(id)}/form/`),
    districts: params => list('/districts/', params).then(items => {
      window.EDISTRICT_DISTRICTS = items;
      return items;
    }),
    departments: params => list('/departments/', params),
    applications: params => list('/applications/', params),
    application: id => request(`/applications/${encodeURIComponent(id)}/`),
    drafts: params => list('/applications/drafts/', params),
    createApplication: payload => action('/applications/drafts/', payload),
    saveApplication: (id, payload) => request(`/applications/${encodeURIComponent(id)}/`, {method: 'PATCH', body: payload}),
    submitApplication: id => action(`/applications/${encodeURIComponent(id)}/submit/`),
    applicationHistory: id => list(`/applications/${encodeURIComponent(id)}/history/`),
    officerApplication: id => request(`/applications/${encodeURIComponent(id)}/`),
    uploadDocument: (applicationId, fieldKey, formData) => {
      formData.append('application', applicationId);
      formData.append('field_key', fieldKey);
      return request('/documents/', {method: 'POST', body: formData});
    },
    documents: params => list('/documents/', params),
    verifyDocument: (id, payload) => action(`/documents/${encodeURIComponent(id)}/verify/`, payload),
    officerApplications: params => list('/officer/applications/', params),
    workflowAction: (id, operation, payload) => action(`/officer/applications/${encodeURIComponent(id)}/${operation}/`, payload),
    grievances: params => list('/grievances/', params),
    createGrievance: payload => action('/grievances/', payload),
    notifications: params => list('/notifications/', params),
    markNotificationRead: id => request(`/notifications/${encodeURIComponent(id)}/read/`, {method: 'POST', body: {}}),
    markAllNotificationsRead: () => request('/notifications/read-all/', {method: 'POST', body: {}}),
    adminServices: params => list('/admin/services/', params),
    createService: payload => action('/admin/services/', payload),
    updateService: (id, payload) => request(`/admin/services/${encodeURIComponent(id)}/`, {method: 'PATCH', body: payload}),
    adminServiceForm: (id, payload) => request(`/admin/services/${encodeURIComponent(id)}/form/`, {method: 'PUT', body: payload}),
    adminUsers: params => list('/admin/users/', params),
    createAdminUser: payload => action('/admin/users/', payload),
    updateAdminUser: (id, payload) => request(`/admin/users/${encodeURIComponent(id)}/`, {method: 'PATCH', body: payload}),
    adminDepartments: params => list('/admin/departments/', params),
    createDepartment: payload => action('/admin/departments/', payload),
    updateDepartment: (id, payload) => request(`/admin/departments/${encodeURIComponent(id)}/`, {method: 'PATCH', body: payload}),
    adminDistricts: params => list('/admin/districts/', params),
    createDistrict: payload => action('/admin/districts/', payload),
    updateDistrict: (id, payload) => request(`/admin/districts/${encodeURIComponent(id)}/`, {method: 'PATCH', body: payload}),
    adminSlaPolicies: params => list('/admin/sla-policies/', params),
    createSlaPolicy: payload => action('/admin/sla-policies/', payload),
    updateSlaPolicy: (id, payload) => request(`/admin/sla-policies/${encodeURIComponent(id)}/`, {method: 'PATCH', body: payload}),
    auditLogs: params => list('/audit-logs/', params),
    analytics: params => {
      const query = new URLSearchParams(params || {}).toString();
      return request('/analytics/summary/' + (query ? `?${query}` : ''));
    },
    exportAnalytics: async params => {
      const query = new URLSearchParams(params || {}).toString();
      return request(`/analytics/export.csv${query ? `?${query}` : ''}`, {headers: {Accept: 'text/csv'}});
    },
    issueCertificate: applicationId => action(`/applications/${encodeURIComponent(applicationId)}/certificate/issue/`),
    downloadDocument: id => downloadBlob(`/documents/${encodeURIComponent(id)}/download/`),
    downloadCertificate: id => downloadBlob(`/certificates/${encodeURIComponent(id)}/download/`),
    verifyCertificate: reference => request(`/certificates/verify/${encodeURIComponent(reference)}/`, {auth: false})
  };
})();
