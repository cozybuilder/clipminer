# DECISIONS

프로젝트 초기에 결정된 중요한 사항을 기록한다.

---

## 2026-06-13

### 배포 환경 — yt-dlp 내장 / ffmpeg 외부 / cookies 설정

- **yt-dlp 내장**: `extraResources`로 `resources/bin/yt-dlp.exe`(~17MB) 번들 → PATH 의존 제거. 패키징 시 내장 우선, 개발 시 PATH.
- **ffmpeg 비번들**: ffmpeg.exe가 ~190MB로 과대 → 번들하지 않고 시스템 PATH 사용 + `USER_GUIDE.md` 안내. (yt-dlp가 PATH의 ffmpeg 자동 사용)
- **cookies.txt 설정**: 사용자가 경로를 지정해 사용. `userData/data/settings.json`에 **경로만** 저장(파일/민감정보는 비번들). DB 스키마는 변경하지 않음.
- **환경 점검**: `app:envCheck` IPC로 yt-dlp/ffmpeg/cookies/경로 상태를 설정 화면에 표시.
- **설치형**: NSIS(`dist:installer`, 1-click per-user) + 포터블(`dist`, win-unpacked) 두 형태 제공.

### Windows 실행파일 패키징 방식

- 패키징 도구: **electron-builder** (Windows x64).
- 1차 목표는 설치형이 아닌 **바로 실행 가능한 폴더**(`dir` 타겟) → `release/win-unpacked/ClipMiner.exe`. 설치형(NSIS)은 `dist:installer`로 별도 제공.
- **데이터 경로 분기**: 패키징 시 `app.getPath('userData')/data`(쓰기 가능), 개발 시 `./data`. 설치 폴더가 읽기 전용일 수 있어 DB·다운로드·로컬 파일 경로를 userData로 이전. `app.isPackaged` 기준 분기.
- **에셋 경로**: `vite base: './'` — file:// 로드 환경에서 상대경로로 처리(화이트스크린 방지).
- **네이티브 모듈**: `better-sqlite3`는 `asarUnpack`으로 asar 밖에 두고, `npmRebuild: false`로 현 Electron 36 빌드를 재사용(toolchain 의존 회피).
- **외부 도구**: yt-dlp/ffmpeg는 번들하지 않고 시스템 PATH 의존. 다운로드 기능은 사용자 환경에 yt-dlp 설치 전제.

---

## 2026-06-11

### 1. 프로젝트명 확정

- 프로젝트 영문명: **ClipMiner**
- 개발 위치: `C:\projects\ClipMiner`

---

### 2. 문서 중심 개발 방식 채택

기억에 의존하지 않고 문서에 의존한다.

작성 순서: `기준정보.md` → `기능정의서.md` → `DB설계서.md` → 개발

---

### 3. v0.1.0 지원 플랫폼 확정

v0.1.0에서는 다음 플랫폼만 우선 지원한다.

| 플랫폼 | v0.1.0 |
|--------|--------|
| Douyin | 지원 |
| Xiaohongshu | 지원 |
| TikTok | 제외 |
| Instagram | 제외 |
| YouTube | 제외 |
| 국내 플랫폼 | 제외 |

TikTok, Instagram, YouTube 및 국내 플랫폼은 저작권 및 플랫폼 정책 리스크를 고려하여 제외한다.

---

### 4. 로컬 SQLite DB 사용 결정

- v0.1.0은 로컬 SQLite DB를 사용한다.
- 서버 및 클라우드 DB는 사용하지 않는다.
- 로그인 기능도 제외한다.
- 향후 SaaS 확장 시 PostgreSQL 이전 가능성을 고려한다.

---

### 5. 자동 다운로드 기능 제외

ClipMiner는 불법 다운로드 도구가 아니다.

- v0.1.0에서는 자동 다운로드 기능을 제외한다.
- 공개된 해외 영상의 탐색, 관리, 분석 중심으로 개발한다.

---

### 6. AI 기능은 향후 버전으로 보류

AI 제품 분석, AI 제목 생성, AI 자막 생성 등은 v0.1.0에서 제외한다.

먼저 영상 탐색, 저장, 관리 기능을 안정화한다.

---

### 7. 개인용 도구에서 SaaS 확장 가능 구조로 설계

- 초기에는 CozyBuilder 개인 사용을 우선한다.
- 향후 쇼핑쇼츠 제작자용 SaaS 또는 설치형 프로그램으로 확장 가능하도록 구조를 유지한다.

---

### 8. 다운로드 자동화가 아닌 다운로드 관리 기능으로 구현

자동 다운로드, 로그인 우회, DRM 우회, 플랫폼 제한 우회 기능을 요청받았으나, ClipMiner의 법적·윤리적 원칙에 따라 다음과 같이 결정한다.

**결정**

