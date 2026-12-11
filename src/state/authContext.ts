import { createContext } from 'react'
import type { User } from '../api/types.ts'

export interface AuthState {
  user: User | null
  loading: boolean // true while we check a saved token on page load
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthState | null>(null)