// ── 전역 에러 핸들러 (가장 먼저 등록) ───────────────────────────────────────
// 처리되지 않은 예외/rejection이 Electron main process를 종료하는 것을 방지한다.
process.on('uncaughtException', (err) => {
  console.error('[MAIN] uncaughtException (앱 유지):', err?.message || err)
  console.error(err?.stack || '')
})

process.on('unhandledRejection', (reason, promise) => {
  console.error('[MAIN] unhandledRejection (앱 유지):', reason)
  // promise를 catch해서 이후 "unhandled" 경고가 반복되지 않도록 처리
  if (promise && typeof promise.catch === 'function') {
    promise.catch(() => {}) // suppress cascading warnings
  }
})

const { app, BrowserWindow, ipcMain, dialog, shell, protocol, net } = require('electron')
const path = require('path')
const fs = require('fs')
const { spawn } = require('child_process')
const { pathToFileURL } = require('url')
const {
  initDb, listVideos, getVideo, createVideo, deleteVideo,
  toggleFavorite, updateMemo, updateTags, getDbFilePath,
  updateDownloadStatus, updateLocalFilePath, updateProductionStatus,
  listProducedVideos, getProducedVideo, createProducedVideo, updateProducedVideo, deleteProducedVideo,
} = require('./database.cjs')
const { toKoreanTitle, extractHashtags } = require('./titleTranslate.cjs')

// ── 로컬 영상 재생용 커스텀 스킴(clip://) ──────────────────────────────────────
// dev 모드(렌더러가 http://localhost)에서는 webSecurity가 file:// 직접 로드를 차단한다.
// 다운로드한 로컬 mp4를 <video>로 재생하기 위해 clip:// 스킴을 권한 스킴으로 등록한다.
// (재생 전용 — hidden window/webview/다운로드 로직과 무관)
protocol.registerSchemesAsPrivileged([
  { scheme: 'clip', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
])

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

let dbPath = null
// 데이터 루트 디렉터리. 패키징 시 userData, 개발 시 프로젝트 ./data (whenReady에서 설정).
let appDataDir = null

// ── yt-dlp 출력 파싱 헬퍼 ──────────────────────────────────────────────────────
// --print-json 출력에서 마지막 JSON 라인을 찾아 파싱한다.
function parseDownloadInfo(stdout) {
  const lines = String(stdout).split(/\r?\n/)
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim()
    if (line.startsWith('{') && line.endsWith('}')) {
      try { return JSON.parse(line) } catch { /* 다음 줄 계속 탐색 */ }
    }
  }
  return null
}

