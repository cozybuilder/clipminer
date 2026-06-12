import type { Platform, SortOption } from '@/types/video'

export const PLATFORMS: { value: Platform | 'all'; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'douyin', label: 'Douyin' },
  { value: 'xiaohongshu', label: 'Xiaohongshu' },
]

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'latest', label: '최신순' },
  { value: 'views', label: '조회수순' },
  { value: 'likes', label: '좋아요순' },
  { value: 'comments', label: '댓글순' },
]

export const PLATFORM_LABELS: Record<Platform, string> = {
  douyin: 'Douyin',
  xiaohongshu: 'Xiaohongshu',
}

export const PLATFORM_COLORS: Record<Platform, string> = {
  douyin: 'bg-pink-500/20 text-pink-400 border-pink-500/30',
  xiaohongshu: 'bg-red-500/20 text-red-400 border-red-500/30',
}
