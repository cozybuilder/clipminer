import { useState, useEffect, useRef } from 'react'
import {
  ArrowLeft, Star, Copy,
  Calendar, Tag, FileText, Film,
  Pencil, Check, X, Trash2, Download, FolderOpen, Clapperboard, CheckCircle2, Circle,
} from 'lucide-react'
import { useDashboardStore } from '@/stores/dashboardStore'
import { useNavigationStore } from '@/stores/navigationStore'
import { videoService } from '@/services/videoService'
import PlatformBadge from '@/components/PlatformBadge'
import { formatDate } from '@/utils/format'
import { toVideoSrc } from '@/utils/media'

export default function VideoDetail() {
  const { selectedVideoId, goBack } = useNavigationStore()
  const { videos, toggleFavorite, updateVideoMemo, deleteVideos, updateProduction } = useDashboardStore()

  const video = videos.find((v) => v.id === selectedVideoId)

  // Memo edit state
  const [memoEditing, setMemoEditing] = useState(false)
  const [memoDraft, setMemoDraft] = useState('')

  // 제작 메모 draft (video 변경 시 동기화)
  const [prodDraft, setProdDraft] = useState('')
  useEffect(() => { setProdDraft(video?.productionNote ?? '') }, [video?.id, video?.productionNote])

  // Delete state
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Local video playback state (hover 또는 click 시 재생)
  const [videoHover, setVideoHover] = useState(false)
  const [videoPlaying, setVideoPlaying] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  if (!video) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-subtext">
        <Film size={48} className="mb-4 opacity-30" />
        <p>영상을 찾을 수 없습니다.</p>
        <button onClick={goBack} className="mt-4 text-primary hover:underline text-sm">
          대시보드로 돌아가기
        </button>
      </div>
    )
  }

  const displayTitle = video.translatedTitle || video.originalTitle || video.title

  // 로컬 파일 화면 표시명: 실제 파일명(중국어)은 그대로 두고, 표시만 "표시제목.확장자"로.
  // 실제 local_file_path / 파일명은 변경하지 않는다 (열기·재생은 실제 경로 사용).
  const localFileExt = video.localFilePath.match(/\.[^.\\/]+$/)?.[0] ?? ''
  const localDisplayName = video.localFilePath ? `${displayTitle}${localFileExt}` : ''
  // 원본 파일명(실제 mp4 파일명) — 표시 전용, 실제 파일/경로/local_file_path는 변경하지 않음
  const originalFileName = video.localFilePath ? (video.localFilePath.split(/[\\/]/).pop() ?? '') : ''

  const handleDelete = async () => {
    if (!deleteConfirm) {
      setDeleteConfirm(true)
      setTimeout(() => setDeleteConfirm(false), 4000)
      return
    }
    setDeleting(true)
    // 재생 중인 video의 파일 핸들 해제: pause → src 제거 → load → 언마운트 → 짧은 대기
    const el = videoRef.current
    if (el) { try { el.pause(); el.removeAttribute('src'); el.load() } catch { /* noop */ } }
    setVideoPlaying(false)
    setVideoHover(false)
    await new Promise((r) => setTimeout(r, 250))

    const { failedFiles } = await deleteVideos([video!.id]) // DB + 로컬 mp4/썸네일 삭제
    if (failedFiles.length > 0) {
      console.warn('[삭제] 사용 중인 파일:', failedFiles)
      window.alert(
        '파일이 앱 또는 다른 프로그램에서 사용 중이라 삭제하지 못했습니다.\n' +
        '앱을 재시작한 뒤 다시 삭제해주세요.',
      )
      setDeleting(false)
      setDeleteConfirm(false)
      return // 삭제 실패 → 상세 화면 유지 (DB도 보존됨)
    }
    goBack()
  }

  const handleOpenFolder = async () => {
    if (video!.localFilePath) {
      await videoService.revealInFolder(video!.localFilePath)
    }
  }

  // Memo handlers
  const startMemoEdit = () => {
    setMemoDraft(video.memo)
    setMemoEditing(true)
  }
  const cancelMemoEdit = () => setMemoEditing(false)
  const saveMemo = async () => {
    await updateVideoMemo(video.id, memoDraft.trim())
    setMemoEditing(false)
  }

  // Tag copy — 한국어 태그 우선, 중국어 태그도 함께 복사
  const handleCopyTags = async () => {
    const list = video.tagList ?? []
    let text = ''
    if (list.length > 0) {
      const ko = list.map((t) => '#' + (t.translated || t.original).replace(/\s+/g, '')).join('\n')
      const zh = list.map((t) => '#' + t.original.replace(/\s+/g, '')).join('\n')
      text = [ko, zh].filter((b) => b.trim()).join('\n\n')
    } else {
      text = video.tags.map((t) => '#' + t.replace(/\s+/g, '')).join('\n')
    }
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const el = document.createElement('textarea')
      el.value = text
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }
  }

  // 제작 상태
  const handleToggleProduced = async () => {
    await updateProduction(video!.id, !video!.isProduced, video!.productionNote)
  }
  const handleSaveProdNote = async () => {
    await updateProduction(video!.id, !!video!.isProduced, prodDraft.trim())
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-4">
          <button
            onClick={goBack}
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-card border border-border text-subtext hover:text-text hover:bg-border/40 hover:border-border/80 transition-colors"
          >
            <ArrowLeft size={20} />
            <span className="text-sm font-medium">대시보드로 돌아가기</span>
          </button>
          <div className="flex-1" />
          <button
            onClick={() => toggleFavorite(video.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-colors ${
              video.isFavorite
                ? 'bg-primary/15 border-primary/40 text-primary'
                : 'bg-card border-border text-subtext hover:text-text'
            }`}
          >
            <Star size={15} className={video.isFavorite ? 'fill-primary' : ''} />
            {video.isFavorite ? '즐겨찾기 해제' : '즐겨찾기'}
          </button>
          <div className="flex flex-col items-end gap-1">
            <button
              onClick={handleDelete}
              disabled={deleting}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-colors disabled:opacity-50 ${
                deleteConfirm
                  ? 'bg-red-500/20 border-red-500/50 text-red-400'
                  : 'bg-card border-border text-subtext hover:border-red-500/40 hover:text-red-400'
              }`}
            >
              <Trash2 size={15} />
              {deleting ? '삭제 중...' : deleteConfirm ? '한 번 더 클릭하면 삭제됩니다' : '삭제'}
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-8">
          {/* Left: Thumbnail */}
          <div className="flex flex-col gap-4">
            <div
              className={`relative rounded-card overflow-hidden bg-card border border-border aspect-[9/16] w-full max-w-[320px] mx-auto${video.localFilePath ? ' cursor-pointer' : ''}`}
              onMouseEnter={() => { if (video.localFilePath) setVideoHover(true) }}
              onMouseLeave={() => setVideoHover(false)}
              onClick={() => { if (video.localFilePath && !videoPlaying) setVideoPlaying(true) }}
            >
              {video.localFilePath && (videoHover || videoPlaying) ? (
                <>
                  {/* hover: 음소거 미리보기 / click: 소리 ON + 컨트롤 */}
                  <video
                    ref={videoRef}
                    src={toVideoSrc(video.localFilePath)}
                    className="w-full h-full object-cover"
                    autoPlay
                    muted={!videoPlaying}
                    loop={!videoPlaying}
                    controls={videoPlaying}
                    playsInline
                  />
                  {videoPlaying && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setVideoPlaying(false) }}
                      className="absolute top-2 right-2 z-10 px-2.5 py-1 rounded-lg bg-black/60 text-white text-xs font-medium hover:bg-black/80 transition-colors"
                      title="미리보기로 돌아가기"
                    >
                      닫기
                    </button>
                  )}
                </>
              ) : (
                <img
                  src={video.thumbnailUrl}
                  alt={displayTitle}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="320" height="569" viewBox="0 0 320 569"%3E%3Crect fill="%231A1D26" width="320" height="569"/%3E%3Ctext fill="%239AA4B2" font-family="sans-serif" font-size="18" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E'
                  }}
                />
              )}
            </div>
          </div>

          {/* Right: Info */}
          <div className="flex flex-col gap-6">
            {/* Title & platform */}
            <div>
              <div className="mb-2">
                <PlatformBadge platform={video.platform} />
              </div>
              <h1 className="text-text text-2xl font-semibold leading-snug">{displayTitle}</h1>
              {video.productName && (
                <p className="text-subtext text-sm mt-1">{video.productName}</p>
              )}
            </div>

            {/* Upload date */}
            <div className="bg-card border border-border rounded-card p-4 flex items-center gap-3">
              <Calendar size={16} className="text-subtext flex-shrink-0" />
              <div>
                <p className="text-subtext text-xs mb-0.5">업로드 날짜</p>
                <p className="text-text text-sm">{formatDate(video.uploadedAt)}</p>
              </div>
            </div>

            {/* URL */}
            <div className="bg-card border border-border rounded-card p-4">
              <p className="text-subtext text-xs mb-1.5">영상 URL</p>
              <p className="text-text text-sm break-all font-mono leading-relaxed">{video.videoUrl}</p>
            </div>

            {/* Tags */}
            <div className="bg-card border border-border rounded-card p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Tag size={15} className="text-subtext" />
                  <p className="text-subtext text-xs">태그</p>
                </div>
                {((video.tagList?.length ?? 0) > 0 || video.tags.length > 0) && (
                  <button
                    onClick={handleCopyTags}
                    className="flex items-center gap-1.5 text-xs text-subtext hover:text-primary transition-colors"
                  >
                    <Copy size={12} />
                    복사
                  </button>
                )}
              </div>

              {(video.tagList && video.tagList.length > 0) ? (
                <div className="flex flex-wrap gap-2">
                  {video.tagList.map((t) => {
                    const main = t.translated || t.original
                    const showSub = !!t.translated && t.translated !== t.original
                    return (
                      <span
                        key={t.original}
                        className="inline-flex flex-col items-start px-3 py-1 bg-primary/10 border border-primary/25 rounded-xl"
                      >
                        <span className="text-primary text-xs leading-tight">#{main}</span>
                        {showSub && (
                          <span className="text-primary/45 text-[10px] leading-tight">#{t.original}</span>
                        )}
                      </span>
                    )
                  })}
                </div>
              ) : video.tags.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {video.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 bg-primary/10 border border-primary/25 text-primary text-xs rounded-full"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-subtext/50 text-sm">태그 없음</p>
              )}
            </div>

            {/* 제작 상태 */}
            <div className="bg-card border border-border rounded-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Clapperboard size={15} className="text-subtext" />
                <p className="text-subtext text-xs">제작 상태</p>
              </div>

              <button
                onClick={handleToggleProduced}
                className={`w-full flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${
                  video.isProduced
                    ? 'bg-primary/15 border-primary/40 text-primary'
                    : 'bg-background border-border text-subtext hover:text-text hover:border-primary/40'
                }`}
              >
                {video.isProduced ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                {video.isProduced ? '제작완료' : '제작완료로 표시'}
              </button>

              {video.isProduced && video.producedAt && (
                <p className="flex items-center gap-2 mt-3 text-sm text-subtext">
                  <Calendar size={13} className="flex-shrink-0" />
                  <span>제작 완료: {formatDate(video.producedAt)}</span>
                </p>
              )}

              {/* 제작 메모 */}
              <div className="mt-3">
                <p className="text-subtext text-xs mb-1.5">제작 메모</p>
                <textarea
                  value={prodDraft}
                  onChange={(e) => setProdDraft(e.target.value)}
                  rows={2}
                  placeholder="편집 포인트, 업로드 계획 등"
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-text placeholder:text-subtext/50 focus:outline-none focus:border-primary/60 transition-colors resize-none leading-relaxed"
                />
                {prodDraft !== (video.productionNote ?? '') && (
                  <button
                    onClick={handleSaveProdNote}
                    className="mt-2 flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-xs rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    <Check size={12} /> 메모 저장
                  </button>
                )}
              </div>
            </div>

            {/* Download Management */}
            <div className="bg-card border border-border rounded-card p-4">
              <div className="flex items-center gap-2 mb-4">
                <Download size={15} className="text-subtext" />
                <p className="text-subtext text-xs">다운로드 관리</p>
              </div>

              {/* Downloaded at */}
              {video.downloadedAt && (
                <div className="flex items-center gap-2 mb-3 text-sm text-subtext">
                  <Calendar size={13} className="flex-shrink-0" />
                  <span>다운로드 완료: {formatDate(video.downloadedAt)}</span>
                </div>
              )}

              {/* Local file (표시명: 표시제목 기반 / 원본 파일명: 실제 mp4 — 표시 전용, 파일·경로 미변경) */}
              <div className="mb-3 space-y-3">
                <div>
                  <p className="text-subtext text-xs mb-1.5">표시 파일명</p>
                  {video.localFilePath ? (
                    <p className="text-text text-xs font-mono break-all leading-relaxed bg-background rounded-lg px-3 py-2 border border-border">
                      {localDisplayName}
                    </p>
                  ) : (
                    <p className="text-subtext/50 text-sm">등록된 파일 없음</p>
                  )}
                </div>
                {video.localFilePath && (
                  <div>
                    <p className="text-subtext text-xs mb-1.5">원본 파일명</p>
                    <p
                      className="text-subtext text-xs font-mono break-all leading-relaxed bg-background rounded-lg px-3 py-2 border border-border"
                      title={video.localFilePath}
                    >
                      {originalFileName}
                    </p>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              {video.localFilePath && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={handleOpenFolder}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-subtext text-xs rounded-lg hover:border-primary/50 hover:text-text transition-colors"
                  >
                    <FolderOpen size={13} />
                    폴더 열기
                  </button>
                </div>
              )}
            </div>

            {/* Memo */}
            <div className="bg-card border border-border rounded-card p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileText size={15} className="text-subtext" />
                  <p className="text-subtext text-xs">메모</p>
                </div>
                {!memoEditing && (
                  <button
                    onClick={startMemoEdit}
                    className="flex items-center gap-1.5 text-xs text-subtext hover:text-primary transition-colors"
                  >
                    <Pencil size={12} />
                    수정
                  </button>
                )}
              </div>

              {memoEditing ? (
                <div className="space-y-3">
                  <textarea
                    value={memoDraft}
                    onChange={(e) => setMemoDraft(e.target.value)}
                    placeholder="이 영상에 대한 메모를 입력하세요..."
                    rows={4}
                    className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-text placeholder:text-subtext/50 focus:outline-none focus:border-primary/60 transition-colors resize-none leading-relaxed"
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') cancelMemoEdit()
                    }}
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={saveMemo}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-xs rounded-lg hover:bg-primary/90 transition-colors"
                    >
                      <Check size={12} />
                      저장
                    </button>
                    <button
                      onClick={cancelMemoEdit}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-subtext text-xs rounded-lg hover:text-text transition-colors"
                    >
                      <X size={12} />
                      취소
                    </button>
                  </div>
                </div>
              ) : video.memo ? (
                <p className="text-text text-sm leading-relaxed whitespace-pre-wrap">{video.memo}</p>
              ) : (
                <p className="text-subtext/50 text-sm">메모 없음</p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
