import type { Platform } from '@/types/video'
import type { DownloadVideoResult } from '@/types/electron'

/** URL에서 감지된 플랫폼. 지원 플랫폼 외에는 'kuaishou'(준비 중) 또는 'unknown'. */
export type DetectedPlatform = Platform | 'kuaishou' | 'unknown'

/**
 * URL 문자열만으로 플랫폼을 감지한다.
 *   Douyin       : douyin.com / v.douyin.com
 *   Xiaohongshu  : xiaohongshu.com / xhslink.com
 *   Kuaishou     : kuaishou.com / v.kuaishou.com  (현재 yt-dlp 미지원 — 준비 중)
 *   그 외        : unknown
 */
export function detectPlatform(url: string): DetectedPlatform {
  const u = url.trim().toLowerCase()
  if (!u) return 'unknown'
  if (u.includes('douyin.com')) return 'douyin'
  if (u.includes('xiaohongshu.com') || u.includes('xhslink.com')) return 'xiaohongshu'
  if (u.includes('kuaishou.com')) return 'kuaishou'
  return 'unknown'
}

/** Douyin URL의 modal_id 쿼리 파라미터(숫자 영상 ID)를 추출한다. 없으면 null. */
function extractModalId(url: string): string | null {
  try {
    const id = new URL(url).searchParams.get('modal_id')
    if (id && /^\d+$/.test(id)) return id
  } catch { /* URL 파싱 실패 시 정규식 폴백 */ }
  const m = url.match(/[?&]modal_id=(\d+)/)
  return m ? m[1] : null
}

/**
 * 다운로드 직전 URL 정규화.
 *   - Douyin 검색 페이지(.../jingxuan/search/...?modal_id={id})에 modal_id가 있으면
 *     https://www.douyin.com/video/{id} 영상 URL로 변환한다.
 *   - 그 외(이미 영상 URL, 단축 URL, 타 플랫폼)는 그대로 반환한다.
 * 변환 가능 여부와 무관하게 항상 문자열을 반환하며, 최종 유효성은 isValidVideoUrl로 판단한다.
 */
export function normalizeDownloadUrl(url: string): string {
  const u = url.trim()
  if (!u) return u
  // Douyin: modal_id가 포함된 URL(검색/추천 페이지 등)은 영상 URL로 변환 시도
  if (/^https?:\/\/(?:www\.)?douyin\.com\//i.test(u) && /[?&]modal_id=/.test(u)) {
    const modalId = extractModalId(u)
    if (modalId) return `https://www.douyin.com/video/${modalId}`
  }
  return u
}

/**
 * yt-dlp로 다운로드 가능한 "영상" URL인지 검증한다.
 * 검색 페이지·프로필 등 비(非)영상 URL을 다운로드 전에 차단하기 위함이다.
 * (normalizeDownloadUrl로 정규화한 URL을 넣어야 한다.)
 */
export function isValidVideoUrl(url: string, platform: DetectedPlatform): boolean {
  const u = url.trim()
  if (platform === 'douyin') {
    return /^https?:\/\/(?:www\.)?douyin\.com\/video\/\d+/.test(u)   // 영상 페이지
      || /^https?:\/\/v\.douyin\.com\/[A-Za-z0-9_-]+/.test(u)         // 단축 링크
  }
  if (platform === 'xiaohongshu') {
    return /^https?:\/\/(?:www\.)?xiaohongshu\.com\/(?:explore|discovery\/item)\/[0-9a-f]+/.test(u)
  }
  return false
}

/**
 * URL을 yt-dlp로 다운로드한다. (Electron 환경에서만 동작)
 * 지원 플랫폼(douyin / xiaohongshu)만 IPC를 호출하며, 그 외는 'unsupported'를 반환한다.
 */
export async function downloadVideo(
  url: string,
  platform: DetectedPlatform,
): Promise<DownloadVideoResult> {
  if (typeof window === 'undefined' || !window.electronAPI) {
    return { success: false, reason: 'spawn_error', error: 'Electron 환경에서만 다운로드할 수 있습니다.', log: '' }
  }
  if (platform !== 'douyin' && platform !== 'xiaohongshu') {
    return { success: false, reason: 'unsupported', log: '' }
  }
  return window.electronAPI.download.video(url, platform)
}
