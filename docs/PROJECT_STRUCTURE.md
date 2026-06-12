# PROJECT_STRUCTURE

## 현재 구현 기준 (v0.1~v0.3) + v0.4 방향

---

## 기술 스택

| 영역 | 기술 |
|------|------|
| Frontend | React 19 + TypeScript |
| Build Tool | Vite 8 |
| UI | TailwindCSS 3 |
| Desktop | Electron 36 |
| Local DB | SQLite (better-sqlite3) |
| State Management | Zustand 5 |
| Icons | Lucide React |
| Font | Pretendard + Inter |

---

## 프로젝트 구조

```
ClipMiner/
│
├── docs/                          # 프로젝트 문서
│
├── electron/
│   ├── main.cjs                   # Electron 메인 프로세스, IPC 핸들러
│   ├── preload.cjs                # contextBridge API 노출
│   └── database.cjs               # SQLite DB 함수
│
├── src/
│   ├── components/                # 공통 UI 컴포넌트
│   │   ├── AddVideoModal.tsx       # 영상 수동 추가 모달
│   │   ├── PlatformBadge.tsx       # 플랫폼 배지
│   │   ├── StatCard.tsx            # 통계 카드
│   │   └── VideoCard.tsx           # 영상 카드
│   │
│   ├── pages/                     # 화면 단위 컴포넌트
│   │   ├── Dashboard.tsx           # 저장된 영상 목록 화면
│   │   ├── VideoDetail.tsx         # 영상 상세 화면
│   │   ├── Search.tsx              # 검색 화면 (v0.4 신설 예정)
│   │   └── Settings.tsx            # 설정 화면
│   │
│   ├── services/                  # 외부 연동 로직
│   │   ├── videoService.ts         # DB 영상 CRUD 서비스
│   │   └── search/                 # 검색 서비스 (v0.4 신설 예정)
│   │       ├── SearchService.ts    #   공통 인터페이스
│   │       ├── DouyinSearchService.ts        # Douyin 검색 구현체
│   │       ├── XiaohongshuSearchService.ts   # Xiaohongshu 검색 구현체
│   │       └── MockSearchService.ts          # 개발/테스트용 mock
│   │
│   ├── stores/                    # Zustand 상태 관리
│   │   ├── dashboardStore.ts       # 저장된 영상 목록 상태
│   │   ├── navigationStore.ts      # 페이지 네비게이션 상태
│   │   ├── searchStore.ts          # 검색 상태 (v0.4 신설 예정)
│   │   └── settingsStore.ts        # 설정 상태
│   │
│   ├── types/                     # TypeScript 타입 정의
│   │   ├── electron.d.ts           # ElectronAPI 타입
│   │   ├── search.ts               # 검색 관련 타입 (v0.4 신설 예정)
│   │   └── video.ts                # Video, Platform, DownloadStatus 타입
│   │
│   ├── constants/
│   │   ├── dummyData.ts            # 브라우저 fallback 더미 데이터
│   │   └── platforms.ts            # 플랫폼 목록, 정렬 옵션 상수
│   │
│   ├── utils/
│   │   └── format.ts               # 숫자/날짜 포맷 유틸
│   │
│   ├── App.tsx                    # 루트 컴포넌트, 페이지 라우팅
│   └── main.tsx                   # React 진입점
│
├── data/
│   └── clipminer.sqlite           # 로컬 SQLite DB (gitignore)
│
└── ...
```

---

## 화면 구조

### Search (v0.4 신설 예정)

ClipMiner의 핵심 화면

- 검색어 입력
- 플랫폼 선택 (전체 / Douyin / Xiaohongshu)
- 검색 결과 리스트 (조회수/좋아요/댓글/최신순 정렬)
- 검색 결과 영상 선택 → Dashboard에 저장

---

### Dashboard

저장된 영상 목록 화면

- 영상 카드 그리드
- 플랫폼 필터
- 키워드 검색 (저장된 영상 대상)
- 정렬 선택
- 통계 카드

---

### Video Detail

영상 상세 화면

- 영상 정보 (URL, 제품명, 조회수, 좋아요, 댓글, 업로드 날짜)
- 태그 인라인 편집
- 메모 인라인 편집
- 즐겨찾기 토글
- 다운로드 관리 섹션
- 영상 삭제

---

### Settings

환경 설정 화면

- 앱 정보 (버전, DB 경로)
- 기본 플랫폼 / 정렬 설정

---

## 서비스 레이어 설계

### 현재 (v0.1~v0.3)

```
Renderer → videoService.ts → window.electronAPI → IPC → database.cjs → SQLite
```

### v0.4 검색 추가 후

```
Renderer → searchStore.ts → SearchService (interface)
                              ├── MockSearchService      (개발용)
                              ├── DouyinSearchService    (실제 연동)
                              └── XiaohongshuSearchService (실제 연동)

Renderer → dashboardStore.ts → videoService.ts → window.electronAPI → IPC → database.cjs → SQLite
```

---

## 설계 원칙

- 핵심 기능(검색 수집)과 보조 기능(수동 관리)을 명확히 분리한다.
- 검색 서비스는 Adapter 패턴으로 mock → 실제 구현으로 교체 가능하게 설계한다.
- 브라우저 모드 fallback은 Mock 서비스로 처리한다.
- 향후 SaaS 확장을 고려한다.
