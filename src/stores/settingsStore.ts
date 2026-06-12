import { create } from 'zustand'
import type { Platform, SortOption } from '@/types/video'

interface SettingsState {
  defaultPlatform: Platform | 'all'
  defaultSort: SortOption
  setDefaultPlatform: (p: Platform | 'all') => void
  setDefaultSort: (s: SortOption) => void
}

export const useSettingsStore = create<SettingsState>((set) => ({
  defaultPlatform: 'all',
  defaultSort: 'latest',
  setDefaultPlatform: (p) => set({ defaultPlatform: p }),
  setDefaultSort: (s) => set({ defaultSort: s }),
}))
