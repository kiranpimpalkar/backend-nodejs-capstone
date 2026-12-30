import { API_BASE_URL, STORAGE_KEYS } from '../constants/appConstants';

/**
 * Custom error raised when an API request returns a non-2xx HTTP status.
 */
export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Resolves a static or uploaded asset path against the configured backend origin.
 * @param {string} imagePath
 * @returns {string}
 */
export function resolveImageUrl(imagePath) {
  if (!imagePath) {
    return `${API_BASE_URL}/images/default-item.svg`;
  }
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  return `${API_BASE_URL}${imagePath}`;
}

/**
 * Lightweight OOP HTTP client that attaches JWT Bearer tokens from localStorage
 * and handles both JSON and FormData payloads.
 */
class ApiClient {
  constructor(baseUrl = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  getStoredToken() {
    try {
      return window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    } catch {
      return null;
    }
  }

  async request(endpoint, options = {}) {
    const token = options.token ?? this.getStoredToken();
    const headers = { ...(options.headers || {}) };
    const isFormData = options.body instanceof FormData;

    if (!isFormData && options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: options.method || 'GET',
      headers,
      body: isFormData
        ? options.body
        : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
    });

    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json') ? await response.json() : null;

    if (!response.ok) {
      throw new ApiError(
        payload?.error || `Request failed with status ${response.status}`,
        response.status,
        payload?.code || 'API_ERROR'
      );
    }

    return payload;
  }

  get(endpoint, options) {
    return this.request(endpoint, { ...options, method: 'GET' });
  }

  post(endpoint, body, options) {
    return this.request(endpoint, { ...options, method: 'POST', body });
  }

  put(endpoint, body, options) {
    return this.request(endpoint, { ...options, method: 'PUT', body });
  }

  delete(endpoint, options) {
    return this.request(endpoint, { ...options, method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();
