# ClipMiner

> 쇼핑쇼츠 제작자를 위한 **해외 숏폼 영상 리서치 · 수집 · 관리** 데스크톱 도구.
> 검색어로 Douyin/Xiaohongshu 영상을 검색해 조회수 높은 영상을 찾아 저장·다운로드 추적까지 관리한다.

- **상태**: [docs/STATUS.md](docs/STATUS.md) (현재 상태 SSOT)
- **로드맵**: [docs/ROADMAP.md](docs/ROADMAP.md)
- **결정 기록**: [docs/DECISIONS.md](docs/DECISIONS.md)
- **운영 체계**: Common Brain OS v1.0 — [cozybuilder-ops](https://github.com/cozybuilder/cozybuilder-ops)

## 기술 스택

| 영역 | 기술 |
|------|------|
| Frontend | React 19 + TypeScript |
| Build | Vite 8 |
| UI | TailwindCSS 3 |
| Desktop | Electron 36 |
| Local DB | SQLite (better-sqlite3) |
| State | Zustand 5 |

## 개발/실행

```bash
npm install
npm run electron:dev   # Vite + Electron 개발 모드
npm run build          # 타입체크 + 렌더러 빌드
npm run dist           # Windows 설치본(nsis/portable) 패키징
```

자세한 구조는 [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md), 배포·사용 안내는 [docs/DEPLOYMENT_NOTES.md](docs/DEPLOYMENT_NOTES.md) 참조.

## 범위 원칙

- 자동 다운로드 / 로그인 우회 / DRM 우회는 **영구 제외**.
- 개인용 도구로 시작하되 향후 SaaS·설치형 확장을 고려한 구조를 유지한다.

---

_Common Brain OS v1.0 · ClipMiner_