// yt-dlp upload_date(YYYYMMDD) → YYYY-MM-DD. 없으면 오늘 날짜.
function formatUploadDate(yyyymmdd) {
  if (typeof yyyymmdd === 'string' && /^\d{8}$/.test(yyyymmdd)) {
    return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`
  }
  return new Date().toISOString().slice(0, 10)
}

// local_file_path(mp4) 기준으로 삭제 대상 파일 목록을 만든다.
// mp4 본체 + 동일 베이스명의 썸네일 이미지(.jpg/.jpeg/.webp/.png). (--write-thumbnail이 옆에 저장)
function collectVideoFiles(mp4Path) {
  const ext = path.extname(mp4Path)
  const base = ext ? mp4Path.slice(0, -ext.length) : mp4Path
  return [mp4Path, base + '.jpg', base + '.jpeg', base + '.webp', base + '.png']
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// 파일 삭제(재시도). 핸들 해제 지연으로 인한 EBUSY/EPERM/EACCES는 잠시 대기 후 재시도한다.
// 반환: 'missing'(없음) | 'deleted'(삭제됨) | 'failed'(잠겨서 실패)
async function deleteFileWithRetry(f, attempts = 3) {
  if (!fs.existsSync(f)) return 'missing'
  for (let i = 0; i < attempts; i++) {
    try {
      fs.unlinkSync(f)
      return 'deleted'
    } catch (err) {
      const code = err && err.code
      if (!fs.existsSync(f)) return 'deleted' // 레이스: 그새 삭제됨
      if (i < attempts - 1 && (code === 'EBUSY' || code === 'EPERM' || code === 'EACCES')) {
        await sleep(300) // 핸들 해제 대기 후 재시도
        continue
      }
      console.error('[deleteWithFiles] 파일 삭제 실패:', f, code || err)
      return 'failed'
    }
  }
  return fs.existsSync(f) ? 'failed' : 'deleted'
}

// ── 배포 환경 헬퍼 ─────────────────────────────────────────────────────────────
// yt-dlp 실행 경로: 패키징 시 내장(resources/bin/yt-dlp.exe) 우선, 없거나 개발이면 PATH의 'yt-dlp'.
function getYtDlpPath() {
  if (app.isPackaged) {
    const bundled = path.join(process.resourcesPath, 'bin', 'yt-dlp.exe')
    if (fs.existsSync(bundled)) return bundled
  }
  return 'yt-dlp'
}
function isYtDlpBundled() {
  return app.isPackaged && fs.existsSync(path.join(process.resourcesPath, 'bin', 'yt-dlp.exe'))
}

// 사용자 설정(JSON) — userData/data/settings.json. DB 스키마와 무관, cookiesPath 등 보관.
function getSettingsFile() { return path.join(appDataDir, 'settings.json') }
function readSettings() {
  try { return JSON.parse(fs.readFileSync(getSettingsFile(), 'utf-8')) } catch { return {} }
}
function writeSettings(obj) {
  try {
    fs.mkdirSync(appDataDir, { recursive: true })
    fs.writeFileSync(getSettingsFile(), JSON.stringify(obj, null, 2))
    return true
  } catch (err) {
    console.error('[settings] 저장 실패:', err?.message || err)
    return false
  }
}

// 다운로드 시 사용할 쿠키 경로 결정: 설정값 > userData/data/cookies.txt > 없음(브라우저 쿠키 폴백)
function resolveCookiesPath() {
  const s = readSettings()
  if (s.cookiesPath && fs.existsSync(s.cookiesPath)) return s.cookiesPath
  const def = path.join(appDataDir, 'cookies.txt')
  if (fs.existsSync(def)) return def
  return ''
}

// 명령 존재/버전 확인 (환경 점검용)
function checkCmd(cmd, args) {
  return new Promise((resolve) => {
    let out = ''
    let done = false
    const finish = (ok) => { if (!done) { done = true; resolve({ ok, version: out.split(/\r?\n/)[0].trim().slice(0, 80) }) } }
    try {
      const c = spawn(cmd, args, { windowsHide: true })
      c.on('error', () => finish(false))
      c.stdout.on('data', (d) => { out += d.toString() })
      c.stderr.on('data', (d) => { out += d.toString() })
      c.on('close', (code) => finish(code === 0))
    } catch { finish(false) }
  })
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#0F1117',
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  })

  if (isDev) {
    win.loadURL('http://localhost:5173')
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

app.whenReady().then(() => {
  // clip://local/<encoded-absolute-path> → 로컬 파일 스트리밍 (range 지원: net.fetch + file URL)
  protocol.handle('clip', async (request) => {
    const filePath = decodeURIComponent(new URL(request.url).pathname.replace(/^\/+/, ''))
    try {
      return await net.fetch(pathToFileURL(filePath).toString())
    } catch (err) {
      console.error('[clip] fetch 실패:', request.url, '→', filePath, '|', err?.message || err)
      return new Response('Not Found', { status: 404 })
    }
  })
  // 패키징 환경에서는 쓰기 가능한 userData 하위에 데이터 저장(설치 폴더는 읽기 전용일 수 있음).
  appDataDir = app.isPackaged
    ? path.join(app.getPath('userData'), 'data')
    : path.join(process.cwd(), 'data')
  dbPath = initDb(appDataDir)
  registerIpcHandlers()
  createWindow()
})

function registerIpcHandlers() {
  // ── 영상 관리 ──────────────────────────────────────────────────────────────
  ipcMain.handle('videos:create', (_, input) => createVideo(input))
  ipcMain.handle('videos:delete', (_, id) => deleteVideo(id))
  // videos:deleteWithFiles — 로컬 mp4/썸네일 파일 삭제 후 DB 행 삭제.
  //   파일이 없으면 무시. EBUSY(파일 사용 중)는 재시도(deleteFileWithRetry).
  //   재시도 후에도 파일이 잠겨 실패하면 DB 행은 삭제하지 않는다(엔트리·파일 일관성 유지) → reason: 'file_locked'.
  ipcMain.handle('videos:deleteWithFiles', async (_, id) => {
    const video = getVideo(id)
    const deleted = []
    const failed = []
    if (video && video.localFilePath) {
      for (const f of collectVideoFiles(video.localFilePath)) {
        const r = await deleteFileWithRetry(f)
        if (r === 'deleted') deleted.push(f)
        else if (r === 'failed') failed.push(f)
      }
    }
    // 파일이 사용 중이라 못 지웠으면 DB도 유지(영상이 목록에서 사라졌는데 파일만 남는 상황 방지)
    if (failed.length > 0) {
      return { success: false, reason: 'file_locked', deleted, failed }
    }
    const dbResult = deleteVideo(id)
    return { success: !!(dbResult && dbResult.success), deleted, failed }
  })
  ipcMain.handle('videos:list', () => listVideos())
  ipcMain.handle('videos:get', (_, id) => getVideo(id))
  ipcMain.handle('videos:toggleFavorite', (_, id) => toggleFavorite(id))
  ipcMain.handle('videos:updateMemo', (_, id, memo) => updateMemo(id, memo))
  ipcMain.handle('videos:updateTags', (_, id, tags) => updateTags(id, tags))
  ipcMain.handle('videos:updateDownloadStatus', (_, id, status) => updateDownloadStatus(id, status))
  ipcMain.handle('videos:updateLocalFilePath', (_, id, filePath) => updateLocalFilePath(id, filePath))
  ipcMain.handle('videos:updateProduction', (_, id, isProduced, note) => updateProductionStatus(id, isProduced, note))

  // ── 제작영상 관리 (produced_videos) ──────────────────────────────────────────
  ipcMain.handle('produced:list', () => listProducedVideos())
  ipcMain.handle('produced:get', (_, id) => getProducedVideo(id))
  ipcMain.handle('produced:create', (_, input) => createProducedVideo(input))
  ipcMain.handle('produced:update', (_, id, input) => updateProducedVideo(id, input))
  ipcMain.handle('produced:delete', (_, id) => deleteProducedVideo(id))

  // ── 다이얼로그 / 셸 ────────────────────────────────────────────────────────
  ipcMain.handle('dialog:selectVideoFile', async () => {
    const result = await dialog.showOpenDialog({
      title: '영상 파일 선택',
      filters: [
        { name: '영상 파일', extensions: ['mp4', 'mov', 'avi', 'mkv', 'webm'] },
        { name: '모든 파일', extensions: ['*'] },
      ],
      properties: ['openFile'],
    })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })
  ipcMain.handle('shell:openPath', (_, filePath) => shell.openPath(filePath))
  // shell:showItemInFolder — 탐색기에서 해당 파일이 선택된 상태로 폴더 열기
  ipcMain.handle('shell:showItemInFolder', (_, filePath) => {
    shell.showItemInFolder(String(filePath))
    return { success: true }
  })
  // shell:openExternal — 기본 브라우저로 URL 열기 (VideoPreviewModal 원본 페이지 열기 버튼)
  // http/https 만 허용, 그 외 프로토콜은 차단
  ipcMain.handle('shell:openExternal', async (_, url) => {
    try {
      const parsed = new URL(String(url))
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        console.warn('[MAIN] shell:openExternal 차단 — 허용되지 않는 프로토콜:', parsed.protocol)
        return { success: false, reason: 'blocked_protocol' }
      }
      await shell.openExternal(parsed.href)
      return { success: true }
    } catch (err) {
      console.error('[MAIN] shell:openExternal 오류:', err?.message || err)
      return { success: false, reason: 'error' }
    }
  })
  ipcMain.handle('db:getPath', () => dbPath)

  // ── 사용자 설정 (settings.json) ──────────────────────────────────────────────
  ipcMain.handle('settings:get', () => readSettings())
  ipcMain.handle('settings:set', (_, partial) => {
    const next = { ...readSettings(), ...(partial || {}) }
    return { success: writeSettings(next), settings: next }
  })

  // ── cookies.txt 파일 선택 ────────────────────────────────────────────────────
  ipcMain.handle('dialog:selectCookiesFile', async () => {
    const result = await dialog.showOpenDialog({
      title: 'cookies.txt 선택',
      filters: [
        { name: 'cookies', extensions: ['txt'] },
        { name: '모든 파일', extensions: ['*'] },
      ],
      properties: ['openFile'],
    })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })

  // ── 첫 실행/환경 점검 ────────────────────────────────────────────────────────
  // yt-dlp(내장/PATH)·ffmpeg(PATH)·cookies·다운로드 폴더·DB 경로 상태를 반환한다.
  ipcMain.handle('app:envCheck', async () => {
    const [yt, ff] = await Promise.all([
      checkCmd(getYtDlpPath(), ['--version']),
      checkCmd('ffmpeg', ['-version']),
    ])
    const cookiesPath = resolveCookiesPath()
    return {
      ytdlp: { found: yt.ok, version: yt.version, source: isYtDlpBundled() ? 'bundled' : 'path' },
      ffmpeg: { found: ff.ok, version: ff.version },
      cookies: { configured: !!cookiesPath, path: cookiesPath },
      downloadDir: path.join(appDataDir, 'downloads'),
      dbPath,
    }
  })

  // ── 다운로드 (yt-dlp) ────────────────────────────────────────────────────────
  // download:video — URL을 yt-dlp로 다운로드한 뒤 videos 테이블에 저장한다.
  //   지원: Douyin(1순위), Xiaohongshu(Beta). Kuaishou/unknown은 미지원 즉시 반환.
  //   진행률/큐/스트리밍 로그 없음 — 완료 시 전체 로그와 결과를 한 번에 반환한다.
  //   data/downloads 폴더가 없으면 생성하며, child_process(spawn)로 yt-dlp를 실행한다.
  ipcMain.handle('download:video', async (_, url, platform) => {
    if (platform !== 'douyin' && platform !== 'xiaohongshu') {
      return { success: false, reason: 'unsupported', log: '' }
    }

    const downloadsDir = path.join(appDataDir, 'downloads')
    try {
      fs.mkdirSync(downloadsDir, { recursive: true })
    } catch (err) {
      return {
        success: false,
        reason: 'spawn_error',
        error: `다운로드 폴더 생성 실패: ${err?.message || err}`,
        log: '',
      }
    }

    const outTemplate = path.join(downloadsDir, '%(title)s.%(ext)s')

    // 쿠키 우선순위: 설정된 cookies.txt > userData/data/cookies.txt > (없으면) 쿠키 없이 실행.
    // Chrome 브라우저 쿠키 자동 사용은 비활성화(패키징 환경에서 DB 복사/복호화 실패 — DPAPI).
    const cookiesPath = resolveCookiesPath()
    const cookieArgs = cookiesPath ? ['--cookies', cookiesPath] : []
    const cookieLog = cookiesPath
      ? `쿠키 방식: cookies.txt\n쿠키 파일: ${cookiesPath}`
      : '쿠키 방식: 없음 (설정에서 cookies.txt 지정 가능)'

    const ytDlp = getYtDlpPath()
    const args = [
      String(url),
      ...cookieArgs,
      '-o', outTemplate,
      '--write-thumbnail',
      '--print-json',
    ]

    return new Promise((resolve) => {
      let settled = false
      const done = (result) => { if (!settled) { settled = true; resolve(result) } }
      let stdout = ''
      let stderr = ''
      // 반환 로그 맨 앞에 사용한 쿠키 방식을 표시한다.
      const withCookieLog = (body) => `${cookieLog}\n\n${String(body || '').trim()}`.trim()

      const child = spawn(ytDlp, args, { windowsHide: true })

      child.on('error', (err) => {
        // ENOENT → yt-dlp를 찾을 수 없음(내장 누락 또는 PATH 없음)
        done({
          success: false,
          reason: err.code === 'ENOENT' ? 'not_installed' : 'spawn_error',
          error: err?.message || String(err),
          log: withCookieLog(stderr),
        })
      })

      child.stdout.on('data', (d) => { stdout += d.toString() })
      child.stderr.on('data', (d) => { stderr += d.toString() })

      child.on('close', (code) => {
        const log = withCookieLog(`${stdout}\n${stderr}`)
        if (code !== 0) {
          let error = stderr.trim() || `yt-dlp 종료 코드 ${code}`
          // 쿠키 없이 실행 중 실패 → cookies.txt 지정 안내
          if (!cookiesPath) {
            error = `${error}\n\nDouyin 다운로드가 실패하면 설정에서 cookies.txt를 지정해주세요.`
          }
          done({ success: false, reason: 'download_failed', error, log })
          return
        }

        const info = parseDownloadInfo(stdout)
        if (!info) {
          done({
            success: false,
            reason: 'download_failed',
            error: 'yt-dlp 출력(JSON)을 해석하지 못했습니다.',
            log,
          })
          return
        }

        const filepath =
          (info.requested_downloads && info.requested_downloads[0] && info.requested_downloads[0].filepath) ||
          info._filename || info.filename || ''
        const title = info.title || info.id || '제목 없음'
        const thumbnailUrl = info.thumbnail || ''
        const uploadedAt = formatUploadDate(info.upload_date)
        const webpageUrl = info.webpage_url || String(url)

        try {
          // 다운로드 제목(중국어 원본) → 한국어 관리용 제목 + 해시태그 추출 (createVideo 호출 직전)
          const koTitle = toKoreanTitle(title)
          const hashtags = extractHashtags(title)
          const createResult = createVideo({
            platform,
            video_url: webpageUrl,
            title,
            original_title: title,
            translated_title: koTitle,
            product_name: '',
            thumbnail_url: thumbnailUrl,
            views_count: 0,
            likes_count: 0,
            comments_count: 0,
            uploaded_at: uploadedAt,
            memo: '',
            tags: hashtags,
          })

          // 중복 URL → 다운로드 파일은 남기되 DB 재저장은 하지 않음
          if (createResult.error === 'duplicate') {
            done({ success: true, status: 'duplicate', video: createResult.video, log })
            return
          }

          const id = createResult.video.id
          if (filepath) updateLocalFilePath(id, filepath)
          const finalVideo = updateDownloadStatus(id, 'downloaded') // download_status + downloaded_at 갱신
          done({ success: true, status: 'ok', video: finalVideo, log })
        } catch (err) {
          done({
            success: false,
            reason: 'download_failed',
            error: `DB 저장 실패: ${err?.message || err}`,
            log,
          })
        }
      })
    })
  })
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
