# ROADMAP

## ClipMiner 개발 로드맵

핵심 목표: **영상 URL 입력 → 내장 yt-dlp 다운로드 → 로컬 저장·관리 → 쇼츠 제작 상태 추적·관리**

> 정체성 변경(2026-06-26, 코지 결정): "검색·탐색·수집 도구" → "URL 다운로드 + 쇼츠 제작 관리 데스크톱 프로그램".
> 아래 "폐기된 방향"의 검색 자동수집 계열 기능은 더 이상 추진하지 않으며 코드에서 제거되었다.

---

## v0.1.0 — 영상 탐색·저장·관리 ✅ 완료

저장된 영상 목록 관리, 태그·메모 편집, 즐겨찾기, Settings 화면, SQLite DB 연동

---

## v0.2.0 — 영상 추가·삭제 ✅ 완료

영상 수동 추가 (URL 중복 방지), 영상 삭제 (2단계 확인)

---

## v0.3.0 — 다운로드 상태 관리 ✅ 완료

다운로드 상태 관리, 로컬 파일 등록/열기, 다운로드 완료 날짜 기록

---

## 현재(v0.1.1) — URL 다운로드 + 제작 관리 ✅ 완료

**ClipMiner의 현재 핵심.** 패키지 빌드 버전 0.1.1 (Windows nsis/portable).

- **URL 기반 다운로드**: URL 입력 → 내장 yt-dlp 실행 → 로컬 mp4 저장 → `videos` 등록
  - Douyin / Xiaohongshu URL 지원, 플랫폼 자동 감지
  - cookies.txt **경로 설정**(설정값 → `data/cookies.txt` → 없으면 쿠키 없이 실행, 브라우저 쿠키 자동 추출 안 함)
  - yt-dlp 앱 내장(`resources/bin`), ffmpeg는 시스템 PATH(선택)
- **영상 저장/관리**: 제목 한국어 변환(원본/번역), 태그 한/중, 메모, 즐겨찾기
- **제작완료 상태 관리**: `is_produced`/`produced_at`/`production_note` (VideoDetail 토글)
- **제작영상 관리**: 완성본 등록·원본 연결·플랫폼/URL/메모·재생·폴더 열기 (`produced_videos`)
- **일괄 작업**: 선택 → 제작완료/미제작/즐겨찾기 일괄, 선택 삭제
- **로컬 영상 재생**: `clip://` 커스텀 프로토콜 (hover 미리보기/클릭 재생)
- **삭제 EBUSY 대응**: 재생 핸들 해제 + `fs.unlink` 재시도, 잠금 시 DB 보존
- **배포**: Windows 설치형(nsis) / 무설치형(portable), userData 경로, DB 자동 마이그레이션

---

## 다음 후보 (미확정 — 코비 우선순위 결정 대기)

> 아래는 전부 **후보/미확정**이다. 확정 시 STATUS/DECISIONS에 반영한 뒤 착수한다.

- 제품 기능: 다운로드 진행률 표시(IPC 이벤트), 저장 폴더 설정, 다운로드 상태별 필터 / 통계 Dashboard, 중복 영상 탐지, 인기 영상 선별, AI 제목/해시태그 생성, 캡컷 연동
- 배포/유통(최근 논의): **GitHub Release 기반 exe 배포 + 다운로드 링크**, Homepage Programs **다운로드형 등록** 연동 ([STATUS.md](STATUS.md) · [HOMEPAGE_REGISTRATION.md](HOMEPAGE_REGISTRATION.md))
- 운영(미확정): 관리자 통계(다운로드/사용 집계), 광고 노출 — 도입 여부·방식 미정

---

## 폐기된 방향 (검색 자동수집 — 추진 안 함)

과거 v0.4 "Search Collector" / v0.5 "Real Search Engine"(Douyin hidden BrowserWindow 추출, XHS 실험 격리)은
검색 자동수집 도구를 전제로 한 계획이었다. 정체성 재정의로 **폐기**되었고 관련 코드(Search 화면, `src/services/search`,
hidden BrowserWindow, 로그인/세션 관리)는 제거되었다.

- 당시 기술 분석 기록은 `docs/REAL_SEARCH_RESEARCH.md`(XHS 한계), `docs/DOWNLOAD_PLAN.md`(구 다운로드 설계)에 historical로 남겨둔다.

---

## 장기 목표

개인용 데스크톱 도구로 운영하며, 향후 설치형 배포(Homepage 다운로드 연결) 중심으로 확장한다.
