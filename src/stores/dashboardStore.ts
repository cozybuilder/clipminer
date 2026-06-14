import { create } from 'zustand'
import type { Platform, SortOption, Video, DownloadStatus } from '@/types/video'
import type { CreateVideoInput } from '@/types/electron'
import { videoService } from '@/services/videoService'

interface DashboardState {
  videos: Video[]
  isLoading: boolean
  searchQuery: string
  selectedPlatform: Platform | 'all'
  sortOption: SortOption
  setSearchQuery: (q: string) => void
  setSelectedPlatform: (p: Platform | 'all') => void
  setSortOption: (s: SortOption) => void
  loadVideos: () => Promise<void>
  toggleFavorite: (id: string) => Promise<void>
  updateVideoMemo: (id: string, memo: string) => Promise<void>
  updateVideoTags: (id: string, tags: string[]) => Promise<void>
  addVideo: (input: CreateVideoInput) => Promise<'ok' | 'duplicate'>
  deleteVideo: (id: string) => Promise<boolean>
  deleteVideos: (ids: string[]) => Promise<{ deletedCount: number; failedFiles: string[] }>
  updateDownloadStatus: (id: string, status: DownloadStatus) => Promise<void>
  updateLocalFilePath: (id: string, filePath: string) => Promise<void>
  updateProduction: (id: string, isProduced: boolean, note?: string) => Promise<void>
  /** 선택 영상 일괄 즐겨찾기 설정 (이미 해당 상태인 항목은 건너뜀) */
  bulkSetFavorite: (ids: string[], value: boolean) => Promise<void>
  /** 선택 영상 일괄 제작완료/해제 (이미 해당 상태인 항목은 건너뜀) */
  bulkSetProduced: (ids: string[], value: boolean) => Promise<void>
  filteredVideos: () => Video[]
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  videos: [],
  isLoading: false,
  searchQuery: '',
  selectedPlatform: 'all',
  sortOption: 'latest',

  setSearchQuery: (q) => set({ searchQuery: q }),
  setSelectedPlatform: (p) => set({ selectedPlatform: p }),
  setSortOption: (s) => set({ sortOption: s }),

  loadVideos: async () => {
    set({ isLoading: true })
    try {
      const videos = await videoService.list()
      set({ videos })
    } finally {
      set({ isLoading: false })
    }
  },

  toggleFavorite: async (id) => {
    // Optimistic update
    set((state) => ({
      videos: state.videos.map((v) =>
        v.id === id ? { ...v, isFavorite: !v.isFavorite } : v,
      ),
    }))
    // Sync to DB (Electron) and correct with server response
    const updated = await videoService.toggleFavorite(id)
    if (updated) {
      set((state) => ({
        videos: state.videos.map((v) => (v.id === id ? updated : v)),
      }))
    }
  },

  updateVideoMemo: async (id, memo) => {
    set((state) => ({
      videos: state.videos.map((v) => (v.id === id ? { ...v, memo } : v)),
    }))
    const updated = await videoService.updateMemo(id, memo)
    if (updated) {
      set((state) => ({
        videos: state.videos.map((v) => (v.id === id ? updated : v)),
      }))
    }
  },

  updateVideoTags: async (id, tags) => {
    set((state) => ({
      videos: state.videos.map((v) => (v.id === id ? { ...v, tags } : v)),
    }))
    const updated = await videoService.updateTags(id, tags)
    if (updated) {
      set((state) => ({
        videos: state.videos.map((v) => (v.id === id ? updated : v)),
      }))
    }
  },

  deleteVideo: async (id) => {
    const success = await videoService.deleteVideo(id)
    if (success) {
      set((state) => ({ videos: state.videos.filter((v) => v.id !== id) }))
    }
    return success
  },

  // 다중 삭제 (DB 행 + 로컬 mp4/썸네일 파일 삭제). 삭제 개수 + 실패 파일 목록 반환.
  deleteVideos: async (ids) => {
    const results = await Promise.all(ids.map((id) => videoService.deleteVideoWithFiles(id)))
    const deletedIds = new Set<string>()
    const failedFiles: string[] = []
    results.forEach((r, i) => {
      if (r.success) deletedIds.add(ids[i])
      if (r.failed?.length) failedFiles.push(...r.failed)
    })
    if (deletedIds.size > 0) {
      set((state) => ({ videos: state.videos.filter((v) => !deletedIds.has(v.id)) }))
    }
    return { deletedCount: deletedIds.size, failedFiles }
  },

  updateDownloadStatus: async (id, status) => {
    set((state) => ({
      videos: state.videos.map((v) => (v.id === id ? { ...v, downloadStatus: status } : v)),
    }))
    const updated = await videoService.updateDownloadStatus(id, status)
    if (updated) {
      set((state) => ({
        videos: state.videos.map((v) => (v.id === id ? updated : v)),
      }))
    }
  },

  updateLocalFilePath: async (id, filePath) => {
    set((state) => ({
      videos: state.videos.map((v) => (v.id === id ? { ...v, localFilePath: filePath } : v)),
    }))
    const updated = await videoService.updateLocalFilePath(id, filePath)
    if (updated) {
      set((state) => ({
        videos: state.videos.map((v) => (v.id === id ? updated : v)),
      }))
    }
  },

  updateProduction: async (id, isProduced, note) => {
    set((state) => ({
      videos: state.videos.map((v) =>
        v.id === id ? { ...v, isProduced, ...(note !== undefined ? { productionNote: note } : {}) } : v,
      ),
    }))
    const updated = await videoService.updateProduction(id, isProduced, note)
    if (updated) {
      set((state) => ({
        videos: state.videos.map((v) => (v.id === id ? updated : v)),
      }))
    }
  },

  bulkSetFavorite: async (ids, value) => {
    const { videos, toggleFavorite } = get()
    const targets = ids.filter((id) => {
      const v = videos.find((x) => x.id === id)
      return v && !!v.isFavorite !== value
    })
    for (const id of targets) await toggleFavorite(id)
  },

  bulkSetProduced: async (ids, value) => {
    const { videos, updateProduction } = get()
    const targets = ids.filter((id) => {
      const v = videos.find((x) => x.id === id)
      return v && !!v.isProduced !== value
    })
    for (const id of targets) await updateProduction(id, value)
  },

  addVideo: async (input) => {
    const result = await videoService.createVideo(input)
    if (result.error === 'duplicate') return 'duplicate'
    if (result.video) {
      set((state) => ({ videos: [result.video!, ...state.videos] }))
    }
    return 'ok'
  },

  filteredVideos: () => {
    const { videos, searchQuery, selectedPlatform, sortOption } = get()

    let result = [...videos]

    if (selectedPlatform !== 'all') {
      result = result.filter((v) => v.platform === selectedPlatform)
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.productName.toLowerCase().includes(q),
      )
    }

    result.sort((a, b) => {
      if (sortOption === 'latest') return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
      if (sortOption === 'views') return b.viewsCount - a.viewsCount
      if (sortOption === 'likes') return b.likesCount - a.likesCount
      if (sortOption === 'comments') return b.commentsCount - a.commentsCount
      return 0
    })

    return result
  },
}))
