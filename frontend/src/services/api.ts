import axios from 'axios'

const API_BASE_URL = '/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 300000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Agent API
export const agentAPI = {
  list: () => api.get('/agents/'),
  get: (id: string) => api.get(`/agents/${id}`),
  create: (data: any) => api.post('/agents/', data),
  update: (id: string, data: any) => api.put(`/agents/${id}`, data),
  delete: (id: string) => api.delete(`/agents/${id}`),
  execute: (id: string, query: string) => api.post(`/agents/${id}/execute`, { query }),
  getProviders: () => api.get('/agents/providers'),
}

// Workflow API
export const workflowAPI = {
  list: () => api.get('/workflows'),
  get: (id: string) => api.get(`/workflows/${id}`),
  create: (data: any) => api.post('/workflows', data),
  update: (id: string, data: any) => api.put(`/workflows/${id}`, data),
  delete: (id: string) => api.delete(`/workflows/${id}`),
  run: (id: string, query: string) => api.post(`/workflows/${id}/run`, { query }),
  getExecutions: () => api.get('/workflows/executions'),
  getExecution: (id: string) => api.get(`/workflows/executions/${id}`),
}

export default api
