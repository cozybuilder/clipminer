import {
  ArrowLeft, Database, Info, Trash2, Film,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { useNavigationStore } from '@/stores/navigationStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { PLATFORMS, SORT_OPTIONS } from '@/constants/platforms'
import { videoService } from '@/services/videoService'
import type { Platform, SortOption } from '@/types/video'

// ─── Settings 페이지 ──────────────────────────────────────────────────────────

export default function Settings() {
  const { goBack } = useNavigationStore()
  const {
    defaultPlatform, defaultSort,
    setDefaultPlatform, setDefaultSort,
  } = useSettingsStore()

  const [resetConfirm, setResetConfirm] = useState(false)
  const [dbPath, setDbPath] = useState<string>('')

  useEffect(() => {
    videoService.getDbPath().then(setDbPath)
  }, [])

  const handleReset = () => {
    if (resetConfirm) setResetConfirm(false)
    else {
      setResetConfirm(true)
      setTimeout(() => setResetConfirm(false), 4000)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-2xl mx-auto px-6 py-4 flex items-center gap-4">
          <button onClick={goBack} className="flex items-center gap-2 text-subtext hover:text-text transition-colors">
            <ArrowLeft size={18} />
            <span className="text-sm">대시보드</span>
          </button>
          <div className="flex-1" />
          <span className="text-text font-semibold">Settings</span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8 space-y-6">

        {/* App info */}
        <section>
          <h2 className="text-subtext text-xs font-medium uppercase tracking-widest mb-3 px-1">앱 정보</h2>
          <div className="bg-card border border-border rounded-card divide-y divide-border">
            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
                  <Film size={16} className="text-white" />
                </div>
                <span className="text-text text-sm font-medium">ClipMiner</span>
              </div>
              <span className="text-subtext text-sm">v0.5.0</span>
            </div>
            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <Database size={16} className="text-subtext" />
                <span className="text-text text-sm">DB 저장 방식</span>
              </div>
              <span className="text-subtext text-sm">Local SQLite</span>
            </div>
            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <Info size={16} className="text-subtext" />
                <span className="text-text text-sm">DB 위치</span>
              </div>
              <span className="text-subtext/60 text-xs font-mono truncate max-w-xs text-right">
                {dbPath || '불러오는 중...'}
              </span>
            </div>
          </div>
        </section>

        {/* Default platform */}
        <section>
          <h2 className="text-subtext text-xs font-medium uppercase tracking-widest mb-3 px-1">기본 플랫폼</h2>
          <div className="bg-card border border-border rounded-card p-5">
            <p className="text-subtext text-xs mb-4">앱 시작 시 기본으로 선택될 플랫폼을 설정합니다.</p>
            <div className="flex gap-2 flex-wrap">
              {PLATFORMS.map((p) => (
                <button
                  key={p.value}
                  onClick={() => setDefaultPlatform(p.value as Platform | 'all')}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors border ${
                    defaultPlatform === p.value
                      ? 'bg-primary border-primary text-white'
                      : 'bg-background border-border text-subtext hover:text-text hover:border-border/80'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Default sort */}
        <section>
          <h2 className="text-subtext text-xs font-medium uppercase tracking-widest mb-3 px-1">기본 정렬</h2>
          <div className="bg-card border border-border rounded-card p-5">
            <p className="text-subtext text-xs mb-4">앱 시작 시 기본으로 적용될 정렬 기준을 설정합니다.</p>
            <div className="flex gap-2 flex-wrap">
              {SORT_OPTIONS.map((s) => (
                <button
                  key={s.value}
                  onClick={() => setDefaultSort(s.value as SortOption)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors border ${
                    defaultSort === s.value
                      ? 'bg-primary border-primary text-white'
                      : 'bg-background border-border text-subtext hover:text-text hover:border-border/80'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Data reset */}
        <section>
          <h2 className="text-subtext text-xs font-medium uppercase tracking-widest mb-3 px-1">데이터 관리</h2>
          <div className="bg-card border border-border rounded-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-text text-sm font-medium mb-1">데이터 초기화</p>
                <p className="text-subtext text-xs leading-relaxed">
                  저장된 모든 영상, 태그, 메모 데이터를 삭제합니다.<br />
                  이 작업은 되돌릴 수 없습니다.
                </p>
                {resetConfirm && (
                  <p className="text-red-400 text-xs mt-2 font-medium">
                    한 번 더 클릭하면 초기화됩니다. (현재 버전에서는 실제 삭제되지 않습니다)
                  </p>
                )}
              </div>
              <button
                onClick={handleReset}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors flex-shrink-0 border ${
                  resetConfirm
                    ? 'bg-red-500/20 border-red-500/50 text-red-400 hover:bg-red-500/30'
                    : 'bg-background border-border text-subtext hover:text-red-400 hover:border-red-500/40'
                }`}
              >
                <Trash2 size={14} />
                {resetConfirm ? '확인' : '초기화'}
              </button>
            </div>
          </div>
        </section>

      </main>
    </div>
  )
}
