import axios from 'axios'
import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios'

import { useAuthStore } from '@/stores/modules/auth'

export const request: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 10000,
  withCredentials: true,
  xsrfCookieName: 'csrf_refresh_token',
  xsrfHeaderName: 'X-CSRF-TOKEN',
  headers: {
    'Content-Type': 'application/json',
  },
})

const refreshRequest: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 10000,
  withCredentials: true,
  xsrfCookieName: 'csrf_refresh_token',
  xsrfHeaderName: 'X-CSRF-TOKEN',
})

interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

let refreshPromise: Promise<string | null> | null = null

export async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = doRefreshAccessToken().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

async function doRefreshAccessToken(): Promise<string | null> {
  const authStore = useAuthStore()
  try {
    const response = await refreshRequest.post('/auth/refresh')
    const newToken = response.data.data.token
    authStore.setAccessToken(newToken)
    return newToken
  } catch {
    authStore.clear()
    return null
  }
}

request.interceptors.request.use(
  (config) => {
    const authStore = useAuthStore()
    const token = authStore.token
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error),
)

request.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const response = error.response
    const config = error.config as CustomAxiosRequestConfig | undefined
    const code = response?.data?.code
    const shouldRefresh =
      !!response &&
      response.status === 401 &&
      code === 'TOKEN_EXPIRED' &&
      !!config &&
      !config._retry

    if (!shouldRefresh) {
      return Promise.reject(
        error.response?.data || { code: 'REQUEST_FAILED', msg: 'Request failed.' },
      )
    }

    config._retry = true
    const newToken = await refreshAccessToken()
    if (!newToken) return Promise.reject({ code: 'TOKEN_EXPIRED', msg: 'Login session expired.' })
    config.headers.Authorization = `Bearer ${newToken}`
    return request(config)
  },
)

export default request
