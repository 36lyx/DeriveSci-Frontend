// src/stores/modules/auth.ts
import { defineStore } from 'pinia'
import axios from 'axios'

import { request, refreshAccessToken } from '@/api'
import type { User } from '@/api/types'

const ACCESS_TOKEN_KEY = 'derivesci_access_token'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: null as string | null,
    userInfo: null as User | null,
    isLoggedIn: false,
    initialized: false,
  }),

  getters: {
    isAdmin(state): boolean {
      return state.userInfo?.isAdmin ?? false
    },
  },

  actions: {
    setAuth(token: string, user: User) {
      this.setAccessToken(token)
      this.userInfo = user
      this.isLoggedIn = true
    },
    setAccessToken(token: string | null) {
      this.token = token
      if (token) localStorage.setItem(ACCESS_TOKEN_KEY, token)
      else localStorage.removeItem(ACCESS_TOKEN_KEY)
    },
    async initialize() {
      if (this.initialized) return

      try {
        const savedToken = localStorage.getItem(ACCESS_TOKEN_KEY)
        if (savedToken) this.setAccessToken(savedToken)

        if (!this.token) {
          const newToken = await refreshAccessToken()
          if (!newToken) {
            this.clear()
            return
          }
        }

        await this.fetchCurrentUser()
      } catch {
        try {
          const newToken = await refreshAccessToken()
          if (!newToken) {
            this.clear()
            return
          }
          await this.fetchCurrentUser()
        } catch {
          this.clear()
        }
      } finally {
        this.initialized = true
      }
    },
    async fetchCurrentUser() {
      const meResponse = await request.get('/auth/me')
      this.userInfo = meResponse.data
      this.isLoggedIn = true
    },
    async logout() {
      try {
        await axios.post(
          '/api/auth/logout',
          {},
          { headers: { Authorization: `Bearer ${this.token}` }, withCredentials: true },
        )
      } finally {
        this.clear()
      }
    },
    async unregister() {
      try {
        await axios.post(
          '/api/auth/unregister',
          {},
          { headers: { Authorization: `Bearer ${this.token}` }, withCredentials: true },
        )
      } finally {
        this.clear()
      }
    },
    clear() {
      this.setAccessToken(null)
      this.userInfo = null
      this.isLoggedIn = false
    },
  },
})
