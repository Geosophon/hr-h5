import { setupApiClient } from '@skzz/libs-base'

export default function setupService() {
  const runtimeBaseUrl = normalizeBaseUrl(window.APP_CONFIG?.baseURL ?? window.APP_CONFIG?.baseUrl)
  const envBaseUrl = normalizeBaseUrl(import.meta.env.VITE_APP_BUSI_HOST)
  const timeout = Number(import.meta.env.VITE_APP_REQUEST_TIMEOUT || 30000)
  setupApiClient({ baseURL: runtimeBaseUrl || envBaseUrl || '', timeout })
}

function normalizeBaseUrl(value?: string) {
  const normalized = value?.trim().replace(/^['"]|['"]$/g, '').trim()
  return !normalized || normalized === '{{baseUrl}}' ? '' : normalized
}
