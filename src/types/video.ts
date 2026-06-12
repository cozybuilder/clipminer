export type Platform = 'douyin' | 'xiaohongshu'

export type SortOption = 'latest' | 'views' | 'likes' | 'comments'

export type DownloadStatus =
  | 'not_downloaded'
  | 'downloaded'
  | 'editing'
  | 'uploaded'
  | 'excluded'

/** 태그: 중국어 원본 + 한국어 번역 (번역 없으면 translated = '') */
export interface TagItem {
  original: string
  translated: string
}

export interface Video {
  id: string
  platform: Platform
  videoUrl: string
  title: string
  /** 원본 제목(중국어 등). 미설정 시 title로 폴백 */
  originalTitle?: string
  /** 번역 제목(한국어). 표시 우선순위: translatedTitle || originalTitle || title */
  translatedTitle?: string
  productName: string
  thumbnailUrl: string
  viewsCount: number
  likesCount: number
  commentsCount: number
  uploadedAt: string
  isFavorite: boolean
  isSaved: boolean
  memo: string
  tags: string[]
  /** 원본/번역 쌍 태그 (화면 표시용). 미설정 시 tags(원본 문자열)로 폴백 */
  tagList?: TagItem[]
  downloadStatus: DownloadStatus
  localFilePath: string
  downloadedAt: string
  createdAt: string
  updatedAt: string
}
