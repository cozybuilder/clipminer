# ClipMiner

> **URL 기반 영상 다운로드 + 쇼츠 제작 관리** Windows 데스크톱 프로그램.
> Douyin/Xiaohongshu 영상 URL을 입력하면 내장 yt-dlp로 다운로드해 로컬에 저장하고,
> 저장한 원본의 제작 진행 상태와 완성된 제작영상(업로드 결과)까지 관리한다.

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
| 다운로더 | yt-dlp (앱 내장) · ffmpeg (시스템 PATH, 선택) |

## 개발/실행

```bash
npm install
npm run electron:dev   # Vite + Electron 개발 모드
npm run build          # 타입체크 + 렌더러 빌드
npm run dist           # Windows 설치본(nsis/portable) 패키징
```

자세한 구조는 [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md), 배포·사용 안내는 [docs/DEPLOYMENT_NOTES.md](docs/DEPLOYMENT_NOTES.md) 참조.

## 주요 기능

- URL 입력 → 내장 yt-dlp 다운로드 (Douyin / Xiaohongshu), 다운로드 상태 추적
- 다운로드 영상 저장·관리 (제목 한국어 변환, 태그 한/중, 메모, 즐겨찾기)
- 제작완료 상태 관리 + 제작영상(완성본) 등록·관리
- 일괄 작업 (제작완료/미제작/즐겨찾기), 영상 삭제(로컬 파일 포함)
- 로컬 영상 재생(`clip://`), cookies.txt 경로 설정, Windows 설치형/무설치형 배포

## 범위 원칙

- 검색 자동수집 / 로그인 우회 / DRM 우회 / 무단 대량 다운로드는 **영구 제외**.
- 1회 액션 = 1건 처리. cookies.txt는 사용자가 직접 지정(자동 브라우저 쿠키 추출 안 함).
- 데스크톱 전용 프로그램으로 유지한다(웹앱으로 재구현하지 않음). Homepage에는 다운로드형 프로그램으로 등록한다.

---

_Common Brain OS v1.0 · ClipMiner_
