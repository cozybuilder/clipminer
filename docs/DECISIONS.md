# DECISIONS

ClipMiner의 중요한 결정을 기록한다. **현재 유효한 결정(Active)**과 **폐기된 결정(Superseded / Historical)**을 분리한다.
상위 운영 원칙은 Common Brain OS v1.0([cozybuilder-ops](https://github.com/cozybuilder/cozybuilder-ops))을 따른다.

---

## 현재 유효 결정 (Active)

### A0. 프로젝트 정체성 — URL 기반 다운로드 + 쇼츠 제작 관리 데스크톱 앱 (2026-07-02)

ClipMiner는 **Windows Electron 데스크톱 앱**이다.

- 사용자가 **영상 URL 1개**를 입력하면 **내장 yt-dlp**로 다운로드해 로컬에 저장한다.
- Douyin / Xiaohongshu URL을 지원하고, 로컬 **SQLite**에 저장·관리한다.
- 저장 영상의 **쇼츠 제작 상태**(제작완료 / 제작메모)와 **제작영상(완성본)**을 관리한다.
- 웹앱으로 재구현하지 않는다(→ [STATUS.md](STATUS.md)). Homepage에는 다운로드형 프로그램으로 등록한다(→ [HOMEPAGE_REGISTRATION.md](HOMEPAGE_REGISTRATION.md)).

**금지(영구):** 검색 자동수집 · 로그인 우회 · DRM 우회 · 무단 대량 다운로드.
**원칙:** 1회 액션 = 1건 처리(URL 1개 = 1건 다운로드). cookies.txt는 사용자가 지정한 경로만 사용한다(브라우저 쿠키 자동 추출 안 함).

> 이 결정은 아래 "폐기된 결정"의 검색 수집 정체성(구 #11~#16)과 "자동 다운로드 전면 제외" 표현(구 #5·#8)을 **대체**한다.
> 구 "자동 다운로드 제외"는 본래 *자동 대량 수집·무단 다운로드 금지*를 의미했으며, 사용자가 명시적으로 요청한 **URL 1건 다운로드와 충돌하지 않는다.**

### A1. 배포 환경 — yt-dlp 내장 / ffmpeg 외부 / cookies 경로 설정 (2026-06-13)

- **yt-dlp 내장**: `extraResources`로 `resources/bin/yt-dlp.exe`(~17MB) 번들 → PATH 의존 제거. 패키징 시 내장 우선, 개발 시 PATH.
- **ffmpeg 비번들**: ~190MB로 과대 → 번들하지 않고 시스템 PATH 사용 + `USER_GUIDE.md` 안내(yt-dlp가 PATH ffmpeg 자동 사용).
- **cookies.txt 설정**: 사용자가 경로를 지정. `userData/data/settings.json`에 **경로만** 저장(파일/민감정보 비번들). DB 스키마 무관.
- **환경 점검**: `app:envCheck` IPC로 yt-dlp / ffmpeg / cookies / 경로 상태를 설정 화면에 표시.
- **설치형·무설치형**: NSIS(`dist:installer`) + 포터블(`dist`, win-unpacked) 두 형태 제공.

### A2. Windows 패키징 — electron-builder, userData 경로, asarUnpack (2026-06-13)

- 패키징 도구: **electron-builder**(Windows x64). 무설치(win-unpacked) + 설치형(NSIS) 제공.
- **데이터 경로 분기**: 패키징 시 `app.getPath('userData')/data`(쓰기 가능), 개발 시 `./data`. `app.isPackaged` 기준.
- **에셋 경로**: `vite base: './'` — file:// 로드 환경 상대경로 처리(화이트스크린 방지).
- **네이티브 모듈**: `better-sqlite3`는 `asarUnpack` + `npmRebuild: false`로 현 Electron 36 빌드 재사용.

### A3. 로컬 SQLite / 로그인 없음 / 향후 PostgreSQL 이전 고려 (2026-06-11, 구 #4)

- 로컬 SQLite DB 사용. 서버·클라우드 DB 및 로그인 기능 없음. 향후 SaaS 확장 시 PostgreSQL 이전 가능 구조 유지.

### A4. Electron IPC — contextBridge + invoke/handle (2026-06-11, 구 #10)

- `nodeIntegration: false`, `contextIsolation: true`. `ipcMain.handle`/`ipcRenderer.invoke`로 `window.electronAPI`만 노출(preload 허용목록 관리).

### A5. 지원 플랫폼 — Douyin / Xiaohongshu (그 외 제외) (2026-06-11, 구 #3)

- Douyin / Xiaohongshu만 지원. TikTok / Instagram / YouTube / 국내 플랫폼은 저작권·정책 리스크로 제외.

### A6. AI 기능 향후 보류 / 개인용 → 확장 구조 (2026-06-11, 구 #6·#7)

- AI 제품 분석·제목·자막 생성 등은 향후 버전으로 보류. 개인용 도구로 시작하되 확장 가능한 구조 유지.

---

## 폐기된 결정 (Superseded / Historical) — 기록 보존

> 아래는 **"검색어 기반 수집" 정체성 시절**의 결정이다. 검색 자동수집 기능은 전면 제거되었고,
> 다운로드는 외부 브라우저 방식이 아니라 **내장 yt-dlp**로 구현되었다. 상세 원문은 git 이력에 보존되며, 여기서는 요약·폐기 사유만 남긴다.

| 구 번호 | 결정(요약) | 폐기 사유 |
|---------|-----------|-----------|
| #11 (2026-06-11) | 핵심 기능을 "검색어 기반 영상 수집"으로 재정의, Search Collector 우선 | **A0로 대체** — 정체성이 URL 다운로드 + 제작 관리로 변경, 검색 제거 |
| #12 (2026-06-11) | 검색 서비스 Adapter 패턴(SearchService 인터페이스) 설계 | 검색 코드 전면 제거로 폐기 |
| #13 (2026-06-11) | Douyin 검색 — CDP 비활성화, DOM-only 추출 | 검색 코드 전면 제거로 폐기 |
| #14 (2026-06-11) | Xiaohongshu 실검색 — 실험 기능으로 격리(기본 off) | 검색 코드 전면 제거로 폐기 |
| #15 (2026-06-11) | hidden BrowserWindow 외부 앱 프로토콜 차단 | 검색용 hidden window 제거로 폐기 |
| #16 (2026-06-11) | v0.6 다운로드 1차 = 외부 브라우저 열기(방식 A) | **내장 yt-dlp 다운로드로 대체**(A0·A1) |
| #5·#8·#9 (2026-06-11) | "자동 다운로드 전면 제외" / 다운로드 상태 수동 관리 / 영상 수동 입력 | **A0로 정정** — 사용자 URL 1건 → yt-dlp 다운로드 채택. 금지 원칙(검색 자동수집·로그인/DRM 우회·무단 대량)은 A0에 계승 |

> 참고: 검색 관련 배경 분석 문서(`REAL_SEARCH_RESEARCH.md`, `DOWNLOAD_PLAN.md`)도 historical 자료다(→ [ROADMAP.md](ROADMAP.md) "폐기된 방향").