- 자동 다운로드, 로그인 우회, DRM 우회, 플랫폼 제한 우회는 영구 제외한다.
- 대신 **다운로드 관리** 기능으로 구현한다.
  - 사용자가 직접 다운로드한 파일의 로컬 경로를 등록
  - 다운로드 상태(미다운로드 / 다운로드 완료 / 편집 중 / 업로드 완료 / 제외) 수동 추적
  - 다운로드 완료 날짜 자동 기록
  - 외부 다운로드 페이지를 브라우저에서 열기 (로그인/자동화 없음)

**이유**

- 플랫폼의 이용약관 위반 방지
- 저작권법 및 관련 법규 준수
- 무단 대량 다운로드로 인한 법적 리스크 방지
- ClipMiner는 영상 탐색·관리 도구이지 불법 다운로드 도구가 아님

**적용 범위**

이 결정은 향후 모든 버전에서도 유지된다. 자동화 다운로드 관련 기능 요청이 있더라도 이 결정을 우선한다.

---

### 9. 영상 추가·삭제 기능 수동 입력 방식으로 구현

자동 크롤링·스크래핑 없이 사용자가 직접 영상 정보를 입력하는 방식으로 구현한다.

**결정**

- 영상 추가: URL, 제목, 제품명, 썸네일, 지표, 태그, 메모를 직접 입력
- 영상 삭제: 2단계 확인으로 실수 삭제 방지
- URL 중복 등록 방지로 데이터 무결성 유지

**이유**

- 자동 크롤링은 플랫폼 이용약관 위반 가능성이 있음
- 초기 버전에서는 수동 입력으로 신뢰성 있는 데이터 관리 우선

---

### 10. Electron IPC 구조 — contextBridge + invoke/handle 패턴 채택

보안을 위해 `nodeIntegration: false`, `contextIsolation: true`를 유지하며, `contextBridge`를 통해 허용된 API만 renderer에 노출한다.

**결정**

- `ipcMain.handle` / `ipcRenderer.invoke` 패턴 사용
- `window.electronAPI`를 통해 renderer가 DB·다이얼로그·셸 접근
- preload.cjs에서 허용 목록 명시적 관리

**이유**

- Electron 보안 권고사항 준수
- renderer에서 직접 Node.js 접근 방지
- 브라우저 모드 fallback과의 일관성 유지 (`isElectron` 체크)

---

### 11. 프로젝트 핵심 기능을 "수동 관리"에서 "검색 수집"으로 재정의 (2026-06-11)

초기 구현(v0.1~v0.3)에서는 수동 추가 중심으로 개발했으나, 프로젝트 방향을 재정의한다.

**결정**

ClipMiner의 핵심 가치는 **"검색어 기반 해외 플랫폼 영상 수집"** 이다.

- 사용자가 검색어를 입력하면 Douyin, Xiaohongshu에서 관련 영상을 조회
- 조회수/좋아요/댓글 기준으로 정렬하여 표시
- 검색 결과에서 영상을 선택해 DB에 저장
- 수동 추가·메모·태그·다운로드 관리는 보조 기능으로 유지

**기능 우선순위 변경**

| 기능 | 이전 분류 | 변경 후 분류 |
|------|----------|-------------|
| 검색어 기반 영상 수집 | 미정 | 핵심 (v0.4 최우선) |
| 수동 영상 추가 | 핵심 | 보조 |
| 태그/메모 편집 | 핵심 | 보조 |
| 다운로드 상태 관리 | 핵심 | 보조 |
| 즐겨찾기 | 핵심 | 보조 |

**v0.4 Search Collector 구현 방향**

1. Phase 1 — MockSearchService로 UI·흐름 먼저 완성
2. Phase 2 — Adapter 구조 설계 (플랫폼별 응답 정규화)
3. Phase 3 — 실제 플랫폼 검색 연동 (이용약관 검토 후)

**변하지 않는 원칙**

- 로그인 우회, DRM 우회, 자동 크롤링, 플랫폼 제한 우회는 Phase 3 포함 모든 단계에서 제외한다.
- 공식 API 또는 허용된 범위 내에서만 연동을 구현한다.

---

### 12. 검색 서비스를 Adapter 패턴으로 설계 (2026-06-11)

---

### 13. Douyin 검색 — CDP 비활성화, DOM-only 추출 방식 채택 (2026-06-11)

**배경**

Electron에서 `webContents.debugger.attach()`를 호출하면 Chromium 네이티브 크래시가 발생한다 (exit code 4294930435, crashpad not connected). CDP(Chrome DevTools Protocol)를 통한 Network/DOM 접근은 사용할 수 없다.

**결정**

- CDP 완전 비활성화 — `webContents.debugger` 일체 사용 금지
- 검색 결과 추출 방식: `webContents.executeJavaScript()` + DOM 파싱만 사용
- `waitForSelector()` 대신 고정 지연(`sleep`) + DOM 확인 방식 사용
- hidden BrowserWindow에 `loadURL()` → `sleep(RENDER_WAIT_MS)` → `executeJavaScript(DOM_EXTRACT_SCRIPT)` 순서

