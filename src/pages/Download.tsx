import { useState } from 'react'
import {
  ArrowLeft, Download as DownloadIcon, Loader2, CheckCircle2, XCircle,
  AlertTriangle, Link2, Clock, FlaskConical,
} from 'lucide-react'
import { useNavigationStore } from '@/stores/navigationStore'
import { useDashboardStore } from '@/stores/dashboardStore'
import { detectPlatform, normalizeDownloadUrl, isValidVideoUrl, downloadVideo } from '@/services/downloadService'
import type { DetectedPlatform } from '@/services/downloadService'

type Status = 'idle' | 'downloading' | 'success' | 'duplicate' | 'failed' | 'unsupported'

const PLATFORM_META: Record<DetectedPlatform, { label: string; color: string; bg: string }> = {
  douyin:      { label: 'Douyin',      color: 'text-pink-400',   bg: 'bg-pink-500/15' },
  xiaohongshu: { label: 'Xiaohongshu', color: 'text-red-400',    bg: 'bg-red-500/15' },
  kuaishou:    { label: 'Kuaishou',    color: 'text-amber-400',  bg: 'bg-amber-500/15' },
  unknown:     { label: '알 수 없음',  color: 'text-subtext',    bg: 'bg-border/40' },
}

export default function Download() {
  const { goBack } = useNavigationStore()
  const { loadVideos } = useDashboardStore()

  const [url, setUrl] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')
  const [log, setLog] = useState('')
  const [savedTitle, setSavedTitle] = useState('')

  const trimmedUrl = url.trim()
  const platform = detectPlatform(trimmedUrl)
  const normalizedUrl = normalizeDownloadUrl(trimmedUrl)
  const wasConverted = !!normalizedUrl && normalizedUrl !== trimmedUrl
  const isElectron = typeof window !== 'undefined' && !!window.electronAPI
  const isSupported = platform === 'douyin' || platform === 'xiaohongshu'
  const isVideoUrl = isValidVideoUrl(normalizedUrl, platform)
  const canDownload =
    isElectron && isSupported && isVideoUrl && status !== 'downloading'

  const handleDownload = async () => {
    if (status === 'downloading') return

    // Kuaishou — 준비 중
    if (platform === 'kuaishou') {
      setStatus('unsupported')
      setMessage('현재 yt-dlp 미지원으로 준비 중입니다.')
      setLog('')
      return
    }
    // 알 수 없는 URL
    if (platform === 'unknown') {
      setStatus('unsupported')
      setMessage('지원하지 않는 URL입니다. Douyin 또는 Xiaohongshu 영상 URL을 입력해주세요.')
      setLog('')
      return
    }
    if (!isElectron) {
      setStatus('failed')
      setMessage('Electron 환경에서만 다운로드할 수 있습니다.')
      setLog('')
      return
    }
    // 영상 URL이 아니면(검색 페이지 등) 차단
    if (!isVideoUrl) {
      setStatus('failed')
      setMessage('영상 링크를 입력해주세요. (예: https://www.douyin.com/video/{id})')
      setLog('')
      return
    }

    setStatus('downloading')
    setMessage('')
    setLog('')
    setSavedTitle('')

    const result = await downloadVideo(normalizedUrl, platform)
    setLog(result.log || '')

    if (result.success) {
      if (result.status === 'duplicate') {
        setStatus('duplicate')
        setMessage('이미 저장된 URL입니다. 중복 저장하지 않았습니다.')
      } else {
        setStatus('success')
        setSavedTitle(result.video?.title || '')
        setMessage('다운로드가 완료되어 홈에 저장되었습니다.')
        // 홈 화면 목록 갱신
        loadVideos()
      }
      return
    }

    // 실패 처리
    switch (result.reason) {
      case 'not_installed':
        setStatus('failed')
        setMessage('yt-dlp를 찾을 수 없습니다. yt-dlp를 설치하고 PATH에 등록해주세요.')
        break
      case 'unsupported':
        setStatus('unsupported')
        setMessage('지원하지 않는 플랫폼입니다.')
        break
      default:
        setStatus('failed')
        setMessage(result.error || '다운로드에 실패했습니다.')
    }
  }

  const handleReset = () => {
    setUrl('')
    setStatus('idle')
    setMessage('')
    setLog('')
    setSavedTitle('')
  }

  const pm = PLATFORM_META[platform]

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
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <DownloadIcon size={14} className="text-white" />
            </div>
            <span className="text-text font-semibold text-sm">영상 다운로드</span>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8 space-y-6">

        {/* URL input */}
        <section>
          <h2 className="text-subtext text-xs font-medium uppercase tracking-widest mb-3 px-1">영상 URL</h2>
          <div className="bg-card border border-border rounded-card p-5 space-y-4">
            <div className="relative">
              <Link2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtext" />
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && canDownload) handleDownload() }}
                placeholder="https://www.douyin.com/video/..."
                disabled={status === 'downloading'}
                className="w-full bg-background border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm text-text placeholder:text-subtext/50 focus:outline-none focus:border-primary/60 transition-colors disabled:opacity-60"
              />
            </div>

            {/* Detected platform + guidance */}
            {trimmedUrl && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-subtext text-xs">감지된 플랫폼</span>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${pm.bg} ${pm.color}`}>
                    {pm.label}
                  </span>
                  {platform === 'xiaohongshu' && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs bg-yellow-500/15 text-yellow-400 font-medium">
                      <FlaskConical size={10} /> BETA
                    </span>
                  )}
                </div>
                {wasConverted && (
                  <div className="flex items-start gap-2 text-xs">
                    <span className="text-subtext flex-shrink-0">변환된 영상 URL</span>
                    <span className="text-primary break-all font-mono">{normalizedUrl}</span>
                  </div>
                )}
              </div>
            )}

            {/* Platform-specific notes */}
            {platform === 'kuaishou' && (
              <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs">
                <Clock size={13} className="flex-shrink-0 mt-0.5" />
                <span>현재 yt-dlp 미지원으로 준비 중입니다.</span>
              </div>
            )}
            {platform === 'unknown' && url.trim() && (
              <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-border/30 border border-border text-subtext text-xs">
                <AlertTriangle size={13} className="flex-shrink-0 mt-0.5" />
                <span>지원하지 않는 URL입니다. Douyin 또는 Xiaohongshu 영상 URL을 입력해주세요.</span>
              </div>
            )}
            {platform === 'xiaohongshu' && (
              <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-yellow-500/8 border border-yellow-500/20 text-yellow-400/80 text-xs">
                <FlaskConical size={13} className="flex-shrink-0 mt-0.5" />
                <span>Xiaohongshu는 실험적(Beta) 지원입니다. 추출기 상태에 따라 실패할 수 있습니다.</span>
              </div>
            )}
            {isSupported && trimmedUrl && !isVideoUrl && (
              <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-border/30 border border-border text-subtext text-xs">
                <AlertTriangle size={13} className="flex-shrink-0 mt-0.5" />
                <span>영상 링크를 입력해주세요. (예: https://www.douyin.com/video/{'{id}'})</span>
              </div>
            )}

            {/* Download button */}
            <button
              onClick={handleDownload}
              disabled={!canDownload}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {status === 'downloading'
                ? <><Loader2 size={15} className="animate-spin" /> 다운로드 중...</>
                : <><DownloadIcon size={15} /> 다운로드</>
              }
            </button>

            {!isElectron && (
              <p className="text-subtext/50 text-xs text-center">
                다운로드는 Electron 앱에서만 동작합니다. (브라우저 미리보기에서는 비활성화)
              </p>
            )}

            {/* 쿠키 사용 안내 (상시 표시) */}
            <p className="text-subtext/50 text-xs leading-relaxed border-t border-border pt-3">
              💡 Chrome 쿠키 오류가 발생하면 Douyin 로그인 후 cookies.txt를{' '}
              <span className="font-mono text-subtext/70">data/cookies.txt</span>에 저장하세요.
              파일이 있으면 자동으로 우선 사용합니다.
            </p>
          </div>
        </section>

        {/* Status */}
        {status !== 'idle' && (
          <section>
            <h2 className="text-subtext text-xs font-medium uppercase tracking-widest mb-3 px-1">상태</h2>
            <div className="bg-card border border-border rounded-card p-5 space-y-4">
              <StatusRow status={status} message={message} savedTitle={savedTitle} />

              {/* 쿠키 오류 안내 */}
              {status === 'failed' && (
                <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs">
                  <AlertTriangle size={13} className="flex-shrink-0 mt-0.5" />
                  <span>Chrome 쿠키 오류가 발생하면 Douyin 로그인 후 cookies.txt를 <span className="font-mono">data/cookies.txt</span>에 저장하세요.</span>
                </div>
              )}

              {/* Log */}
              {log && (
                <div>
                  <p className="text-subtext text-xs mb-1.5">다운로드 로그</p>
                  <pre className="max-h-64 overflow-auto bg-background border border-border rounded-xl px-3 py-2.5 text-xs text-subtext/80 font-mono whitespace-pre-wrap leading-relaxed">
                    {log}
                  </pre>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                {status === 'success' && (
                  <button
                    onClick={goBack}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors"
                  >
                    홈에서 확인
                  </button>
                )}
                {status !== 'downloading' && (
                  <button
                    onClick={handleReset}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-background border border-border text-subtext text-sm hover:text-text transition-colors"
                  >
                    새 URL 입력
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

// ─── 상태 표시 행 ─────────────────────────────────────────────────────────────

function StatusRow({ status, message, savedTitle }: { status: Status; message: string; savedTitle: string }) {
  const meta = {
    downloading: { icon: <Loader2 size={16} className="animate-spin text-primary" />, label: '다운로드 중', cls: 'text-primary' },
    success:     { icon: <CheckCircle2 size={16} className="text-green-400" />,        label: '완료',       cls: 'text-green-400' },
    duplicate:   { icon: <AlertTriangle size={16} className="text-yellow-400" />,      label: '중복',       cls: 'text-yellow-400' },
    failed:      { icon: <XCircle size={16} className="text-red-400" />,               label: '실패',       cls: 'text-red-400' },
    unsupported: { icon: <Clock size={16} className="text-amber-400" />,               label: '지원 안 함', cls: 'text-amber-400' },
    idle:        { icon: null, label: '대기 중', cls: 'text-subtext' },
  }[status]

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex-shrink-0">{meta.icon}</div>
      <div className="min-w-0">
        <p className={`text-sm font-medium ${meta.cls}`}>{meta.label}</p>
        {status === 'downloading' && (
          <p className="text-subtext/60 text-xs mt-0.5">yt-dlp 실행 중입니다. 영상에 따라 시간이 걸릴 수 있습니다.</p>
        )}
        {savedTitle && status === 'success' && (
          <p className="text-text text-sm mt-1 truncate">{savedTitle}</p>
        )}
        {message && status !== 'success' && (
          <p className="text-subtext text-xs mt-1 leading-relaxed break-words">{message}</p>
        )}
        {message && status === 'success' && (
          <p className="text-subtext/70 text-xs mt-1">{message}</p>
        )}
      </div>
    </div>
  )
}
