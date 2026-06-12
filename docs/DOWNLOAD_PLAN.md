# ClipMiner v0.6 — 다운로드 기능 설계

작성일: 2026-06-11  
상태: 설계 단계 (구현 전)

---

## 1. 목표

v0.5에서 검색 결과로 수집한 Douyin 영상 URL을 기반으로,
사용자가 영상을 로컬에 저장할 수 있는 다운로드 기능을 제공한다.

**핵심 원칙 (변경 불가)**
- 로그인 우회 없음
- DRM 우회 없음
- 플랫폼 이용약관 위반 수단 제공 없음
- 자동 대량 다운로드 없음 (사용자 1회 액션 = 1건 다운로드)

---

## 2. 다운로드 방식 후보 비교

### 방식 A — 외부 다운로드 사이트 열기 + URL 복사

| 항목 | 내용 |
|------|------|
| 구현 난이도 | ⭐ 낮음 |
| 안정성 | ⭐⭐⭐ 높음 (사용자가 직접 진행) |
| 플랫폼 리스크 | 없음 (ClipMiner는 브라우저 열기만 수행) |
| 사용자 경험 | 보통 (외부 브라우저로 이동) |
| 추가 의존성 | 없음 |

동작 흐름:
1. 사용자가 검색 결과에서 "다운로드" 클릭
2. ClipMiner가 video_url을 클립보드에 복사
3. 외부 다운로드 사이트(snaptik.app 등)를 기본 브라우저로 열기
4. 사용자가 직접 URL 붙여넣기 → 다운로드 진행
5. 완료 후 ClipMiner에서 "다운로드 완료" 수동 표시

**v0.6 1차 구현 방식으로 선정**

---

### 방식 B — 다운로드 사이트 자동 입력 보조

| 항목 | 내용 |
|------|------|
| 구현 난이도 | ⭐⭐ 중간 |
| 안정성 | ⭐⭐ 중간 (사이트 변경 시 깨짐) |
| 플랫폼 리스크 | 낮음 (사용자가 직접 다운로드) |
| 사용자 경험 | 좋음 |
| 추가 의존성 | hidden BrowserWindow + DOM 입력 |

동작 흐름:
1. hidden BrowserWindow에서 다운로드 사이트 열기
2. URL 자동 입력 → "다운로드" 버튼 클릭
3. 결과 링크를 사용자에게 전달하거나 직접 다운로드 트리거

**리스크**: 제3자 사이트 구조 변경 시 즉시 깨짐. v0.6에서는 보류.

---

### 방식 C — yt-dlp 연동

| 항목 | 내용 |
|------|------|
| 구현 난이도 | ⭐⭐⭐ 높음 |
| 안정성 | ⭐⭐⭐⭐ 높음 (검증된 도구) |
| 플랫폼 리스크 | 중간 (yt-dlp 정책에 따름) |
| 사용자 경험 | ⭐⭐⭐⭐⭐ 최고 (앱 내 완결) |
| 추가 의존성 | yt-dlp 바이너리 번들링 또는 PATH 경로 |

동작 흐름:
1. Electron main process에서 `child_process.spawn('yt-dlp', [url, '-o', outputPath])`
2. 진행률 파싱 → IPC → React 진행률 표시
3. 완료 후 local_file_path DB 저장

**고려 사항**:
- yt-dlp는 Douyin 쿠키 없이도 일부 공개 영상 다운로드 가능
- 쿠키 필요 시 `--cookies` 옵션으로 persist:douyin 세션 쿠키 전달 가능 (별도 설계 필요)
- 바이너리 번들링 시 앱 크기 증가 (~10MB)

**v0.6 이후 단계에서 검토**

---

## 3. v0.6 구현 계획 (방식 A 기준)

### 3.1 UI 변경

**SearchResultCard (또는 VideoCard) 컴포넌트**
```
[ 🔗 URL 복사 ]  [ ↗ 다운로드 페이지 열기 ]  [ ✓ 완료 표시 ]
```

