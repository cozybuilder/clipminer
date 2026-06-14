# RELEASE_CHECKLIST

배포 전 점검 항목을 기록한다.

---

## Windows 실행파일 패키징 — 2026-06-13

### 빌드/패키징

- [x] `npm run type-check` 통과
- [x] `npm run build`(tsc + vite) 통과
- [x] electron-builder 설정 추가 (`package.json` `build`)
- [x] `npm run dist` → `release/win-unpacked/ClipMiner.exe` 생성 (193MB, dir 타겟)
- [x] `app.asar` 생성 + `better_sqlite3.node` asar.unpacked 포함
- [x] `vite base: './'` 적용 — 패키징 에셋 상대경로

### 경로 처리 (exe 환경)

- [x] DB 경로: 패키징 시 `userData\data\clipminer.sqlite` (개발 시 `./data`)
- [x] 다운로드 폴더: `userData\data\downloads` (개발 시 `./data/downloads`)
- [x] `better-sqlite3` 네이티브 모듈 패키징 후 정상 로드(부팅 시 DB 초기화 성공)

### 실행 확인

- [x] 패키징된 exe 부팅(프로세스 정상), userData DB 자동 생성
- [ ] (사용자 확인) Explorer에서 exe 실행 → 화면 렌더링 정상
- [ ] (사용자 확인) 다운로드(yt-dlp PATH 필요)·로컬 파일 열기·영상 미리보기 정상
- [ ] (사용자 확인) 앱 종료 후 재실행 시 데이터 유지

---

## 쿠키 수정 / 재패키징 — 2026-06-14

### 코드 수정 (완료)

- [x] Chrome 브라우저 쿠키 자동 폴백 제거 (`main.cjs`: `cookieArgs = cookiesPath ? ['--cookies', …] : []`)
- [x] 쿠키 우선순위: 설정 cookies.txt → data/cookies.txt → 없음
- [x] 다운로드 안내 문구 변경 (Download.tsx)
- [x] `node --check` / `type-check` / `vite build` 통과
- [x] 소스 검증: `main.cjs`에 "쿠키 방식: 없음" 있음, "Chrome browser cookies"/"--cookies-from-browser" 없음

### 재패키징 (⚠ 미완료 — 환경 차단)

- [x] 실행 중 구버전 ClipMiner 프로세스 종료 확인
- [ ] `npm run dist` 성공 ← **Windows Defender 실시간 검사가 `win-unpacked.tmp` 잠금 → EPERM rename 반복 실패**
- [ ] `app.asar` 문자열 검사: "Chrome browser cookies" 없음 / "쿠키 방식: 없음" 있음 (재빌드 후 확인)
- [ ] `release/win-unpacked/ClipMiner.exe` 빌드 시각 갱신 확인

> 재빌드 방법(관리자 필요): Windows 보안 → 실시간 보호 일시 끄기(또는 `Add-MpPreference -ExclusionPath C:\projects\ClipMiner` 관리자 PowerShell) → `npm run dist` / `npm run dist:installer`.

---

## 배포 환경 안정화 — 2026-06-13

### 의존성

- [x] yt-dlp 내장 (`resources/bin/yt-dlp.exe`, extraResources) — 패키징 후 `--version` 동작 확인
- [x] yt-dlp 경로 분기 (`getYtDlpPath`: 내장 우선 / 개발 PATH)
- [~] ffmpeg — 비번들(용량), PATH 사용 + USER_GUIDE 안내 (환경 점검에 상태 표시)

### 쿠키 설정

- [x] cookies.txt 파일 선택 (`dialog:selectCookiesFile`)
- [x] 경로 저장 (`settings.json`, DB 무관)
- [x] 다운로드 시 우선순위: 설정 cookies.txt → data/cookies.txt → 브라우저 쿠키
- [x] cookies.txt 파일 비번들 (경로만 저장)

### 첫 실행 점검

- [x] `app:envCheck` IPC (yt-dlp/ffmpeg/cookies/다운로드 폴더/DB)
- [x] 설정 화면 "환경 점검" + "쿠키 설정" 섹션
- [x] `docs/USER_GUIDE.md` 작성

