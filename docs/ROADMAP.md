# ROADMAP

## ClipMiner 개발 로드맵

핵심 목표: 검색어 기반 해외 플랫폼 영상 검색 → 조회수 높은 영상 표시 → 저장/다운로드 관리

---

## v0.1.0 — 영상 탐색·저장·관리 ✅ 완료

저장된 영상 목록 관리, 태그·메모 편집, 즐겨찾기, Settings 화면, SQLite DB 연동

---

## v0.2.0 — 영상 추가·삭제 ✅ 완료

영상 수동 추가 (AddVideoModal, URL 중복 방지), 영상 삭제 (2단계 확인)

---

## v0.3.0 — 다운로드 관리 ✅ 완료 (선반영)

다운로드 상태 5종 관리, 로컬 파일 등록/열기, 다운로드 완료 날짜 기록

> 자동 다운로드·로그인 우회·DRM 우회는 영구 제외

---

## v0.4.0 — Search Collector ✅ 완료

**ClipMiner의 핵심 기능 구현 완료.**

```
검색어 입력 → Douyin 검색 → Xiaohongshu 검색 → 결과 통합 표시 → 선택 저장
```

- Search 화면 신설 (검색어 입력, 플랫폼 선택, 결과 리스트)
- 검색 결과 정렬 (조회수순 기본, 좋아요순, 댓글순, 최신순)
- 검색 결과에서 영상 선택 → Dashboard에 저장
- 중복 URL 자동 감지
- MockSearchService Phase 1 완료
- Adapter 패턴 구조 설계 (SearchService 인터페이스, RealSearchService 폴백)
- 로그인 관리 UI (Settings > 플랫폼 연결, persist 파티션 세션)

---

## v0.5.0 — Real Search Engine ✅ 완료

**Douyin 실제 검색 1차 성공 / Xiaohongshu 실험 격리**

### 완료 내용

**Douyin (Phase 2 완료)**
- hidden BrowserWindow + DOM-only 추출 (`douyinExtractor.cjs`)
- CDP 비활성화 (Chromium 네이티브 크래시 방지)
- `persist:douyin` 파티션 세션 재사용 (로그인 우회 없음)
- 자동 스크롤 수집: 최대 8회 × 1,200ms, MAX_RESULTS=100, 중복 제거
- 25s 타임아웃 + 타임아웃 시 수집 결과 반환
- 외부 앱 프로토콜 차단 (`bytedance://`, `snssdk1128://`, `aweme://`, `douyin://`)

**Xiaohongshu (실험 격리)**
- 세션 3단계 상태: `valid` / `tentative` / `invalid`
- `xhsExperimentalSearch` 토글로 기본 비활성화
- 근본 원인: Electron WebContents가 XHS 서버에서 비정상 클라이언트로 감지됨
- 상세 분석: `REAL_SEARCH_RESEARCH.md`

**설계 문서**
- `docs/DOWNLOAD_PLAN.md` — v0.6 다운로드 기능 설계 완료
- `docs/REAL_SEARCH_RESEARCH.md` — XHS 한계 및 대안 문서화

---

## v0.6.0 — 다운로드 기능 1차 구현 ⬅ 다음 작업

**목표**: 검색/저장된 영상을 사용자가 손쉽게 다운로드할 수 있도록 지원한다.

### 구현 내용 (방식 A — 외부 브라우저 열기)

- 검색 결과 카드 / Video Detail에 다운로드 버튼 추가
- URL 복사 (`navigator.clipboard`) + 외부 브라우저 열기 (`shell.openExternal`)
- 수동 "완료 표시" → DB `download_status = 'completed'` 갱신
- IPC 추가: `download:openExternal`, `download:markComplete`, `download:setLocalPath`
- DB: `downloaded_at` 컬럼 추가 (nullable)

> 상세 설계: `docs/DOWNLOAD_PLAN.md`

### 주의

- 자동 다운로드 없음
- 로그인 우회 없음
- DRM 우회 없음
- 1회 액션 = 1건 다운로드

---

## v0.7.0 — yt-dlp 연동 검토

- `yt-dlp` PATH 탐색 또는 번들링
- 다운로드 진행률 표시 (IPC 이벤트)
- 저장 폴더 설정 (Settings)
- `local_file_path` DB 자동 갱신

---

## v0.8.0 — 검색 고도화

- 검색 이력 저장
- 검색어별 트렌드 추적
- 다운로드 상태별 필터
- 통계 Dashboard (상태별 집계, 수집 진행률)
- Xiaohongshu 실제 검색 재검토 (Playwright persistent context 등)

---

## v0.9.0 — 영상 품질 평가

- 중복 영상 탐지
- 조회수 대비 좋아요율 분석
- 인기 영상 선별 기능

---

## v1.0.0 — AI 기능 추가

- AI 제품 분석
- AI 제목 생성
- AI 해시태그 생성

---

## v1.1.0 — 캡컷 연동

- 캡컷 연동
- 쇼츠 제작 지원

---

## v1.2.0 — 업로드 지원 검토

---

## v1.0.0 — 플랫폼 완성

쇼핑쇼츠 제작자를 위한 영상 리서치 + 검색 수집 + 관리 + 다운로드 추적 플랫폼 완성

---

## 장기 목표

개인용 도구로 시작하지만
향후 SaaS 또는 설치형 프로그램으로 확장 가능한 구조를 유지한다.
