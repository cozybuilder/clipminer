import { useState, useEffect } from 'react'
import {
  ArrowLeft, Plus, Clapperboard, Play, FolderOpen, ExternalLink,
  Pencil, Trash2, Link2,
} from 'lucide-react'
import { useProducedStore } from '@/stores/producedStore'
import { useDashboardStore } from '@/stores/dashboardStore'
import { useNavigationStore } from '@/stores/navigationStore'
import { videoService } from '@/services/videoService'
import { formatDate } from '@/utils/format'
import ProducedVideoModal from '@/components/ProducedVideoModal'
import type { ProducedVideo } from '@/types/video'

export default function ProducedVideos() {
  const { goBack } = useNavigationStore()
  const { produced, isLoading, load, remove } = useProducedStore()
  const { videos } = useDashboardStore()

  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState<ProducedVideo | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  useEffect(() => { load() }, [load])

  const sourceTitle = (id: string | null) => {
    if (!id) return ''
    const v = videos.find((x) => x.id === id)
    return v ? (v.translatedTitle || v.originalTitle || v.title) : ''
  }

  const handleOpenFile = (p: ProducedVideo) => {
    if (p.localFilePath) videoService.openLocalFile(p.localFilePath)
  }
  const handleOpenFolder = (p: ProducedVideo) => {
    if (p.localFilePath) videoService.revealInFolder(p.localFilePath)
  }
  const handleOpenUrl = (url: string) => {
    if (!url) return
    if (window.electronAPI) window.electronAPI.shell.openExternal(url).catch(() => {})
    else window.open(url, '_blank', 'noopener,noreferrer')
  }
  const handleDelete = async (id: string) => {
    if (deleteConfirm !== id) {
      setDeleteConfirm(id)
      setTimeout(() => setDeleteConfirm((c) => (c === id ? null : c)), 4000)
      return
    }
    await remove(id)
    setDeleteConfirm(null)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-4">
          <button onClick={goBack} className="flex items-center gap-2 text-subtext hover:text-text transition-colors">
            <ArrowLeft size={18} />
            <span className="text-sm">대시보드</span>
          </button>
          <div className="flex items-center gap-2 ml-2">
            <Clapperboard size={16} className="text-primary" />
            <span className="text-text font-semibold">제작영상 관리</span>
          </div>
          <div className="flex-1" />
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus size={15} /> 제작영상 추가
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-6">
        <p className="text-subtext text-sm mb-4">내가 직접 업로드한 완성 쇼츠/릴스 {produced.length}개</p>

        {isLoading ? (
          <div className="flex justify-center py-24 text-subtext text-sm">불러오는 중...</div>
        ) : produced.length > 0 ? (
          <div className="space-y-3">
            {produced.map((p) => (
              <div key={p.id} className="bg-card border border-border rounded-card p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-text text-sm font-medium leading-snug">{p.title}</p>
                    <div className="flex items-center flex-wrap gap-x-3 gap-y-1 mt-1.5 text-subtext text-xs">
                      {p.platform && <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary">{p.platform}</span>}
                      {p.uploadedAt && <span>업로드 {formatDate(p.uploadedAt)}</span>}
                      {sourceTitle(p.sourceVideoId) && (
                        <span className="flex items-center gap-1 truncate max-w-[14rem]">
                          <Link2 size={11} /> 원본: {sourceTitle(p.sourceVideoId)}
                        </span>
                      )}
                    </div>
                    {p.memo && <p className="text-subtext/70 text-xs mt-2 whitespace-pre-wrap leading-relaxed">{p.memo}</p>}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {p.localFilePath && (
                    <button onClick={() => handleOpenFile(p)} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 border border-primary/30 text-primary text-xs rounded-lg hover:bg-primary/20 transition-colors">
                      <Play size={12} /> 재생
                    </button>
                  )}
                  {p.localFilePath && (
                    <button onClick={() => handleOpenFolder(p)} className="flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-subtext text-xs rounded-lg hover:border-primary/50 hover:text-text transition-colors">
                      <FolderOpen size={12} /> 폴더 열기
                    </button>
                  )}
                  {p.uploadUrl && (
                    <button onClick={() => handleOpenUrl(p.uploadUrl)} className="flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-subtext text-xs rounded-lg hover:border-primary/50 hover:text-text transition-colors">
                      <ExternalLink size={12} /> 업로드 보기
                    </button>
                  )}
                  <div className="flex-1" />
                  <button onClick={() => setEditing(p)} className="flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-subtext text-xs rounded-lg hover:border-primary/50 hover:text-text transition-colors">
                    <Pencil size={12} /> 수정
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                      deleteConfirm === p.id ? 'bg-red-500/20 border-red-500/50 text-red-400' : 'bg-card border-border text-subtext hover:text-red-400 hover:border-red-500/40'
                    }`}
                  >
                    <Trash2 size={12} /> {deleteConfirm === p.id ? '확인' : '삭제'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-subtext">
            <Clapperboard size={48} className="mb-4 opacity-30" />
            <p className="text-lg font-medium">제작영상이 없습니다</p>
            <p className="text-sm mt-1 opacity-70">"제작영상 추가"로 완성 영상을 등록하세요</p>
          </div>
        )}
      </main>

      {showAdd && <ProducedVideoModal onClose={() => setShowAdd(false)} />}
      {editing && <ProducedVideoModal initial={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