- **URL 복사**: `navigator.clipboard.writeText(video_url)` → 토스트 표시
- **다운로드 페이지 열기**: `shell.openExternal(video_url)` — 기본 브라우저로 열기
- **완료 표시**: 수동 클릭 → `download_status = 'completed'` DB 저장

### 3.2 IPC 채널 추가

| 채널 | 방향 | 용도 |
|------|------|------|
| `download:openExternal` | renderer → main | `shell.openExternal(url)` 호출 |
| `download:markComplete` | renderer → main | DB `download_status` = `'completed'` 갱신 |
| `download:setLocalPath` | renderer → main | DB `local_file_path` 갱신 (수동 지정) |

※ `shell.openPath`는 이미 구현됨. `shell.openExternal`은 신규 추가.

### 3.3 DB 연동

`videos` 테이블에 이미 존재하는 컬럼 사용:

| 컬럼 | 타입 | 용도 |
|------|------|------|
| `download_status` | TEXT | `'none'` / `'pending'` / `'completed'` / `'failed'` |
| `local_file_path` | TEXT | 로컬 저장 경로 (방식 C 구현 후 사용) |
| `downloaded_at` | TEXT | 완료 시각 (ISO 8601) — 신규 컬럼 추가 필요 |

**마이그레이션**: `downloaded_at` 컬럼 추가 필요 (nullable).

### 3.4 상태 표시

```
none       → 회색 아이콘 (다운로드 버튼 표시)
pending    → 노란색 아이콘 (진행 중 — 방식 C 전용)
completed  → 초록색 체크 아이콘
failed     → 빨간색 아이콘 + 재시도 버튼
```

---

## 4. v0.7+ — yt-dlp 연동 설계 (예비)

### 4.1 바이너리 배포 전략

**옵션 1**: 앱 번들에 플랫폼별 yt-dlp 바이너리 포함  
**옵션 2**: 설치 후 `PATH`에서 yt-dlp 탐색, 없으면 다운로드 안내  
**권장**: 옵션 2 (번들 크기 최소화)

### 4.2 다운로드 흐름 (yt-dlp)

```
사용자 클릭
  ↓
main.cjs: spawn('yt-dlp', ['--no-playlist', '-o', savePath, videoUrl])
  ↓
stdout 파싱: [download]  45.2% of ~12.34MiB at 2.10MiB/s ETA 00:05
  ↓
IPC event: download:progress { id, percent, speed, eta }
  ↓
React: 진행률 바 표시
  ↓
완료: DB local_file_path, download_status='completed', downloaded_at 갱신
```

### 4.3 저장 위치

- 기본: `{userData}/downloads/{platform}/{videoId}.mp4`
- 사용자 지정: Settings > 다운로드 폴더 선택 (`dialog.showOpenDialog`)
- DB에 절대 경로 저장

### 4.4 제외 사항

- 쿠키 기반 로그인 세션 자동 주입 (별도 사용자 동의 필요)
- 동시 다운로드 큐 (v0.8 이후)
- 자막/댓글 병합 (v0.8 이후)

---

## 5. 보안 / 윤리 원칙

1. **1회 액션 = 1건**: 자동 일괄 다운로드 기능 제공하지 않음
2. **사용자 명시적 동작 필요**: 각 영상마다 사용자가 직접 클릭
3. **로그인 우회 없음**: yt-dlp 사용 시에도 사용자 세션을 직접 주입하지 않음
4. **DRM 우회 없음**: DRM 보호 콘텐츠는 다운로드 시도하지 않음
5. **플랫폼 제한 우회 없음**: 지역 제한, 연령 제한 등 우회 수단 제공하지 않음
6. **무단 대량 다운로드 없음**: 수집한 데이터를 자동으로 일괄 다운로드하는 기능 없음

---

## 6. 마일스톤

| 버전 | 내용 |
|------|------|
| v0.6 | 방식 A: URL 복사 + 외부 브라우저 열기 + 수동 완료 표시 |
| v0.7 | 방식 C: yt-dlp 연동 (진행률 표시, 저장 위치 선택) |
| v0.8 | 다운로드 큐, 재시도, 파일 존재 확인 |

---

*ClipMiner v0.6 다운로드 기능 설계 — 작업 전 검토 필수*
