import { create } from 'zustand'

type Page = 'dashboard' | 'video-detail' | 'settings' | 'download' | 'produced'

interface NavigationState {
  currentPage: Page
  selectedVideoId: string | null
  navigateTo: (page: Page, videoId?: string) => void
  goBack: () => void
}

export const useNavigationStore = create<NavigationState>((set) => ({
  currentPage: 'dashboard',
  selectedVideoId: null,
  navigateTo: (page, videoId) =>
    set({ currentPage: page, selectedVideoId: videoId ?? null }),
  goBack: () => set({ currentPage: 'dashboard', selectedVideoId: null }),
}))
