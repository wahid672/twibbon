import { create } from 'zustand'
import { User, Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Tables } from '../lib/supabase'

interface AuthState {
  user: User | null
  session: Session | null
  profile: Tables<'profiles'> | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: any }>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>
  signOut: () => Promise<void>
  updateProfile: (updates: Partial<Tables<'profiles'>>) => Promise<{ error: any }>
  setUser: (userData: any) => void
  initialize: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  profile: null,
  loading: true,

  signIn: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (data.user && data.session) {
      set({ user: data.user, session: data.session })
      // Fetch profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single()
      
      if (profile) {
        set({ profile })
      }
    }

    return { error }
  },

  signUp: async (email: string, password: string, fullName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    })

    return { error }
  },

  signOut: async () => {
    await supabase.auth.signOut()
    set({ user: null, session: null, profile: null })
  },

  updateProfile: async (updates: Partial<Tables<'profiles'>>) => {
    const { user } = get()
    if (!user) return { error: new Error('No user logged in') }

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single()

    if (data) {
      set({ profile: data })
    }

    return { error }
  },

  setUser: (userData: any) => {
    // Set user data from custom login (like code verification)
    set({ 
      user: userData as User,
      profile: {
        id: userData.id,
        full_name: userData.full_name,
        avatar_url: userData.avatar_url,
        bio: null,
        website: null,
        location: null,
        created_at: userData.created_at,
        updated_at: userData.created_at
      } as Tables<'profiles'>
    })
  },

  initialize: async () => {
    set({ loading: true })
    
    // Get initial session
    const { data: { session } } = await supabase.auth.getSession()
    
    if (session?.user) {
      set({ user: session.user, session })
      
      // Fetch profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single()
      
      if (profile) {
        set({ profile })
      }
    }

    // Listen for auth changes
    supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        set({ user: session.user, session })
        
        // Fetch profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single()
        
        if (profile) {
          set({ profile })
        }
      } else {
        set({ user: null, session: null, profile: null })
      }
    })

    set({ loading: false })
  },
}))