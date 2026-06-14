import type { Video, DownloadStatus, ProducedVideo, ProducedVideoInput } from './video'

export interface CreateVideoInput {
  platform: string
  video_url: string
  title: string
  /** 원본 제목(중국어 등). 미지정 시 DB에서 title로 폴백 */
  original_title?: string
  /** 번역 제목(한국어). 미지정 시 DB에서 original_title로 임시 폴백 */
  translated_title?: string
  product_name: string
  thumbnail_url: string
  views_count: number
  likes_count: number
  comments_count: number
  uploaded_at: string
  memo: string
  tags: string[]
}

export interface CreateVideoResult {
  error: 'duplicate' | null
  video: Video | null
}

export interface DownloadVideoResult {
  success: boolean
  /** 성공 시 DB 저장 결과 */
  status?: 'ok' | 'duplicate'
  /** 실패 사유 */
  reason?: 'unsupported' | 'not_installed' | 'download_failed' | 'spawn_error'
  /** 저장(또는 중복으로 발견)된 영상 */
  video?: Video | null
  /** 실패 시 에러 메시지 */
  error?: string
  /** yt-dlp stdout + stderr 로그 */
  log: string
}

export interface AppSettings {
  /** 사용자가 지정한 cookies.txt 절대경로 */
  cookiesPath?: string
}

export interface EnvCheckResult {
  ytdlp: { found: boolean; version: string; source: 'bundled' | 'path' }
  ffmpeg: { found: boolean; version: string }
  cookies: { configured: boolean; path: string }
  downloadDir: string
  dbPath: string
}

interface ElectronAPI {
  videos: {
    create: (input: CreateVideoInput) => Promise<CreateVideoResult>
    delete: (id: string) => Promise<{ success: boolean }>
    /** DB 삭제 + 로컬 mp4/썸네일 파일 삭제 */
    deleteWithFiles: (id: string) => Promise<{ success: boolean; reason?: string; deleted: string[]; failed: string[] }>
    list: () => Promise<Video[]>
    get: (id: string) => Promise<Video | null>
    toggleFavorite: (id: string) => Promise<Video | null>
    updateMemo: (id: string, memo: string) => Promise<Video | null>
    updateTags: (id: string, tags: string[]) => Promise<Video | null>
    updateDownloadStatus: (id: string, status: DownloadStatus) => Promise<Video | null>
    updateLocalFilePath: (id: string, filePath: string) => Promise<Video | null>
    /** 제작 상태 토글 (제작완료 체크/해제 + 메모) */
    updateProduction: (id: string, isProduced: boolean, note?: string) => Promise<Video | null>
  }
  /** 제작영상 관리 (내가 업로드한 완성 영상) */
  produced: {
    list: () => Promise<ProducedVideo[]>
    get: (id: string) => Promise<ProducedVideo | null>
    create: (input: ProducedVideoInput) => Promise<ProducedVideo | null>
    update: (id: string, input: ProducedVideoInput) => Promise<ProducedVideo | null>
    delete: (id: string) => Promise<{ success: boolean }>
  }
  dialog: {
    selectVideoFile: () => Promise<string | null>
    /** cookies.txt 파일 선택 */
    selectCookiesFile: () => Promise<string | null>
  }
  shell: {
    openPath: (filePath: string) => Promise<string>
    /** 탐색기에서 파일이 선택된 상태로 폴더 열기 */
    showItemInFolder: (filePath: string) => Promise<{ success: boolean }>
    /** 기본 브라우저로 URL 열기 (http/https 만 허용) */
    openExternal: (url: string) => Promise<{ success: boolean; reason?: string }>
  }
  db: {
    getPath: () => Promise<string>
  }
  /** 사용자 설정 (cookies 경로 등) */
  settings: {
    get: () => Promise<AppSettings>
    set: (partial: AppSettings) => Promise<{ success: boolean; settings: AppSettings }>
  }
  /** 환경 점검 */
  app: {
    envCheck: () => Promise<EnvCheckResult>
  }
  /** yt-dlp 기반 다운로드 */
  download: {
    video: (url: string, platform: string) => Promise<DownloadVideoResult>
  }
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI
  }
}
