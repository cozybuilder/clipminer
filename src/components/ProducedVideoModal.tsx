import { useState } from 'react'
import { X, Plus, FolderOpen, Check } from 'lucide-react'
import { useProducedStore } from '@/stores/producedStore'
import { useDashboardStore } from '@/stores/dashboardStore'
import { videoService } from '@/services/videoService'
import type { ProducedVideo, ProducedVideoInput } from '@/types/video'

const PLATFORMS = ['Instagram', 'TikTok', 'YouTube Shorts', '기타']

interface Props {
  /** 수정 모드면 기존 데이터, 추가 모드면 undefined */
  initial?: ProducedVideo
  onClose: () => void
}

export default function ProducedVideoModal({ initial, onClose }: Props) {
  const isEdit = !!initial
  const { add, update } = useProducedStore()
  const { videos } = useDashboardStore()

  const [title, setTitle] = useState(initial?.title ?? '')
  const [filePath, setFilePath] = useState(initial?.localFilePath ?? '')
  const [sourceId, setSourceId] = useState(initial?.sourceVideoId ?? '')
  const [platform, setPlatform] = useState(initial?.platform ?? '')
  const [uploadUrl, setUploadUrl] = useState(initial?.uploadUrl ?? '')
  const [memo, setMemo] = useState(initial?.memo ?? '')
  const [uploadedAt, setUploadedAt] = useState(initial?.uploadedAt ? initial.uploadedAt.slice(0, 10) : '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handlePickFile = async () => {
    const file = await videoService.selectVideoFile()
    if (file) {
      setFilePath(file)
      if (!title.trim()) {
        const base = file.split(/[\\/]/).pop() ?? ''
        setTitle(base.replace(/\.[^.]+$/, ''))
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) { setError('제목은 필수입니다'); return }
    if (!filePath.trim()) { setError('영상 파일을 선택해주세요'); return }
    setSaving(true)
    try {
      const input: ProducedVideoInput = {
        source_video_id: sourceId || null,
        title: title.trim(),
        local_file_path: filePath.trim(),
        platform: platform || '',
        upload_url: uploadUrl.trim(),
        memo: memo.trim(),
        uploaded_at: uploadedAt || '',
      }
      if (isEdit) await update(initial!.id, input)
      else await add(input)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative w-full max-w-xl bg-card border border-border rounded-card shadow-2xl shadow-black/40 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-border flex-shrink-0">
          <h2 className="text-text font-semibold text-lg">{isEdit ? '제작영상 수정' : '제작영상 추가'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-subtext hover:text-text hover:bg-border/60 transition-colors">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          <div className="px-6 py-5 space-y-4">
            {/* 영상 파일 */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">영상 파일 <span className="text-red-400">*</span></label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={filePath}
                  readOnly
                  placeholder="완성 영상 파일을 선택하세요"
                  className="flex-1 bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text placeholder:text-subtext/50 focus:outline-none min-w-0"
                  title={filePath}
                />
                <button type="button" onClick={handlePickFile} className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-card border border-border text-subtext text-sm hover:text-text hover:border-primary/50 transition-colors flex-shrink-0">
                  <FolderOpen size={14} /> 선택
                </button>
              </div>
            </div>

            {/* 제목 */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">제목 <span className="text-red-400">*</span></label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="완성 영상 제목"
                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text placeholder:text-subtext/50 focus:outline-none focus:border-primary/60 transition-colors"
              />
            </div>

            {/* 원본 영상 선택 */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">관련 원본 영상 (선택)</label>
              <select
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text focus:outline-none focus:border-primary/60 transition-colors cursor-pointer [color-scheme:dark]"
              >
                <option value="">— 연결 안 함 —</option>
                {videos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {(v.translatedTitle || v.originalTitle || v.title || '제목 없음').slice(0, 40)}
                  </option>
                ))}
              </select>
            </div>

            {/* 업로드 플랫폼 */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">업로드 플랫폼</label>
              <div className="flex gap-2 flex-wrap">
                {PLATFORMS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatform(platform === p ? '' : p)}
                    className={`px-3 py-1.5 rounded-xl text-sm font-medium border transition-colors ${
                      platform === p ? 'bg-primary border-primary text-white' : 'bg-background border-border text-subtext hover:text-text'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* 업로드 URL */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">업로드 URL</label>
              <input
                type="text"
                value={uploadUrl}
                onChange={(e) => setUploadUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text placeholder:text-subtext/50 focus:outline-none focus:border-primary/60 transition-colors"
              />
            </div>

            {/* 업로드 날짜 */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">업로드 날짜</label>
              <input
                type="date"
                value={uploadedAt}
                onChange={(e) => setUploadedAt(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text focus:outline-none focus:border-primary/60 transition-colors [color-scheme:dark]"
              />
            </div>

            {/* 메모 */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">메모</label>
              <textarea
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                rows={3}
                placeholder="제작/업로드 관련 메모"
                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text placeholder:text-subtext/50 focus:outline-none focus:border-primary/60 transition-colors resize-none leading-relaxed"
              />
            </div>

            {error && <p className="text-red-400 text-sm">{error}</p>}
          </div>

          <div className="px-6 py-4 border-t border-border flex gap-3 flex-shrink-0">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 bg-background border border-border rounded-xl text-sm text-subtext hover:text-text transition-colors">
              취소
            </button>
            <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-60">
              {isEdit ? <Check size={15} /> : <Plus size={15} />}
              {saving ? '저장 중...' : isEdit ? '수정' : '추가'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
