// Client HTTP unique pour l'API Laravel.
const BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
const TOKEN_KEY = 'pf_token_v1';

export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const setToken = (token) => {
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.removeItem(TOKEN_KEY);
};

/**
 * @param {string} path ex: '/login'
 * @param {{method?:string, body?:object, auth?:boolean}} options
 * @returns {Promise<{ok:boolean, status:number, data:any}>}
 */
export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    return { ok: false, status: 0, data: { message: 'Serveur API indisponible (port 8000).' } };
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (response.status === 401 && auth) setToken(null);

  return { ok: response.ok, status: response.status, data };
}

export default api;
