import axios from 'axios';
import { parseCookies, setCookie, destroyCookie } from 'nookies';

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL as string;
// Remove trailing slash if present to prevent double slashes in requests
const API_URL = RAW_API_URL?.endsWith('/') ? RAW_API_URL.slice(0, -1) : RAW_API_URL;

export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL as string;

export const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const cookies = parseCookies();
  const token = cookies['crm.token'];
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const setToken = (token: string) => {
  setCookie(null, 'crm.token', token, {
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });
};

export const removeToken = () => {
  destroyCookie(null, 'crm.token', { path: '/' });
};

export function getToken(): string | null {
  const cookies = parseCookies();
  return cookies['crm.token'] || null;
}