### 패키지

- [x] 포터블: `npm run dist` → `release/win-unpacked/ClipMiner.exe`
- [x] 설치형: `npm run dist:installer` → `release/ClipMiner Setup 0.1.0.exe` (102MB)
- [x] 패키징 exe 부팅 + 내장 yt-dlp 동작 확인
- [ ] (사용자 확인) 다른 PC에서 설치 → 다운로드/재생 정상

---

## v0.5.0 Real Search Engine — 점검 항목

### 기능 점검 — Douyin 실제 검색

- [x] Settings에서 Douyin 로그인 창 열기 (`auth:openLogin`)
- [x] Settings 마운트 시 쿠키 확인 (`auth:checkSession`) — 즉시 응답
- [x] Douyin 로그인 세션 유지 (`persist:douyin` 파티션)
- [x] Douyin 실제 검색 실행 (`search:platformSearch('douyin', keyword)`)
- [x] hidden BrowserWindow — `persist:douyin` 파티션 재사용
- [x] DOM 추출 성공 (16건 이상, 자동 스크롤 후 40+ 목표)
- [x] 중복 제거 (video_url / title 기반 dedup Map)
- [x] 결과 정규화 (`id: dy-{videoId}`, `platform: 'douyin'`)
- [x] 타임아웃(25s) 시 빈 배열 대신 현재까지 수집한 결과 반환
- [x] Douyin 세션 없음 시 Mock 폴백
- [x] Douyin 검색 실패 시 Mock 폴백

### 기능 점검 — 외부 앱 링크 차단

- [x] `bytedance://` 차단 (will-navigate + setWindowOpenHandler)
- [x] `snssdk1128://` 차단
- [x] `aweme://` 차단
- [x] `douyin://` 차단
- [x] 차단 시 `[DY] blocked external protocol` 로그 출력
- [x] ERR_ABORTED did-fail-load 노이즈 제거

### 기능 점검 — XHS 세션 (실험 격리)

- [x] Settings 마운트 — 쿠키 확인만 (빠름)
- [x] "정밀 확인" 버튼 — DOM 기반 강화 확인 (8s 타임아웃)
- [x] 3단계 상태 표시: valid(초록) / tentative(노랑) / invalid(회색)
- [x] tentative 경고 배너 표시
- [x] `xhsExperimentalSearch` 토글 기본값 `false`
- [x] 실험 기능 OFF → XHS 항상 Mock 폴백
- [x] `valid` 결과만 60s 캐시, `tentative`/`invalid`는 캐시하지 않음
- [x] 로그인 창 닫기 → 캐시 무효화 → 쿠키 재확인

### 타입 점검

- [x] TypeScript 타입 체크 통과 (`tsc --noEmit`)
- [x] `XhsSessionStatus` 타입 정의 (`'valid' | 'tentative' | 'invalid'`)
- [x] `AuthSessionStrongResult` 인터페이스 정의
- [x] `ElectronAPI.auth.checkSessionStrong()` 타입 정의

### Electron IPC 점검

- [x] `auth:openLogin`
- [x] `auth:checkSession` (쿠키 전용, 빠름)
- [x] `auth:checkSessionStrong` (DOM 기반, 8s 타임아웃)
- [x] `auth:clearSession`
- [x] `search:platformSearch` (douyin / xiaohongshu 분기)

### CDP 비활성화 확인

- [x] `webContents.debugger.attach()` 호출 없음
- [x] `webContents.debugger.sendCommand()` 호출 없음
- [x] DOM 추출은 `executeJavaScript()`만 사용

### 정책 점검

- [x] 로그인 우회 없음 (persist 파티션 세션 재사용만)
- [x] 자동 다운로드 없음
- [x] 과도한 요청 없음 (검색 1회 = 1페이지 + 8회 스크롤)
- [x] 계정 반복 테스트 없음 (코드 점검 + 최소 실행 확인만)
- [x] `xhsExperimentalSearch` 기본 비활성화

### 문서 점검

