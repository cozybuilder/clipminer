# CLAUDE.md — ClipMiner

> Claude Code가 이 저장소에서 작업할 때 참고하는 지침.
> 운영 표준은 Common Brain OS v1.0([cozybuilder-ops](https://github.com/cozybuilder/cozybuilder-ops))을 따른다.

## 프로젝트 개요

ClipMiner는 Electron + React 19 + Vite + SQLite 기반 Windows 데스크톱 앱이다.
검색어로 Douyin/Xiaohongshu 숏폼 영상을 검색 → 조회수 높은 영상을 찾아 저장 → 다운로드 상태를 추적·관리한다.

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
검색: searchStore → SearchService(interface) → {Douyin, Xiaohongshu, Mock} (Adapter 패턴)
```

- `electron/` : main.cjs(IPC), preload.cjs(contextBridge), database.cjs(SQLite)
- `src/pages` : Dashboard / VideoDetail / Search / Settings
- `src/services/search` : 플랫폼별 검색 구현체(교체 가능)
- 상세: [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md)

## 제약 (영구 준수)

- 자동 다운로드 / 로그인 우회 / DRM 우회 **구현 금지**.
- 1회 액션 = 1건 처리 원칙.
- Douyin은 `persist:douyin` 세션 재사용(로그인 우회 아님). Xiaohongshu 실검색은 실험 격리 상태.

## 문서 규칙 (Single Source of Truth)

- 현재 상태 → [docs/STATUS.md](docs/STATUS.md)
- 계획 → [docs/ROADMAP.md](docs/ROADMAP.md)
- 결정 → [docs/DECISIONS.md](docs/DECISIONS.md)
- 변경 이력 → [docs/CHANGELOG.md](docs/CHANGELOG.md)
- 같은 사실을 여러 문서에 중복 기록하지 않는다. 링크로 참조한다.

---

_Common Brain OS v1.0 · ClipMiner_
