import { useState, useEffect } from 'react'
import { Search, Film, Star, StarOff, Settings, Download, CheckSquare, Trash2, CheckCircle2, Circle, Clapperboard } from 'lucide-react'
import { useDashboardStore } from '@/stores/dashboardStore'
import { useProducedStore } from '@/stores/producedStore'
import { useNavigationStore } from '@/stores/navigationStore'
import VideoCard from '@/components/VideoCard'
import StatCard from '@/components/StatCard'
import type { Video } from '@/types/video'

// 홈 그리드 필터(원본 영상 대상). '제작영상'은 별도 화면으로 이동한다.
type HomeFilter = 'unproduced' | 'favorite' | 'produced'
const FILTER_LABEL: Record<HomeFilter, string> = {
  unproduced: '미제작영상',
  favorite: '즐겨찾기(미제작)',
  produced: '제작완료',
}

// 대소문자/공백을 무시한 비교용 정규화
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '')

export default function Dashboard() {
  const { navigateTo } = useNavigationStore()
  const {
    videos,
    isLoading,
    searchQuery,
    setSearchQuery,
    toggleFavorite,
    deleteVideos,
    loadVideos,
    bulkSetFavorite,
    bulkSetProduced,
  } = useDashboardStore()
  const { produced, load: loadProduced } = useProducedStore()

  const [filter, setFilter] = useState<HomeFilter>('unproduced')
  const [selected, setSelected] = useState<Set<string>>(new Set())

  useEffect(() => { loadProduced() }, [loadProduced])

  // 필터/검색이 바뀌면 선택 상태 초기화 (보이지 않는 영상이 선택된 채 남지 않도록)
  useEffect(() => {
    setSelected(new Set())
  }, [filter, searchQuery])

  // 제작 상태 기준 카운트
  const unproducedCount = videos.filter((v) => !v.isProduced).length
  const favoriteUnproducedCount = videos.filter((v) => v.isFavorite && !v.isProduced).length
  const producedCount = videos.filter((v) => v.isProduced).length

  // 검색 대상: translated_title / original_title / title / tags(한국어 + 중국어)
  const searchHaystack = (v: Video) => {
    const tagStrings = v.tagList?.flatMap((t) => [t.translated, t.original]) ?? v.tags
    return norm([v.translatedTitle, v.originalTitle, v.title, ...tagStrings].filter(Boolean).join(' '))
  }

  const q = norm(searchQuery)
  const results = videos.filter((v) => {
    if (filter === 'unproduced' && v.isProduced) return false
    if (filter === 'favorite' && (!v.isFavorite || v.isProduced)) return false
    if (filter === 'produced' && !v.isProduced) return false
    if (q && !searchHaystack(v).includes(q)) return false
    return true
  })

  // ── 선택/삭제 ─────────────────────────────────────────────────────────────
  const visibleIds = results.map((v) => v.id)
  const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id))

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const toggleSelectAll = () => {
    setSelected(allSelected ? new Set() : new Set(visibleIds))
  }
  const handleBulkFavorite = async (value: boolean) => {
    if (selected.size === 0) return
    await bulkSetFavorite([...selected], value)
    setSelected(new Set())
  }
  const handleBulkProduced = async (value: boolean) => {
    if (selected.size === 0) return
    await bulkSetProduced([...selected], value)
    setSelected(new Set())
  }
  const handleDeleteSelected = async () => {
    if (selected.size === 0) return
    if (!window.confirm(`선택한 영상 ${selected.size}개와 로컬 파일을 삭제하시겠습니까?`)) return
    const { deletedCount, failedFiles } = await deleteVideos([...selected])
    setSelected(new Set())
    await loadVideos() // 목록 새로고침
    if (failedFiles.length > 0) {
      console.warn('[삭제] 사용 중인 파일:', failedFiles)
      window.alert(
        `영상 ${deletedCount}개 삭제됨\n` +
        `일부 로컬 파일 ${failedFiles.length}개는 앱 또는 다른 프로그램에서 사용 중이라 삭제하지 못했습니다.\n` +
        `앱을 재시작한 뒤 다시 삭제해주세요.`,
      )
    }
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex items-center gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2.5 mr-4 flex-shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Film size={16} className="text-white" />
            </div>
            <span className="text-text font-semibold text-lg tracking-tight">ClipMiner</span>
          </div>

          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtext" />
            <input
              type="text"
              placeholder="제목·태그(한국어/중국어) 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-card border border-border rounded-xl pl-9 pr-4 py-2 text-sm text-text placeholder:text-subtext focus:outline-none focus:border-primary/60 transition-colors"
            />
          </div>

          <div className="flex-1" />

          {/* Download button */}
          <button
            onClick={() => navigateTo('download')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors flex-shrink-0"
          >
            <Download size={15} />
            다운로드
          </button>

          {/* Settings button */}
          <button
            onClick={() => navigateTo('settings')}
            className="p-2 rounded-xl bg-card border border-border text-subtext hover:text-text hover:border-border/80 transition-colors flex-shrink-0"
            title="설정"
          >
            <Settings size={16} />
          </button>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-[1440px] mx-auto w-full px-6 py-6 space-y-6">
        {/* Stat cards (클릭 시 필터) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="미제작영상"
            value={unproducedCount}
            icon={<Film size={18} />}
            active={filter === 'unproduced'}
            onClick={() => setFilter('unproduced')}
          />
          <StatCard
            label="즐겨찾기(미제작)"
            value={favoriteUnproducedCount}
            icon={<Star size={18} />}
            active={filter === 'favorite'}
            onClick={() => setFilter('favorite')}
          />
          <StatCard
            label="제작완료"
            value={producedCount}
            icon={<CheckCircle2 size={18} />}
            active={filter === 'produced'}
            onClick={() => setFilter('produced')}
          />
          <StatCard
            label="제작영상"
            value={produced.length}
            icon={<Clapperboard size={18} />}
            onClick={() => navigateTo('produced')}
          />
        </div>

        {/* Result count + 선택 도구 */}
        <div className="flex items-center justify-between gap-3">
          <p className="text-subtext text-sm">
            {q ? `검색 결과 ${results.length}개` : `${FILTER_LABEL[filter]} ${results.length}개`}
            {selected.size > 0 && <span className="text-primary"> · {selected.size}개 선택</span>}
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2 flex-shrink-0">
            {results.length > 0 && (
              <button
                onClick={toggleSelectAll}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border text-subtext text-sm hover:text-text hover:border-border/80 transition-colors"
              >
                <CheckSquare size={14} />
                {allSelected ? '선택 해제' : '전체 선택'}
              </button>
            )}
            {selected.size > 0 && (
              <>
                {filter === 'produced' ? (
                  <button
                    onClick={() => handleBulkProduced(false)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border text-subtext text-sm hover:text-text hover:border-primary/50 transition-colors"
                  >
                    <Circle size={14} /> 미제작으로 변경
                  </button>
                ) : (
                  <button
                    onClick={() => handleBulkProduced(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/30 text-primary text-sm hover:bg-primary/20 transition-colors"
                  >
                    <CheckCircle2 size={14} /> 제작완료
                  </button>
                )}
                <button
                  onClick={() => handleBulkFavorite(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border text-subtext text-sm hover:text-primary hover:border-primary/50 transition-colors"
                >
                  <Star size={14} /> 즐겨찾기 추가
                </button>
                <button
                  onClick={() => handleBulkFavorite(false)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border text-subtext text-sm hover:text-text hover:border-border/80 transition-colors"
                >
                  <StarOff size={14} /> 즐겨찾기 해제
                </button>
              </>
            )}
            {selected.size > 0 && (
              <button
                onClick={handleDeleteSelected}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/40 text-red-400 text-sm font-medium hover:bg-red-500/25 transition-colors"
              >
                <Trash2 size={14} />
                선택 삭제 ({selected.size})
              </button>
            )}
          </div>
        </div>

        {/* Video grid */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-subtext">
            <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mb-4" />
            <p className="text-sm">영상 로딩 중...</p>
          </div>
        ) : results.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {results.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                onToggleFavorite={toggleFavorite}
                onClick={(id) => navigateTo('video-detail', id)}
                selected={selected.has(video.id)}
                onToggleSelect={toggleSelect}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-subtext">
            <Film size={48} className="mb-4 opacity-30" />
            <p className="text-lg font-medium">
              {q ? '조건에 맞는 영상이 없습니다' : `${FILTER_LABEL[filter]} 영상이 없습니다`}
            </p>
            <p className="text-sm mt-1 opacity-70">
              {q ? '다른 키워드나 필터를 시도해보세요' : '다운로드 화면에서 영상을 추가하세요'}
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