- [x] `CHANGELOG.md` — v0.5.0 항목 추가
- [x] `DECISIONS.md` — 결정 13~16 추가
- [x] `ROADMAP.md` — v0.4/v0.5 완료, v0.6 다음 작업으로 갱신
- [x] `REAL_SEARCH_RESEARCH.md` — 현황 및 XHS 한계 갱신
- [x] `docs/DOWNLOAD_PLAN.md` — v0.6 설계 문서 신규 작성

---

## v0.1.0 ~ v0.3.x 현재 상태 점검

### 기능 점검

- [x] Dashboard 영상 리스트 표시
- [x] 플랫폼 필터 (전체 / Douyin / Xiaohongshu)
- [x] 키워드 검색 (제목, 제품명)
- [x] 정렬 (최신순 / 조회수순 / 좋아요순 / 댓글순)
- [x] 통계 카드 (저장된 영상, 즐겨찾기, Douyin, Xiaohongshu)
- [x] 즐겨찾기 토글
- [x] Video Detail 화면 이동 및 복귀
- [x] 메모 인라인 편집 (저장/취소)
- [x] 태그 인라인 편집 (쉼표 구분, 저장/취소)
- [x] 영상 수동 추가 (AddVideoModal, 중복 URL 방지)
- [x] 영상 삭제 (2단계 확인, 삭제 후 Dashboard 이동)
- [x] 다운로드 상태 변경 (5가지 상태 드롭다운)
- [x] 로컬 파일 등록 (파일 선택 다이얼로그)
- [x] 로컬 파일 열기
- [x] 다운로드 페이지 열기 (외부 브라우저)
- [x] 다운로드 완료 날짜 자동 기록
- [x] URL 복사
- [x] Settings 화면 (앱 정보, DB 경로)

### DB 점검

- [x] SQLite DB 생성 (`data/clipminer.sqlite`)
- [x] 테이블 생성 (videos, tags, video_tags)
- [x] download_status 필드 존재
- [x] local_file_path 필드 존재
- [x] downloaded_at 필드 존재
- [x] 기존 DB 마이그레이션 정상 동작 (ALTER TABLE)
- [x] 시드 데이터 8개 정상 삽입

### 타입 점검

- [x] TypeScript 타입 체크 통과 (`tsc --noEmit`)
- [x] DownloadStatus 타입 정의
- [x] ElectronAPI 타입 정의 (dialog, shell 포함)
- [x] Video 인터페이스 필드 완전성

### Electron IPC 점검

- [x] `videos:list`
- [x] `videos:get`
- [x] `videos:create`
- [x] `videos:delete`
- [x] `videos:toggleFavorite`
- [x] `videos:updateMemo`
- [x] `videos:updateTags`
- [x] `videos:updateDownloadStatus`
- [x] `videos:updateLocalFilePath`
- [x] `dialog:selectVideoFile`
- [x] `shell:openPath`
- [x] `db:getPath`

### 정책 점검

- [x] 자동 다운로드 기능 없음
- [x] 로그인 우회 기능 없음
- [x] DRM 우회 기능 없음
- [x] 플랫폼 제한 우회 기능 없음
- [x] 무단 대량 다운로드 기능 없음

---

## v0.1.0 공식 릴리스 체크리스트

> 공식 배포 전 최종 확인 항목

### 코드

- [ ] `npm run build` 빌드 성공
- [ ] Electron 패키징 성공 (`electron-builder`)
- [ ] 브라우저 모드 fallback 정상 동작
- [ ] better-sqlite3 Electron 빌드 (`@electron/rebuild`) 완료

### 문서

- [ ] CHANGELOG.md 최신 내용 반영
- [ ] DECISIONS.md 최신 결정 사항 반영
- [ ] README 존재 여부 확인

### 최종 확인

- [ ] Windows 10 환경에서 앱 실행 확인
- [ ] DB 파일 생성 경로 확인 (`C:\projects\ClipMiner\data\clipminer.sqlite`)
- [ ] 앱 종료 후 재실행 시 데이터 유지 확인
- [ ] 삭제 후 재실행 시 삭제 상태 유지 확인
- [ ] 다운로드 상태 변경 후 재실행 시 상태 유지 확인
