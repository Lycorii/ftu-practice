/**
 * Resolves REST API and WebSocket endpoints for both:
 * 1. Same-origin full-stack deployments (local dev, AI Studio, Cloud Run)
 * 2. Static GitHub Pages deployments pointed at a hosted Node backend via VITE_API_BASE_URL.
 */

function normalizeBaseUrl(raw?: string): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

const CONFIGURED_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);

export function getApiBaseUrl(): string {
  return CONFIGURED_BASE_URL;
}

export function isStaticPagesWithoutBackend(): boolean {
  if (CONFIGURED_BASE_URL) return false;
  if (typeof window === 'undefined') return false;
  return window.location.hostname.endsWith('.github.io');
}

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return CONFIGURED_BASE_URL ? `${CONFIGURED_BASE_URL}${cleanPath}` : cleanPath;
}

export function getWebSocketUrl(path = '/ws'): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (CONFIGURED_BASE_URL) {
    const parsed = new URL(CONFIGURED_BASE_URL);
    const wsProtocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    const basePath = parsed.pathname.replace(/\/+$/, '');
    return `${wsProtocol}//${parsed.host}${basePath}${cleanPath}`;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${cleanPath}`;
}
