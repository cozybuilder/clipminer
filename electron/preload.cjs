const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  videos: {
    create: (input) => ipcRenderer.invoke('videos:create', input),
    delete: (id) => ipcRenderer.invoke('videos:delete', id),
    /** DB 삭제 + 로컬 mp4/썸네일 파일 삭제 */
    deleteWithFiles: (id) => ipcRenderer.invoke('videos:deleteWithFiles', id),
    list: () => ipcRenderer.invoke('videos:list'),
    get: (id) => ipcRenderer.invoke('videos:get', id),
    toggleFavorite: (id) => ipcRenderer.invoke('videos:toggleFavorite', id),
    updateMemo: (id, memo) => ipcRenderer.invoke('videos:updateMemo', id, memo),
    updateTags: (id, tags) => ipcRenderer.invoke('videos:updateTags', id, tags),
    updateDownloadStatus: (id, status) => ipcRenderer.invoke('videos:updateDownloadStatus', id, status),
    updateLocalFilePath: (id, filePath) => ipcRenderer.invoke('videos:updateLocalFilePath', id, filePath),
    /** 제작 상태 토글 (제작완료 체크/해제 + 메모) */
    updateProduction: (id, isProduced, note) => ipcRenderer.invoke('videos:updateProduction', id, isProduced, note),
  },
  // ── 제작영상 관리 ────────────────────────────────────────────────────────────
  produced: {
    list: () => ipcRenderer.invoke('produced:list'),
    get: (id) => ipcRenderer.invoke('produced:get', id),
    create: (input) => ipcRenderer.invoke('produced:create', input),
    update: (id, input) => ipcRenderer.invoke('produced:update', id, input),
    delete: (id) => ipcRenderer.invoke('produced:delete', id),
  },
  dialog: {
    selectVideoFile: () => ipcRenderer.invoke('dialog:selectVideoFile'),
    /** cookies.txt 파일 선택 */
    selectCookiesFile: () => ipcRenderer.invoke('dialog:selectCookiesFile'),
  },
  shell: {
    openPath: (filePath) => ipcRenderer.invoke('shell:openPath', filePath),
    /** 탐색기에서 파일이 선택된 상태로 폴더 열기 */
    showItemInFolder: (filePath) => ipcRenderer.invoke('shell:showItemInFolder', filePath),
    /** 기본 브라우저로 URL 열기 (http/https 만 허용) */
    openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  },
  db: {
    getPath: () => ipcRenderer.invoke('db:getPath'),
  },
  // ── 사용자 설정 (cookies 경로 등) ────────────────────────────────────────────
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    set: (partial) => ipcRenderer.invoke('settings:set', partial),
  },
  // ── 환경 점검 (yt-dlp/ffmpeg/cookies/경로) ───────────────────────────────────
  app: {
    envCheck: () => ipcRenderer.invoke('app:envCheck'),
  },
  // ── 다운로드 (yt-dlp) ────────────────────────────────────────────────────────
  download: {
    /** URL을 yt-dlp로 다운로드하고 DB에 저장. platform: 'douyin' | 'xiaohongshu' */
    video: (url, platform) => ipcRenderer.invoke('download:video', url, platform),
  },
})
