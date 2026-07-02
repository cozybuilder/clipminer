# DB설계서

## v0.1.1 (현재 구현 기준 — `electron/database.cjs` 대조)

---

## DB 운영 원칙

ClipMiner는 로컬 SQLite DB를 사용한다.

- 개인 사용과 빠른 개발을 우선한다.
- 서버 및 클라우드 DB는 사용하지 않는다.
- 로그인 기능은 없다.
- 앱 실행 시 `ALTER TABLE`로 신규 필드를 안전하게 마이그레이션한다.
- 향후 SaaS 전환을 고려하여 PostgreSQL로 이전 가능한 구조를 유지한다.

---

## DB 설계 범위

ClipMiner는 아래 기능을 지원하기 위한 데이터 구조를 설계한다.

```
URL 다운로드(내장 yt-dlp) → 영상 저장 → 영상 관리 → 제작 상태/제작영상 관리
```

AI 기능, 사용자 계정, 구독 시스템, 자동 다운로드 작업 큐 테이블은 제외한다.
(사용자가 요청한 URL 1건 다운로드는 별도 작업 테이블 없이 `videos` 행의 `download_status`/`local_file_path`로 관리한다.)

---

## 주요 테이블

### 1. videos

수집 또는 저장한 영상 정보를 관리한다.

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| id | INTEGER PK | AUTOINCREMENT | 고유 식별자 |
| platform | TEXT | NOT NULL | 플랫폼 (douyin / xiaohongshu) |
| video_url | TEXT | NOT NULL | 원본 영상 URL (중복 방지) |
| title | TEXT | | 영상 제목 (레거시/호환) |
| original_title | TEXT | '' | 원본 제목(중국어 등) |
| translated_title | TEXT | '' | 한국어 관리용 제목(자동 변환) |
| product_name | TEXT | | 영상에 등장하는 제품명 |
| thumbnail_url | TEXT | | 썸네일 이미지 URL |
| views_count | INTEGER | 0 | 조회수 |
| likes_count | INTEGER | 0 | 좋아요 수 |
| comments_count | INTEGER | 0 | 댓글 수 |
| uploaded_at | TEXT | | 원본 업로드 일자 |
| is_favorite | INTEGER | 0 | 즐겨찾기 여부 (0/1) |
| is_saved | INTEGER | 0 | 저장 여부 (0/1) |
| memo | TEXT | '' | 사용자 메모 |
| download_status | TEXT | 'not_downloaded' | 다운로드 상태 |
| local_file_path | TEXT | '' | 로컬 영상 파일 경로 |
| downloaded_at | TEXT | '' | 다운로드 완료 일시 |
| is_produced | INTEGER | 0 | 제작 완료 여부 (0/1) — v0.1 추가개발 |
| produced_at | TEXT | '' | 제작 완료 일시 — v0.1 추가개발 |
| production_note | TEXT | '' | 제작 메모 — v0.1 추가개발 |
| created_at | TEXT | datetime('now') | 레코드 생성 일시 |
| updated_at | TEXT | datetime('now') | 레코드 수정 일시 |

#### download_status 허용값

| 값 | 설명 |
|----|------|
| not_downloaded | 미다운로드 (기본값) |
| downloaded | 다운로드 완료 (downloaded_at 자동 기록) |
| editing | 편집 중 |
| uploaded | 업로드 완료 |
| excluded | 제외 |

---

### 2. tags

영상 분류용 태그 정보를 관리한다.

| 필드 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK | 고유 식별자 |
| name | TEXT | 태그명 (UNIQUE) — 원본(중국어 등) |
| translated | TEXT | 한국어 번역 태그 (기본 '') |
| created_at | TEXT | 레코드 생성 일시 |
| updated_at | TEXT | 레코드 수정 일시 |

---

### 3. video_tags

영상과 태그의 연결 정보를 관리한다.

| 필드 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK | 고유 식별자 |
| video_id | INTEGER FK | videos.id 참조 (CASCADE DELETE) |
| tag_id | INTEGER FK | tags.id 참조 (CASCADE DELETE) |
| created_at | TEXT | 레코드 생성 일시 |

UNIQUE 제약: (video_id, tag_id)

---

### 4. produced_videos (v0.1 추가개발)

