import { create } from 'zustand'
import type { ProducedVideo, ProducedVideoInput } from '@/types/video'

const isElectron = typeof window !== 'undefined' && !!window.electronAPI

interface ProducedState {
  produced: ProducedVideo[]
  isLoading: boolean
  load: () => Promise<void>
  add: (input: ProducedVideoInput) => Promise<ProducedVideo | null>
  update: (id: string, input: ProducedVideoInput) => Promise<ProducedVideo | null>
  remove: (id: string) => Promise<boolean>
}

export const useProducedStore = create<ProducedState>((set) => ({
  produced: [],
  isLoading: false,

  load: async () => {
    if (!isElectron) { set({ produced: [] }); return }
    set({ isLoading: true })
    try {
      const list = await window.electronAPI!.produced.list()
      set({ produced: list })
    } finally {
      set({ isLoading: false })
    }
  },

  add: async (input) => {
    if (!isElectron) return null
    const created = await window.electronAPI!.produced.create(input)
    if (created) set((s) => ({ produced: [created, ...s.produced] }))
    return created
  },

  update: async (id, input) => {
    if (!isElectron) return null
    const updated = await window.electronAPI!.produced.update(id, input)
    if (updated) set((s) => ({ produced: s.produced.map((p) => (p.id === id ? updated : p)) }))
    return updated
  },

  remove: async (id) => {
    if (!isElectron) return false
    const r = await window.electronAPI!.produced.delete(id)
    if (r.success) set((s) => ({ produced: s.produced.filter((p) => p.id !== id) }))
    return r.success
  },
}))
