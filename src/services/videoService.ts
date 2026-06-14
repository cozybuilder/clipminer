import type { Video, DownloadStatus } from '@/types/video'
import type { CreateVideoInput, CreateVideoResult } from '@/types/electron'
import { DUMMY_VIDEOS } from '@/constants/dummyData'

const isElectron = typeof window !== 'undefined' && !!window.electronAPI

export const videoService = {
  async list(): Promise<Video[]> {
    if (isElectron) {
      return window.electronAPI!.videos.list()
    }
    return DUMMY_VIDEOS
  },

  async get(id: string): Promise<Video | null> {
    if (isElectron) {
      return window.electronAPI!.videos.get(id)
    }
    return DUMMY_VIDEOS.find((v) => v.id === id) ?? null
  },

  async deleteVideo(id: string): Promise<boolean> {
    if (isElectron) {
      const result = await window.electronAPI!.videos.delete(id)
      return result.success
    }
    return true
  },

  /** DB 삭제 + 로컬 mp4/썸네일 파일 삭제 (실패 파일 목록 포함) */
  async deleteVideoWithFiles(id: string): Promise<{ success: boolean; deleted: string[]; failed: string[] }> {
    if (isElectron) {
      return window.electronAPI!.videos.deleteWithFiles(id)
    }
    return { success: true, deleted: [], failed: [] }
  },

  async createVideo(input: CreateVideoInput): Promise<CreateVideoResult> {
    if (isElectron) {
      return window.electronAPI!.videos.create(input)
    }
    // Browser fallback: simulate success with a fake video
    const fakeVideo: Video = {
      id: String(Date.now()),
      platform: input.platform as Video['platform'],
      videoUrl: input.video_url,
      title: input.title,
      productName: input.product_name,
      thumbnailUrl: input.thumbnail_url,
      viewsCount: input.views_count,
      likesCount: input.likes_count,
      commentsCount: input.comments_count,
      uploadedAt: input.uploaded_at,
      isFavorite: false,
      isSaved: true,
      memo: input.memo,
      tags: input.tags,
      downloadStatus: 'not_downloaded',
      localFilePath: '',
      downloadedAt: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    return { error: null, video: fakeVideo }
  },

  async toggleFavorite(id: string): Promise<Video | null> {
    if (isElectron) {
      return window.electronAPI!.videos.toggleFavorite(id)
    }
    return null
  },

  async updateMemo(id: string, memo: string): Promise<Video | null> {
    if (isElectron) {
      return window.electronAPI!.videos.updateMemo(id, memo)
    }
    return null
  },

  async updateTags(id: string, tags: string[]): Promise<Video | null> {
    if (isElectron) {
      return window.electronAPI!.videos.updateTags(id, tags)
    }
    return null
  },

  async updateDownloadStatus(id: string, status: DownloadStatus): Promise<Video | null> {
    if (isElectron) {
      return window.electronAPI!.videos.updateDownloadStatus(id, status)
    }
    return null
  },

  async updateLocalFilePath(id: string, filePath: string): Promise<Video | null> {
    if (isElectron) {
      return window.electronAPI!.videos.updateLocalFilePath(id, filePath)
    }
    return null
  },

  async updateProduction(id: string, isProduced: boolean, note?: string): Promise<Video | null> {
    if (isElectron) {
      return window.electronAPI!.videos.updateProduction(id, isProduced, note)
    }
    return null
  },

  async selectVideoFile(): Promise<string | null> {
    if (isElectron) {
      return window.electronAPI!.dialog.selectVideoFile()
    }
    return null
  },

  async openLocalFile(filePath: string): Promise<void> {
    if (isElectron) {
      await window.electronAPI!.shell.openPath(filePath)
    }
  },

  /** 탐색기에서 파일이 선택된 상태로 폴더 열기 */
  async revealInFolder(filePath: string): Promise<void> {
    if (isElectron) {
      await window.electronAPI!.shell.showItemInFolder(filePath)
    }
  },

  async getDbPath(): Promise<string> {
    if (isElectron) {
      return window.electronAPI!.db.getPath()
    }
    return '(브라우저 모드 — DB 없음)'
  },
}
