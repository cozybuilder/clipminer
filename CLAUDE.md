# CLAUDE.md — ClipMiner

> Claude Code가 이 저장소에서 작업할 때 참고하는 지침.
> 운영 표준은 Common Brain OS v1.0([cozybuilder-ops](https://github.com/cozybuilder/cozybuilder-ops))을 따른다.

## 프로젝트 개요

ClipMiner는 Electron + React 19 + Vite + SQLite 기반 Windows 데스크톱 앱이다.
Douyin/Xiaohongshu 영상 URL을 입력 → 내장 yt-dlp로 다운로드·로컬 저장 → 제작 진행 상태와 완성된 제작영상까지 관리한다.

## 주요 명령

```bash
npm run electron:dev   # 개발(Vite + Electron 동시 실행)
npm run type-check     # tsc -b 타입 체크
npm run build          # 타입체크 + vite build
npm run rebuild        # better-sqlite3 네이티브 재빌드
npm run dist           # electron-builder Windows 패키징
```

## 아키텍처

```
Renderer(React) → stores(Zustand) → services → window.electronAPI → IPC → electron/database.cjs → SQLite
다운로드: Download → downloadService → IPC download:video → main.cjs(yt-dlp spawn) → videos 저장
재생: 로컬 mp4 → clip:// 커스텀 프로토콜 → net.fetch(file URL)
```

- `electron/` : main.cjs(IPC, yt-dlp 다운로드, clip:// 프로토콜), preload.cjs(contextBridge), database.cjs(SQLite)
- `src/pages` : Dashboard / VideoDetail / Download / ProducedVideos / Settings
- `src/services` : downloadService(다운로드), videoService(영상 CRUD)
- 상세: [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md)

## 제약 (영구 준수)

- 검색 자동수집 / 로그인 우회 / DRM 우회 / 무단 대량 다운로드 **구현 금지**.
- 1회 액션 = 1건 처리 원칙(URL 1개 = 1건 다운로드).
- cookies.txt는 사용자가 직접 지정한 경로만 사용한다(브라우저 쿠키 자동 추출 안 함).
- 데스크톱 전용. 웹앱으로 재구현하지 않는다(→ [docs/STATUS.md](docs/STATUS.md)).

## 작업 가드

- 작업 전 현재 폴더가 지정 저장소(clipminer)인지 확인한다. 다르면 수정/명령을 멈추고 "작업 폴더가 잘못되었습니다"라고 보고한다.
- 완료 보고는 Common Brain [PLAYBOOK.md P3.3](https://github.com/cozybuilder/cozybuilder-ops/blob/main/PLAYBOOK.md) 형식(코드블록)을 따른다.

## 문서 규칙 (Single Source of Truth)

- 진입 요약 → [README.md](README.md) / 현재 상태 → [docs/STATUS.md](docs/STATUS.md) / 계획 → [docs/ROADMAP.md](docs/ROADMAP.md)
- 결정(유효/폐기) → [docs/DECISIONS.md](docs/DECISIONS.md) / 변경 이력 → [docs/CHANGELOG.md](docs/CHANGELOG.md)
- 정체성/목표 → [docs/기준정보.md](docs/기준정보.md) / 기능 범위 → [docs/기능정의서.md](docs/기능정의서.md) / 저장 구조 → [docs/DB설계서.md](docs/DB설계서.md)
- 홈페이지 등록값 → [docs/HOMEPAGE_REGISTRATION.md](docs/HOMEPAGE_REGISTRATION.md)
- 같은 사실을 여러 문서에 중복 기록하지 않는다. 링크로 참조한다.

---

_Common Brain OS v1.0 · ClipMiner_