내가 직접 제작·업로드한 완성 영상(쇼츠/릴스)을 관리한다.

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| id | INTEGER PK | AUTOINCREMENT | 고유 식별자 |
| source_video_id | INTEGER FK | NULL | 연결된 원본 videos.id (ON DELETE SET NULL) |
| title | TEXT | NOT NULL | 완성 영상 제목 |
| local_file_path | TEXT | NOT NULL | 완성 영상 로컬 파일 경로 |
| platform | TEXT | '' | 업로드 플랫폼 (Instagram/TikTok/YouTube Shorts/기타) |
| upload_url | TEXT | '' | 업로드된 게시물 URL |
| memo | TEXT | '' | 제작/업로드 메모 |
| created_at | TEXT | datetime('now') | 레코드 생성 일시 |
| uploaded_at | TEXT | '' | 업로드 일자 |

> 원본 영상이 삭제돼도 제작영상은 유지되며 source_video_id만 NULL로 끊긴다(ON DELETE SET NULL).

---

## 마이그레이션 전략

기존 DB가 있어도 앱 실행 시 신규 필드를 안전하게 추가한다.

`migrateDb()` 함수에서 `PRAGMA table_info(videos)`로 컬럼 목록을 확인한 뒤, 없는 컬럼만 `ALTER TABLE`로 추가한다.

현재 마이그레이션 대상 필드:
- `download_status` — v0.3.x 추가
- `local_file_path` — v0.3.x 추가
- `downloaded_at` — v0.3.x 추가
- `original_title` / `translated_title` — 제목 이중화 추가
- `tags.translated` — 태그 한국어 번역 추가
- `is_produced` / `produced_at` / `production_note` — v0.1 추가개발(제작 상태)
- (신규 테이블) `produced_videos` — `CREATE TABLE IF NOT EXISTS`로 생성

---

## 정렬 기준

videos 테이블의 다음 필드를 기준으로 정렬한다.

| 정렬 옵션 | 기준 필드 |
|----------|----------|
| 최신순 | uploaded_at DESC |
| 조회수순 | views_count DESC |
| 좋아요순 | likes_count DESC |
| 댓글순 | comments_count DESC |

---

## 검색 기준

다음 필드를 기준으로 검색한다.

| 검색 대상 | 필드 |
|----------|------|
| 제목 검색 | videos.title |
| 제품명 검색 | videos.product_name |

---

## DB 함수 목록

| 함수 | 설명 |
|------|------|
| initDb() | DB 초기화, 테이블 생성, 마이그레이션, 시드 데이터 |
| listVideos() | 전체 영상 목록 조회 |
| getVideo(id) | 단일 영상 조회 |
| createVideo(input) | 영상 생성 (중복 URL 방지) |
| deleteVideo(id) | 영상 삭제 (video_tags 포함 트랜잭션) |
| toggleFavorite(id) | 즐겨찾기 토글 |
| updateMemo(id, memo) | 메모 수정 |
| updateTags(id, tags) | 태그 수정 |
| updateDownloadStatus(id, status) | 다운로드 상태 변경 |
| updateLocalFilePath(id, filePath) | 로컬 파일 경로 저장 |
| updateProductionStatus(id, isProduced, note) | 제작 상태 토글 + 제작 메모 (v0.1) |
| listProducedVideos() | 제작영상 목록 조회 (v0.1) |
| getProducedVideo(id) | 제작영상 단건 조회 (v0.1) |
| createProducedVideo(input) | 제작영상 등록 (v0.1) |
| updateProducedVideo(id, input) | 제작영상 수정 (v0.1) |
| deleteProducedVideo(id) | 제작영상 삭제 (v0.1) |

---

## 제외 테이블

다음 테이블은 향후 버전에서 추가하거나 영구 제외한다.

| 테이블 | 용도 | 상태 |
|--------|------|------|
| users | 사용자 계정 | 향후 |
| subscriptions | 구독 시스템 | 향후 |
| downloads | 자동/대량 다운로드 작업 큐 | 영구 제외 (URL 1건 다운로드는 `videos` 행으로 관리 — 별도 큐 없음) |
| ai_analysis | AI 분석 결과 | 향후 (v0.5+) |
| upload_jobs | 자동 업로드 작업 | 향후 (v0.7+) |
| teams | 팀 기능 | 향후 |

---

## 설계 원칙

- 초기에는 단순한 구조를 우선한다.
- 항상 동작하는 상태를 유지한다.
- 개인 사용과 빠른 개발을 우선한다.
- 앱 실행 시 마이그레이션으로 기존 DB를 안전하게 유지한다.
- 향후 SaaS 확장을 고려하되, 현재는 로컬 SQLite 기반으로 설계한다.
