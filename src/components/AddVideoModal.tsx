import { useState } from 'react'
import { X, Plus, AlertCircle } from 'lucide-react'
import type { CreateVideoInput } from '@/types/electron'
import type { Platform } from '@/types/video'

interface Props {
  onClose: () => void
  onSubmit: (input: CreateVideoInput) => Promise<'ok' | 'duplicate'>
}

const EMPTY_FORM = {
  platform: 'douyin' as Platform,
  video_url: '',
  title: '',
  product_name: '',
  thumbnail_url: '',
  views_count: '',
  likes_count: '',
  comments_count: '',
  uploaded_at: '',
  memo: '',
  tags: '',
}

export default function AddVideoModal({ onClose, onSubmit }: Props) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string>('')
  const [saving, setSaving] = useState(false)

  const set = (key: keyof typeof EMPTY_FORM, value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => { const { [key]: _, ...rest } = e; return rest })
    setSubmitError('')
  }

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.platform) e.platform = '플랫폼을 선택해주세요'
    if (!form.video_url.trim()) e.video_url = '영상 URL은 필수입니다'
    if (!form.title.trim()) e.title = '제목은 필수입니다'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)
    try {
      const tags = form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)

      const result = await onSubmit({
        platform: form.platform,
        video_url: form.video_url.trim(),
        title: form.title.trim(),
        product_name: form.product_name.trim(),
        thumbnail_url: form.thumbnail_url.trim(),
        views_count: Number(form.views_count) || 0,
        likes_count: Number(form.likes_count) || 0,
        comments_count: Number(form.comments_count) || 0,
        uploaded_at: form.uploaded_at || new Date().toISOString().slice(0, 10),
        memo: form.memo.trim(),
        tags,
      })

      if (result === 'duplicate') {
        setSubmitError('이미 저장된 URL입니다. 중복 저장은 불가합니다.')
      } else {
        onClose()
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Modal */}
      <div className="relative w-full max-w-xl bg-card border border-border rounded-card shadow-2xl shadow-black/40 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border flex-shrink-0">
          <h2 className="text-text font-semibold text-lg">영상 추가</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-subtext hover:text-text hover:bg-border/60 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          <div className="px-6 py-5 space-y-4">

            {/* Platform */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">
                플랫폼 <span className="text-red-400">*</span>
              </label>
              <div className="flex gap-2">
                {(['douyin', 'xiaohongshu'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => set('platform', p)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors flex-1 ${
                      form.platform === p
                        ? 'bg-primary border-primary text-white'
                        : 'bg-background border-border text-subtext hover:text-text'
                    }`}
                  >
                    {p === 'douyin' ? 'Douyin' : 'Xiaohongshu'}
                  </button>
                ))}
              </div>
              {errors.platform && <p className="text-red-400 text-xs mt-1">{errors.platform}</p>}
            </div>

            {/* URL */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">
                영상 URL <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={form.video_url}
                onChange={(e) => set('video_url', e.target.value)}
                placeholder="https://www.douyin.com/video/..."
                className={`w-full bg-background border rounded-xl px-3 py-2.5 text-sm text-text placeholder:text-subtext/50 focus:outline-none transition-colors ${
                  errors.video_url ? 'border-red-400/60' : 'border-border focus:border-primary/60'
                }`}
              />
              {errors.video_url && <p className="text-red-400 text-xs mt-1">{errors.video_url}</p>}
            </div>

            {/* Title */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">
                제목 <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                placeholder="영상 제목을 입력하세요"
                className={`w-full bg-background border rounded-xl px-3 py-2.5 text-sm text-text placeholder:text-subtext/50 focus:outline-none transition-colors ${
                  errors.title ? 'border-red-400/60' : 'border-border focus:border-primary/60'
                }`}
              />
              {errors.title && <p className="text-red-400 text-xs mt-1">{errors.title}</p>}
            </div>

            {/* Product name */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">제품명</label>
              <input
                type="text"
                value={form.product_name}
                onChange={(e) => set('product_name', e.target.value)}
                placeholder="영상에 등장하는 제품명"
                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text placeholder:text-subtext/50 focus:outline-none focus:border-primary/60 transition-colors"
              />
            </div>

            {/* Thumbnail URL */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">썸네일 URL</label>
              <input
                type="text"
                value={form.thumbnail_url}
                onChange={(e) => set('thumbnail_url', e.target.value)}
                placeholder="https://..."
                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text placeholder:text-subtext/50 focus:outline-none focus:border-primary/60 transition-colors"
              />
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3">
              {(['views_count', 'likes_count', 'comments_count'] as const).map((key) => (
                <div key={key}>
                  <label className="block text-subtext text-xs mb-1.5">
                    {key === 'views_count' ? '조회수' : key === 'likes_count' ? '좋아요' : '댓글'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form[key]}
                    onChange={(e) => set(key, e.target.value)}
                    placeholder="0"
                    className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text placeholder:text-subtext/50 focus:outline-none focus:border-primary/60 transition-colors"
                  />
                </div>
              ))}
            </div>

            {/* Upload date */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">업로드 날짜</label>
              <input
                type="date"
                value={form.uploaded_at}
                onChange={(e) => set('uploaded_at', e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text focus:outline-none focus:border-primary/60 transition-colors [color-scheme:dark]"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">태그</label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => set('tags', e.target.value)}
                placeholder="주방, 에어프라이어, 리뷰"
                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text placeholder:text-subtext/50 focus:outline-none focus:border-primary/60 transition-colors"
              />
              <p className="text-subtext/50 text-xs mt-1">쉼표(,)로 구분합니다</p>
            </div>

            {/* Memo */}
            <div>
              <label className="block text-subtext text-xs mb-1.5">메모</label>
              <textarea
                value={form.memo}
                onChange={(e) => set('memo', e.target.value)}
                placeholder="이 영상에 대한 메모를 입력하세요..."
                rows={3}
                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-text placeholder:text-subtext/50 focus:outline-none focus:border-primary/60 transition-colors resize-none leading-relaxed"
              />
            </div>

            {/* Duplicate error */}
            {submitError && (
              <div className="flex items-center gap-2 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
                <AlertCircle size={15} className="flex-shrink-0" />
                {submitError}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-border flex gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 bg-background border border-border rounded-xl text-sm text-subtext hover:text-text transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-60"
            >
              <Plus size={15} />
              {saving ? '저장 중...' : '영상 추가'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
