# CHANGELOG

모든 주요 변경 사항을 기록한다.

날짜 형식: YYYY-MM-DD

---

## [0.1.1] — 2026-07-02 (현재 패키징 버전)

> **현재 완료 기능(정체성 = URL 다운로드 + 쇼츠 제작 관리).** 세부 변경은 아래 날짜별 항목 참조.
>
> - URL 1개 입력 → **내장 yt-dlp** 다운로드(Douyin / Xiaohongshu), 로컬 mp4 저장 → `videos` 등록
> - cookies.txt **경로 설정**(설정값 → `data/cookies.txt` → 없으면 쿠키 없이 실행; 브라우저 쿠키 자동 추출 안 함)
> - 영상 저장·관리(제목 한국어 변환, 태그 한/중, 메모, 즐겨찾기), 로컬 재생(`clip://`)
> - **제작완료 상태 관리** + **제작영상(완성본) 관리**, **일괄 작업**(제작완료/미제작/즐겨찾기), 삭제(EBUSY 대응)
> - Windows 설치형(nsis) / 무설치형(portable) 패키징, userData 경로, DB 자동 마이그레이션
> - 금지(영구): 검색 자동수집 / 로그인 우회 / DRM 우회 / 무단 대량 다운로드
>
> 검색 자동수집(구 v0.4 Search Collector / v0.5 Real Search Engine) 기능은 제거되었다 → 하단 "Historical / Superseded" 참조.

### Fixed — 2026-06-14  영상 삭제 시 파일 핸들 해제 (EBUSY)

