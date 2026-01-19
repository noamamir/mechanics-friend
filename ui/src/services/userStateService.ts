export interface StoredCar {
  brand: string
  model: string
  year: string
  submodel?: string
  vin?: string
}

export interface StoredUserState {
  email: string
  isLoggedIn: boolean
  car?: StoredCar
}

const STORAGE_KEY = 'mechanics-friend:user-state'

export const userStateService = {
  save(state: StoredUserState) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore storage errors (private mode, etc.)
    }
  },

  load(): StoredUserState | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      return JSON.parse(raw) as StoredUserState
    } catch {
      return null
    }
  },

  clear() {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  },
}

