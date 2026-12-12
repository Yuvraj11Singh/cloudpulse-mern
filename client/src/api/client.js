import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

let errorListener = null;

/**
 * Registers a listener notified whenever an API response error occurs.
 * @param {(errInfo: { message: string, isNetworkError: boolean, status: number | null }) => void} listener
 */
export function setApiErrorListener(listener) {
  errorListener = listener;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const isNetworkError = !error.response;
    const status = error.response?.status ?? null;
    const apiErrors = error.response?.data?.errors;
    const message = isNetworkError
      ? `Unable to reach CloudPulse API at ${API_BASE_URL}. Ensure the server is running.`
      : Array.isArray(apiErrors) && apiErrors.length > 0
        ? apiErrors.join(' • ')
        : error.response?.data?.message || error.message || 'Unexpected API error';

    if (errorListener) {
      errorListener({ message, isNetworkError, status });
    }

    const normalizedError = new Error(message);
    normalizedError.isNetworkError = isNetworkError;
    normalizedError.status = status;
    return Promise.reject(normalizedError);
  }
);

export async function fetchHealth() {
  const { data } = await apiClient.get('/health');
  return data;
}

export async function fetchServices() {
  const { data } = await apiClient.get('/services');
  return data.data || [];
}

export async function createService(payload) {
  const { data } = await apiClient.post('/services', payload);
  return data.data;
}

export async function pingService(id) {
  const { data } = await apiClient.post(`/services/${id}/ping`);
  return data;
}

export async function pingAllServices() {
  const { data } = await apiClient.post('/services/ping-all');
  return data;
}

export async function deleteService(id) {
  const { data } = await apiClient.delete(`/services/${id}`);
  return data;
}

export async function fetchIncidents() {
  const { data } = await apiClient.get('/incidents');
  return data.data || [];
}

export async function createIncident(payload) {
  const { data } = await apiClient.post('/incidents', payload);
  return data;
}

export async function updateIncidentStatus(id, status) {
  const { data } = await apiClient.patch(`/incidents/${id}/status`, { status });
  return data;
}

export async function getAgentLogs() {
  const { data } = await apiClient.get('/agent/logs');
  return data.data || [];
}

export async function runAgentAutopilot(trigger = 'autopilot') {
  const { data } = await apiClient.post('/agent/autopilot', { trigger });
  return data;
}

export async function remediateIncident(incidentId) {
  const { data } = await apiClient.post(`/agent/remediate/${incidentId}`);
  return data;
}

export default apiClient;