**이유**

- CDP 사용 시 앱이 즉시 크래시되어 사용 불가
- DOM-only 방식으로 Douyin 실제 검색 1차 성공 확인
- `executeJavaScript()`는 Electron 공식 지원 기능으로 안정적

**적용 범위**

`electron/search/douyinExtractor.cjs`, `electron/search/xiaohongshuExtractor.cjs` 및 향후 추가될 모든 플랫폼 추출기

---

### 14. Xiaohongshu 실제 검색 — 실험 기능으로 격리 (2026-06-11)

**배경**

`persist:xiaohongshu` 파티션에 `web_session` 쿠키가 정상 저장되어 있음에도 XHS `/explore` 페이지에서 로그인 모달이 visible 상태로 표시된다. Electron WebContents가 XHS 서버에 의해 비정상 클라이언트로 분류되는 것으로 추정 (HMAC 서명 누락, device fingerprint 불일치, anti-bot JS 감지 등).

**결론**

XHS 실제 검색은 현재 구조로는 신뢰할 수 없음.

**결정**

- XHS 실제 검색: `xhsExperimentalSearch` 토글로 격리, 기본값 `false`
- Settings > "실험적 기능" 섹션에서만 활성화 가능
- 활성화해도 결과 0건이면 자동으로 Mock 폴백
- XHS 세션 상태 표시는 `valid` / `tentative` / `invalid` 3단계로 유지 (로그인 여부 UI 피드백)
- 근본 해결 방안은 `REAL_SEARCH_RESEARCH.md`에 문서화 후 v0.6 이후 검토

**이유**

- 반복 테스트로 인한 계정 제한 위험 방지
- 불안정한 기능을 기본 활성화하면 사용자 경험 저하
- Douyin 실제 검색 안정화 우선

---

### 15. 외부 앱 프로토콜 차단 — hidden BrowserWindow 보안 강화 (2026-06-11)

**배경**

Douyin 검색 결과 페이지에는 `bytedance://`, `snssdk1128://`, `aweme://`, `douyin://` 등 OS 앱을 실행하는 딥링크가 포함된다. hidden BrowserWindow에서 이 링크가 실행되면 OS가 외부 앱을 열려고 시도하거나 "앱을 찾을 수 없음" 팝업을 표시한다.

**결정**

`platformSearch.cjs`의 `_createHiddenWindow()`에 3중 차단 추가:

1. `setWindowOpenHandler` → `{ action: 'deny' }` (window.open 방식)
2. `will-navigate` → `event.preventDefault()` (앱 링크 이동 시도 차단, 가장 강력)
3. `did-fail-load` → 앱 링크 로드 실패 로그 무시 (ERR_ABORTED 노이즈 제거)

**이유**

- hidden window는 사용자에게 보이지 않으므로 외부 앱 실행은 의도치 않은 동작
- OS 팝업이 뜨면 사용자가 앱 충돌로 오해할 수 있음
- `will-navigate`에서 `preventDefault()`하면 Chromium이 해당 navigation 자체를 취소하므로 가장 효과적

**적용 범위**

`electron/search/platformSearch.cjs` — `_createHiddenWindow()` 함수. Douyin / XHS 양쪽 모두 적용.

---

### 16. v0.6 다운로드 기능 — 1차 방식 A (외부 브라우저 열기) 채택 (2026-06-11)

**결정**

v0.6 다운로드 기능의 1차 구현 방식으로 **방식 A (외부 브라우저 열기 + URL 복사 + 수동 완료 표시)**를 채택한다.

- `shell.openExternal(video_url)` — 기본 브라우저로 영상 URL 열기
- `navigator.clipboard.writeText(video_url)` — URL 클립보드 복사
- 수동 "완료" 표시 → DB `download_status = 'completed'` 갱신

**이유**

- 구현 난이도 낮음 (신규 의존성 없음)
- ClipMiner는 다운로드 자동화 도구가 아님 → 사용자가 직접 진행
- yt-dlp 연동(방식 C)은 v0.7에서 별도 검토

**상세**: `docs/DOWNLOAD_PLAN.md` 참고



검색 서비스를 플랫폼별로 교체 가능한 구조로 설계한다.

**결정**

```
src/services/search/
  SearchService.ts              # 공통 인터페이스 (SearchQuery, SearchResult 타입)
  DouyinSearchService.ts        # Douyin 구현체
  XiaohongshuSearchService.ts   # Xiaohongshu 구현체
  MockSearchService.ts          # 개발/테스트용 mock
```

- 모든 검색 서비스는 `SearchService` 인터페이스를 구현
- mock → 실제 구현으로 교체 시 컴포넌트 코드 변경 없음
- 브라우저 모드 fallback은 MockSearchService로 처리

**이유**

- Phase 1(mock)에서 UI를 먼저 완성하고, Phase 3(live)에서 실제 연동으로 교체 가능
- 플랫폼별 응답 형식이 달라도 공통 인터페이스로 추상화
