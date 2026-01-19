import { create } from 'zustand'
import { userStateService, StoredCar, StoredUserState } from '../services/userStateService'

interface UserStoreState {
  email: string | null
  isLoggedIn: boolean
  car: StoredCar | null
}

interface UserStoreActions {
  login: (email: string) => void
  logout: () => void
  setCar: (car: StoredCar) => void
  hydrate: () => void
}

type UserStore = UserStoreState & UserStoreActions

const getInitialState = (): UserStoreState => {
  if (typeof window === 'undefined') {
    return {
      email: null,
      isLoggedIn: false,
      car: null,
    }
  }

  const stored = userStateService.load()
  if (!stored) {
    return {
      email: null,
      isLoggedIn: false,
      car: null,
    }
  }

  return {
    email: stored.email,
    isLoggedIn: stored.isLoggedIn,
    car: stored.car ?? null,
  }
}

export const useUserStore = create<UserStore>((set, get) => ({
  ...getInitialState(),

  login: (email: string) => {
    const nextState: StoredUserState = {
      email,
      isLoggedIn: true,
      car: get().car ?? undefined,
    }
    userStateService.save(nextState)
    set({
      email,
      isLoggedIn: true,
    })
  },

  logout: () => {
    userStateService.clear()
    set({
      email: null,
      isLoggedIn: false,
      car: null,
    })
  },

  setCar: (car: StoredCar) => {
    const current = get()
    const nextState: StoredUserState = {
      email: current.email ?? '',
      isLoggedIn: current.isLoggedIn,
      car,
    }
    userStateService.save(nextState)
    set({ car })
  },

  hydrate: () => {
    const stored = userStateService.load()
    if (!stored) return
    set({
      email: stored.email,
      isLoggedIn: stored.isLoggedIn,
      car: stored.car ?? null,
    })
  },
}))

