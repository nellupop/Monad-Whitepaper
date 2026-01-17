import axios from 'axios';
import { env } from '../env';

export const api = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true
});

export function setAuthToken(token: string | null) {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
}
