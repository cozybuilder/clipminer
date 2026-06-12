import {
  ArrowLeft, Database, Info, Trash2, Film,
  CheckCircle2, XCircle, MinusCircle, RefreshCw, FolderOpen, KeyRound,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { useNavigationStore } from '@/stores/navigationStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { PLATFORMS, SORT_OPTIONS } from '@/constants/platforms'
import { videoService } from '@/services/videoService'
import type { Platform, SortOption } from '@/types/video'
import type { EnvCheckResult } from '@/types/electron'

const isElectron = typeof window !== 'undefined' && !!window.electronAPI

// ─── Settings 페이지 ──────────────────────────────────────────────────────────

export default function Settings() {
  const { goBack } = useNavigationStore()
  const {
    defaultPlatform, defaultSort,
    setDefaultPlatform, setDefaultSort,
  } = useSettingsStore()

  const [resetConfirm, setResetConfirm] = useState(false)
  const [dbPath, setDbPath] = useState<string>('')

  // 환경 점검 / 쿠키 설정
  const [env, setEnv] = useState<EnvCheckResult | null>(null)
  const [envLoading, setEnvLoading] = useState(false)
  const [cookiesPath, setCookiesPath] = useState('')

  const refreshEnv = async () => {
    if (!isElectron) return
    setEnvLoading(true)
    try {
      const [e, s] = await Promise.all([
        window.electronAPI!.app.envCheck(),
        window.electronAPI!.settings.get(),
      ])
      setEnv(e)
      setCookiesPath(s.cookiesPath || '')
    } finally {
      setEnvLoading(false)
    }
  }

  useEffect(() => {
    videoService.getDbPath().then(setDbPath)
    refreshEnv()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSelectCookies = async () => {
    if (!isElectron) return
    const file = await window.electronAPI!.dialog.selectCookiesFile()
    if (file) {
      await window.electronAPI!.settings.set({ cookiesPath: file })
      setCookiesPath(file)
      refreshEnv()
    }
  }

  const handleClearCookies = async () => {
    if (!isElectron) return
    await window.electronAPI!.settings.set({ cookiesPath: '' })
    setCookiesPath('')
    refreshEnv()
  }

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

        {/* 환경 점검 */}
        {isElectron && (
          <section>
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="text-subtext text-xs font-medium uppercase tracking-widest">환경 점검</h2>
              <button
                onClick={refreshEnv}
                disabled={envLoading}
                className="flex items-center gap-1 text-subtext/60 hover:text-subtext transition-colors text-xs disabled:opacity-40"
              >
                <RefreshCw size={11} className={envLoading ? 'animate-spin' : ''} />
                새로고침
              </button>
            </div>
            <div className="bg-card border border-border rounded-card divide-y divide-border">
              <EnvRow
                label="yt-dlp"
                status={env ? (env.ytdlp.found ? 'ok' : 'fail') : 'loading'}
                detail={env ? (env.ytdlp.found ? `${env.ytdlp.version} · ${env.ytdlp.source === 'bundled' ? '내장' : 'PATH'}` : '찾을 수 없음') : '확인 중...'}
              />
              <EnvRow
                label="ffmpeg"
                status={env ? (env.ffmpeg.found ? 'ok' : 'warn') : 'loading'}
                detail={env ? (env.ffmpeg.found ? env.ffmpeg.version : '미설치 — 병합 다운로드 시 필요 (PATH 설치 권장)') : '확인 중...'}
              />
              <EnvRow
                label="cookies.txt"
                status={env ? (env.cookies.configured ? 'ok' : 'none') : 'loading'}
                detail={env ? (env.cookies.configured ? env.cookies.path : '미설정 — Chrome 브라우저 쿠키 사용') : '확인 중...'}
              />
              <div className="flex items-center justify-between px-5 py-3.5">
                <span className="text-text text-sm">다운로드 폴더</span>
                <span className="text-subtext/60 text-xs font-mono truncate max-w-[18rem] text-right">{env?.downloadDir || '...'}</span>
              </div>
            </div>
          </section>
        )}

        {/* 쿠키 설정 */}
        {isElectron && (
          <section>
            <h2 className="text-subtext text-xs font-medium uppercase tracking-widest mb-3 px-1">쿠키 설정</h2>
            <div className="bg-card border border-border rounded-card p-5 space-y-3">
              <div className="flex items-start gap-3">
                <KeyRound size={16} className="text-subtext flex-shrink-0 mt-0.5" />
                <p className="text-subtext text-xs leading-relaxed">
                  Chrome 쿠키 복호화(DPAPI) 오류가 발생하면, 브라우저에서 내보낸{' '}
                  <span className="font-mono text-subtext/80">cookies.txt</span>를 지정해 사용할 수 있습니다.
                  파일은 앱에 포함되지 않고 <strong>경로만 저장</strong>됩니다.
                </p>
              </div>
              {cookiesPath ? (
                <p className="text-text text-xs font-mono break-all bg-background rounded-lg px-3 py-2 border border-border" title={cookiesPath}>
                  {cookiesPath}
                </p>
              ) : (
                <p className="text-subtext/50 text-sm">설정된 cookies.txt 없음</p>
              )}
              <div className="flex gap-2">
                <button
                  onClick={handleSelectCookies}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors"
                >
                  <FolderOpen size={14} />
                  cookies.txt 선택
                </button>
                {cookiesPath && (
                  <button
                    onClick={handleClearCookies}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-background border border-border text-subtext text-sm hover:text-text transition-colors"
                  >
                    해제
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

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

// ─── 환경 점검 행 ─────────────────────────────────────────────────────────────

type EnvStatus = 'ok' | 'fail' | 'warn' | 'none' | 'loading'

function EnvRow({ label, status, detail }: { label: string; status: EnvStatus; detail: string }) {
  const icon =
    status === 'ok' ? <CheckCircle2 size={15} className="text-green-400" />
    : status === 'fail' ? <XCircle size={15} className="text-red-400" />
    : status === 'warn' ? <XCircle size={15} className="text-yellow-400" />
    : <MinusCircle size={15} className="text-subtext/50" />

  return (
    <div className="flex items-center justify-between px-5 py-3.5 gap-3">
      <div className="flex items-center gap-3 flex-shrink-0">
        {icon}
        <span className="text-text text-sm font-medium">{label}</span>
      </div>
      <span className="text-subtext/70 text-xs font-mono truncate max-w-[20rem] text-right">{detail}</span>
    </div>
  )
}