- 증상: 삭제 시 `EBUSY: resource busy or locked` — 앱 내 `<video>`(clip:// 스트림)가 mp4 파일 핸들을 점유.
- 렌더러: VideoCard/VideoDetail의 `<video>`를 삭제(언마운트) 전에 pause → src 제거 → load로 핸들 해제 + 짧은 대기.
- main(`videos:deleteWithFiles`): `fs.unlink`를 EBUSY/EPERM/EACCES 시 300ms 간격 최대 3회 **재시도**.
- 재시도 후에도 파일이 잠겨 실패하면 **DB 행도 삭제하지 않음**(목록에서 사라졌는데 파일만 남는 불일치 방지) → `reason: 'file_locked'`.
- 안내 문구 개선: "영상 N개 삭제됨 / 일부 로컬 파일 M개는 사용 중이라 삭제 실패 — 앱 재시작 후 재시도".
- 제작영상 삭제는 DB만 삭제(파일 미삭제·외부 재생)라 동일 문제 없음.

### Added — 2026-06-14  영상 일괄 수정 (선택 작업)

- 홈 화면에서 체크박스로 여러 영상 선택 → 일괄 처리 (선택 개수 표시, 전체 선택/해제, 작업 후 선택 초기화 — 기존 선택 UI 활용)
- 일괄 작업 버튼: **제작완료 / 미제작으로 변경**(제작완료 목록), **즐겨찾기 추가 / 해제**, 선택 삭제(기존)
- `dashboardStore`에 `bulkSetFavorite(ids, value)` / `bulkSetProduced(ids, value)` 추가 — 기존 `toggleFavorite`·`updateProduction` 재사용, **DB 구조 변경 없음**(이미 해당 상태인 항목은 건너뜀)
- 기능정의서 6-4 "영상 일괄 수정" 추가

### Added — 2026-06-14  제작 관리 (영상 제작 상태 + 제작영상 업로드 관리)

"영상 수집/저장"에서 "제작 진행상태 관리 + 제작영상 업로드 관리"로 확장.

**원본 영상 제작 상태**

- `videos` 테이블에 `is_produced` / `produced_at` / `production_note` 추가 (ALTER 마이그레이션, 기존 데이터 유지)
- VideoDetail "제작 상태" 섹션: 제작완료 체크/해제(완료일 자동 기록) + 제작 메모
- DB: `updateProductionStatus(id, isProduced, note)` + IPC `videos:updateProduction`

**홈 화면 필터 변경**

- 저장된영상/즐겨찾기/Douyin/Xiaohongshu → **미제작영상 / 즐겨찾기(미제작) / 제작완료 / 제작영상**
- 앞 3개는 원본 영상 그리드 필터, "제작영상"은 제작영상 관리 화면으로 이동

**제작영상 관리 (신규 화면)**

- `produced_videos` 테이블 신규 (source_video_id FK ON DELETE SET NULL)
- 화면(`ProducedVideos.tsx`) + 추가/수정 모달(`ProducedVideoModal.tsx`) + `producedStore`
- 기능: 파일 선택·제목·원본 영상 연결·플랫폼(Instagram/TikTok/YouTube Shorts/기타)·업로드 URL·날짜·메모, 재생/폴더 열기/업로드 URL 열기/수정/삭제
- DB: `listProducedVideos`/`getProducedVideo`/`createProducedVideo`/`updateProducedVideo`/`deleteProducedVideo` + IPC `produced:*`

**문서**: 기능정의서·DB설계서 갱신. 마이그레이션으로 기존 DB 안전 확장(부팅 시 컬럼/테이블 자동 추가 확인).

### Fixed — 2026-06-14  다운로드 쿠키 방식 (Chrome 자동 폴백 제거)

- 증상: 패키징 exe에서 cookies.txt 미설정 시 `--cookies-from-browser chrome` 자동 사용 → `Could not copy Chrome cookie database`(DPAPI) 실패.
- 수정([electron/main.cjs](../electron/main.cjs)): 쿠키 우선순위를 **설정 cookies.txt → data/cookies.txt → (없으면) 쿠키 없이 실행**으로 변경. Chrome 브라우저 쿠키 자동 폴백 제거.
  - 미설정 로그: `쿠키 방식: 없음 (설정에서 cookies.txt 지정 가능)`
  - 실패 시 "설정에서 cookies.txt를 지정해주세요" 안내
- [Download.tsx](../src/pages/Download.tsx): 안내 문구를 "Douyin 다운로드가 실패하면 설정에서 cookies.txt를 지정하세요"로 변경
- `docs/TEST_CHECKLIST.md` 신규 — 재빌드/쿠키 미설정·설정/다운로드 성공·실패 캡처 체크리스트
- **주의(재빌드 미완료)**: 소스 수정·type-check·build는 통과했으나, 재패키징은 **Windows Defender 실시간 검사가 새 빌드 폴더를 잠그어**(EPERM, 비관리자 우회 불가) 미완료. → 관리자 권한으로 Defender 예외/해제 후 `npm run dist` 필요. (`app.asar`에 수정 반영 여부는 재빌드 후 문자열 검사로 확인)

### Deployment — 2026-06-13  배포 환경 안정화

**yt-dlp 내장 (PATH 의존 제거)**

- `resources/bin/yt-dlp.exe`를 `extraResources`로 번들 → 패키징 시 `resources/bin/yt-dlp.exe`로 포함
- `main.cjs` `getYtDlpPath()` — 패키징 시 내장 우선, 개발/미내장 시 PATH `yt-dlp`
- 바이너리(.exe)는 git 미커밋(`.gitignore`), `resources/bin/README.md`로 배치 안내

**ffmpeg — 외부 설치 + 안내 (용량 사유 비번들)**

- ffmpeg.exe는 약 190MB로 과대 → 번들하지 않고 시스템 PATH 사용
- 환경 점검에서 상태 표시, `USER_GUIDE.md`에 설치 안내(`winget install ffmpeg`)

**cookies.txt 설정 기능**

- 설정 화면에 "쿠키 설정" — `cookies.txt` 파일 선택/해제 (`dialog:selectCookiesFile`)
- 경로를 `userData/data/settings.json`에 저장(`settings:get`/`settings:set`) — DB 스키마 무관
- 다운로드 쿠키 우선순위: 설정한 cookies.txt → `data/cookies.txt` → Chrome 브라우저 쿠키
- cookies.txt 파일 자체는 번들하지 않음(경로만 저장)

**첫 실행 환경 점검**

- `app:envCheck` IPC — yt-dlp(내장/PATH)·ffmpeg·cookies·다운로드 폴더·DB 경로 상태 반환
- 설정 화면 "환경 점검" 섹션에 표시(새로고침 가능)

**설치형 패키지**

- `npm run dist:installer` — NSIS 설치형 `ClipMiner Setup 0.1.0.exe` 생성(102MB, 1-click per-user)
- `npm run dist` — 포터블 `release/win-unpacked/ClipMiner.exe` (193MB)

**문서**

- `docs/USER_GUIDE.md` 신규 — 설치/첫 실행 점검/ffmpeg·cookies 안내/데이터 위치

### Build / Packaging — 2026-06-13  Windows 실행파일 패키징

**electron-builder 도입 (Windows x64, dir 타겟)**

- `npm run dist` → `release/win-unpacked/ClipMiner.exe` 생성 (설치형 아님, 바로 실행 가능한 폴더)
- `package.json`에 `build`(electron-builder) 설정 + `type-check`/`dist`/`dist:installer` 스크립트 추가
- 앱 이름 `ClipMiner`, 출력 폴더 `release`, 아이콘 미지정 → Electron 기본 아이콘

**패키징 환경 경로 처리 (exe 실행 시에도 깨지지 않게)**

- `vite.config.ts` `base: './'` — `loadFile`(file://) 환경에서 에셋 상대경로 로드(화이트스크린 방지)
- DB·다운로드 폴더: 패키징 시 `app.getPath('userData')/data`(쓰기 가능), 개발 시 기존 `./data` 유지
  - `database.cjs` `initDb(customDataDir)` 파라미터화, `main.cjs`에서 `app.isPackaged`로 분기 (`appDataDir`)
- `better-sqlite3`: `asarUnpack` + `npmRebuild: false` (현 Electron 36 빌드 재사용 — 네이티브 모듈 정상 로드)
- yt-dlp/ffmpeg는 번들하지 않음 — 기존과 동일하게 시스템 PATH에 설치 필요

**검증**

- `npm run type-check` 통과, `vite build` 통과, electron-builder 패키징 성공
- 패키징된 exe 부팅 확인(4 프로세스), `userData\data\clipminer.sqlite` 생성 확인, asar.unpacked에 `better_sqlite3.node` 포함 확인

---

## Historical / Superseded — 검색 자동수집 계열 (제거됨)

> 아래 v0.5.0 / v0.3.x(일부)은 **"검색어 기반 수집" 정체성 시절**의 기록이다.
> 검색 자동수집(Douyin hidden BrowserWindow 추출, XHS 실험, 로그인/세션 관리)은 전면 제거되었고,
> 다운로드는 내장 yt-dlp로 대체되었다(→ [DECISIONS.md](DECISIONS.md) 폐기된 결정). 기록으로만 보존한다.

## [0.5.0] — 2026-06-11  Real Search Engine (Douyin 1차 성공) — Superseded

### Added

**Douyin 실제 검색 연동 (Phase 2 완료)**

- `electron/search/douyinExtractor.cjs` 신규 작성 — hidden BrowserWindow DOM-only 추출
  - 카드 셀렉터 11종 fallback 탐색
  - 조회수/좋아요 한자 만(万)·억(亿) 단위 파싱 (`parseChineseNumber`)
  - 결과 정규화 → `SearchResult` 호환 객체 반환 (`id: dy-{videoId}`)
- `electron/search/platformSearch.cjs` — `fetchSearchResults('douyin', keyword)` 구현
  - `persist:douyin` 파티션으로 사용자 로그인 세션 재사용
  - hidden BrowserWindow 생성 후 추출 완료 즉시 `win.destroy()`
- `DouyinSearchService.ts` — IPC `search:platformSearch` 호출 + 결과 검증
- `RealSearchService.ts` — Douyin 로그인 시 실제 검색, 실패 시 Mock 폴백

**Douyin 자동 스크롤 수집 (maxScrolls=8, maxResults=100)**

- 초기 추출 후 최대 8회 스크롤 → 각 1,200ms 대기 → DOM 재추출
- `Map` 기반 중복 제거 (`/video/{id}` → URL 말미 → title → idx 우선순위)
- 스크롤당 로그: `[DY] scroll N/8`, `[DY] cards found: N (+M new)`
- 신규 카드 0건 시 조기 종료
- 타임아웃(25s) 발생 시 `[]` 대신 현재까지 수집한 결과 반환 (`shared.partialResults`)
- 전체 타임아웃 25s, loadURL 타임아웃 8s, 초기 렌더링 대기 3.5s

**외부 앱 프로토콜 차단**

- `platformSearch.cjs` — `BLOCKED_PROTOCOLS` 상수: `bytedance:`, `snssdk1128:`, `aweme:`, `douyin:`
- `setWindowOpenHandler`: window.open 방식 앱 링크 차단
- `will-navigate` 이벤트: `event.preventDefault()` — 가장 강력한 차단
- `did-fail-load`: 앱 링크 로드 실패 로그 무시 (노이즈 방지)
- 로그: `[DY] blocked external protocol (will-navigate): bytedance://...`

**Xiaohongshu 세션 판정 강화 (3단계 상태)**

- `checkSessionStrong()` — hidden BrowserWindow DOM 기반 강화 확인
  - `valid`: 프로필 페이지 확인, rednote ID, 통계 셀렉터 등
  - `tentative`: 쿠키 있으나 세션 불안정 (로그인 모달 숨겨진 경우)
  - `invalid`: 쿠키 없음 또는 로그인 모달 visible
- `isModalVisible()` — `getComputedStyle` + `getBoundingClientRect` (w/h>100, display, visibility, opacity, 뷰포트 경계) 기반 가시성 판정
- 캐시: `valid` 결과만 60s 캐시, `tentative`/`invalid`는 캐시하지 않음
- `flushStorageData()` — 로그인 창 navigate 이벤트 시 쿠키 강제 디스크 저장
- `invalidateStrongCheckCache()` — 로그인 창 열기/닫기/navigate 시 즉시 캐시 무효화

**Settings UX 개선 — 빠른 확인 + 정밀 확인 분리**

- 마운트 시: 쿠키 확인만 (즉시, `auth:checkSession`)
- "정밀 확인" 버튼 클릭 시: DOM 기반 강화 확인 (`auth:checkSessionStrong`, 8s 외부 타임아웃)
- XHS 3단계 상태 표시: 초록 CheckCircle(valid) / 노란 AlertTriangle(tentative) / 회색 XCircle(invalid)
- tentative 상태 시 노란 경고 배너 표시

**Xiaohongshu 실험적 기능 격리**

- `xhsExperimentalSearch` 토글 — 기본값 `false`
- Settings > "실험적 기능" 섹션 (BETA 배지, FlaskConical 아이콘)
- `RealSearchService` — `xhsExperimentalSearch=false`(기본)이면 항상 Mock 폴백

**설계 문서 추가**

- `docs/DOWNLOAD_PLAN.md` — v0.6 다운로드 기능 설계
  - 방식 A/B/C 비교 (외부 브라우저 열기 / 자동 입력 보조 / yt-dlp 연동)
  - v0.6 1차: 방식 A (URL 복사 + 외부 브라우저 + 수동 완료 표시)
  - v0.7+: 방식 C (yt-dlp 연동, 진행률 표시)
  - IPC 채널 3개 설계, DB 컬럼 연동 계획, 보안·윤리 원칙
- `REAL_SEARCH_RESEARCH.md` — XHS 세션 근본 한계 및 대안 문서화

### Changed

- `electron/auth/platformAuth.cjs` — `checkSession` (쿠키 전용), `checkSessionStrong` (DOM 기반), `flushSession`, `invalidateStrongCheckCache` 분리
- `electron/main.cjs` — `auth:checkSession` / `auth:checkSessionStrong` IPC 분리, `search:platformSearch` Douyin/XHS 분기
- `electron/preload.cjs` — `auth.checkSessionStrong()` 추가
- `src/stores/platformAuthStore.ts` — `xhsSessionStatus: XhsSessionStatus | null` 필드, `refreshXhsSession()` 액션
- `src/stores/settingsStore.ts` — `xhsExperimentalSearch: boolean` 필드
- `src/types/electron.d.ts` — `XhsSessionStatus`, `AuthSessionStrongResult` 타입 추가

### Fixed

- XHS 캐시 `false` 무한 루프 버그 수정 — `_strongCheckCache`가 `false` 결과를 캐시하여 계속 `false`를 반환하던 문제 해결 (캐시 구조를 `{ ts }` only로 변경, `valid` 결과만 캐시)
- `auth:checkSessionStrong` 타임아웃 반환값 수정 — `false`(boolean)에서 `{ loggedIn: false, status: 'invalid' }`(객체)로 변경
- `isModalVisible` 오탐 수정 — `offsetParent !== null`만으로 visible 판정하던 로직을 `getComputedStyle` + `getBoundingClientRect` 복합 확인으로 교체
- CDP 완전 비활성화 — `webContents.debugger.attach()` 호출이 Chromium 네이티브 크래시(exit code 4294930435)를 유발하므로 DOM-only 방식으로 전환

### Security / Policy

- 로그인 우회 없음 — `persist:douyin` / `persist:xiaohongshu` 파티션으로 사용자 직접 로그인 세션 재사용
- 자동 다운로드 없음 — 검색 결과 표시만 수행, 영상 파일 자동 저장 없음
- 과도한 요청 방지 — 검색 1회 = 1페이지 로드 + 8회 스크롤, 일괄 크롤링 없음
- 외부 앱 링크 차단 — hidden BrowserWindow에서 `bytedance://` 등 OS 앱 실행 완전 차단

---

## [Unreleased (v0.3.x)] — 2026-06-11

### Added

**다운로드 관리 기능 (v0.3 선반영)**

- Video Detail에 "다운로드 관리" 섹션 추가
- 다운로드 상태 드롭다운 (미다운로드 / 다운로드 완료 / 편집 중 / 업로드 완료 / 제외)
- 로컬 파일 등록 버튼 — Electron 파일 선택 다이얼로그 (mp4, mov, avi, mkv, webm)
- 로컬 파일 열기 버튼 — 등록된 경로를 운영체제 기본 앱으로 열기
- 다운로드 페이지 열기 버튼 — 원본 URL 외부 브라우저 열기
- 다운로드 완료 날짜 자동 기록 (downloaded 상태 선택 시 downloaded_at 저장)
- `videos` 테이블에 `download_status`, `local_file_path`, `downloaded_at` 필드 추가
- `migrateDb()` — 기존 DB에 ALTER TABLE로 안전하게 신규 필드 추가
- IPC 추가: `videos:updateDownloadStatus`, `videos:updateLocalFilePath`, `dialog:selectVideoFile`, `shell:openPath`
- `DownloadStatus` TypeScript 타입 추가

**영상 삭제 기능**

- Video Detail 헤더에 삭제 버튼 추가
- 2단계 확인 (1차 클릭: 경고 표시 + 4초 자동 초기화, 2차 클릭: 삭제 실행)
- 삭제 완료 후 Dashboard로 자동 이동
- IPC 추가: `videos:delete`

**영상 수동 추가 기능**

- Dashboard에 "영상 추가" 버튼 추가
- AddVideoModal — URL, 제목, 제품명, 썸네일, 조회수, 좋아요, 댓글, 업로드 날짜, 태그, 메모 입력
- URL 중복 등록 방지 (중복 시 인라인 에러 표시)
- 추가 즉시 Dashboard 리스트 반영 (Zustand 낙관적 업데이트)
- IPC 추가: `videos:create`

**메모·태그 인라인 편집**

- Video Detail에서 메모 인라인 편집 (저장/취소, Escape 취소)
- Video Detail에서 태그 인라인 편집 (쉼표 구분, Enter 저장, Escape 취소)
- 수정 즉시 DB 저장 및 Zustand 상태 업데이트

### Changed

- `Video` 인터페이스에 `downloadStatus`, `localFilePath`, `downloadedAt` 필드 추가
- `ElectronAPI` 타입에 `dialog`, `shell` 추가
- `dashboardStore`에 `updateDownloadStatus`, `updateLocalFilePath`, `deleteVideo`, `addVideo` 액션 추가

---

## [0.1.0] — 2026-06-11

### Added

**프로젝트 초기 구성**

- Electron 36 + React 19 + TypeScript + Vite 8 + TailwindCSS 3 프로젝트 구성
- 커스텀 디자인 시스템 (Dark 테마, Pretendard + Inter 폰트)
- better-sqlite3 로컬 SQLite DB 연동 (@electron/rebuild)
- Electron contextBridge + IPC 구조 (main/preload/renderer 분리)
- Zustand 5 상태 관리

**Dashboard**

- 영상 카드 그리드 (썸네일, 제목, 제품명, 조회수, 좋아요, 댓글, 업로드 날짜)
- 플랫폼 필터 (전체 / Douyin / Xiaohongshu)
- 키워드 검색 (제목, 제품명)
- 정렬 (최신순 / 조회수순 / 좋아요순 / 댓글순)
- 통계 카드 (저장된 영상, 즐겨찾기, Douyin, Xiaohongshu)
- 즐겨찾기 토글

**Video Detail**

- 영상 상세 화면 (조회수, 좋아요, 댓글, 업로드 날짜, URL, 태그, 메모)
- URL 복사, 원본 영상 열기

**Settings**

- 앱 정보 (버전, DB 종류, DB 경로)
- 기본 플랫폼 / 기본 정렬 설정
- 데이터 초기화 (2단계 확인)

**기타**

- Zustand 기반 페이지 네비게이션 (React Router 없음)
- 브라우저 모드 fallback (isElectron 체크, 더미 데이터)
- 8개 시드 데이터 (Douyin 4개, Xiaohongshu 4개)
