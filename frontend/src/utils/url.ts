import { env } from '../env';

export function resolveBackendUrl(url: string) {
  if (!url) return url;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;

  if (env.apiUrl.startsWith('http://') || env.apiUrl.startsWith('https://')) {
    return `${env.apiUrl}${url}`;
  }

  return url;
}
