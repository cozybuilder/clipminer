# HOMEPAGE_REGISTRATION — ClipMiner Programs 등록 시트

> Common Brain OS v1.0
> CozyBuilder 홈페이지 **Programs 메뉴 등록**을 위한 입력값 단일 소스.
> 본 시트의 텍스트는 ClipMiner 자체 문서([README.md](../README.md) · [CLAUDE.md](../CLAUDE.md) · [ROADMAP.md](ROADMAP.md))를 SSOT로 작성했다.

## 등록 메커니즘 (조사 결과)

- 실제 노출 데이터 = **Supabase `programs` 테이블** (published 행). 입력 경로: 홈페이지 **Admin CMS** `/admin/programs`.
- 코드(`homepage/lib/site.ts`)의 programs는 **DB가 비었을 때만** 쓰는 fallback. DB에 published 행이 있으면 무시됨.
- 앱 키(`homepage/lib/apps.ts` `clipminer`)는 **이미 존재**(programSlug=`clipminer`, launchUrl 없음). 등록을 위한 코드 추가 불필요.
- 따라서 **등록 = Admin CMS 입력(코드 수정 불필요)**. 단 실제 노출하려면 status=`published` 필요.

## Admin 입력 필드값 (슬러그 고정: `clipminer`)

| 폼 항목 | 값 |
|---------|-----|
| 구분(type) | `web` (컴퓨터 웹프로그램) — ⚠ 아래 쟁점 참조 |
| 이름(name) | `ClipMiner` |
| slug | `clipminer` (lib/apps.ts·lib/site.ts와 일치 필수) |
| 부제(subtitle) | 쇼핑쇼츠 소스 영상 리서치·수집·관리 데스크톱 도구 |
| 요약(summary) | 검색어로 Douyin·Xiaohongshu 인기 영상을 찾아 저장하고 다운로드까지 관리합니다. |
| 설명(description) | ClipMiner는 쇼핑쇼츠 제작자를 위한 해외 숏폼 영상 리서치 도구입니다. 검색어로 Douyin·Xiaohongshu 영상을 검색해 조회수 높은 영상을 찾고, 저장·태그·메모로 관리하며 다운로드 상태를 추적합니다. (자동 다운로드·로그인 우회·DRM 우회는 제공하지 않습니다.) |
| 주요 기능(features) | • 키워드 기반 해외 숏폼 검색 (Douyin / Xiaohongshu)<br>• 조회수·좋아요·댓글·최신순 정렬<br>• 영상 저장 · 태그 · 메모 관리<br>• 다운로드 상태 추적<br>• 로컬 SQLite 저장 |
| 실행 URL(app_url) | (비움 — 독립배포 전. 실행 연결은 별도 작업) |
| 공개 상태(status) | `draft`로 먼저 저장 → 검수 후 `published` |
| 정렬 순서(sort_order) | 기존 프로그램과 조율 후 지정 |
| 대표 이미지(image) | ⛔ 자산 준비 필요(아래) |
| 스크린샷(screenshots) | ⛔ 자산 준비 필요(아래) |

## 필요 자산 (별도 준비)

- 대표 이미지 1장(홈페이지 Admin 업로드, storage folder `programs`).
- 스크린샷 N장(folder `programs/screenshots`). Dashboard/Search/Settings 화면 권장.
- ※ 이미지 생성은 본 작업 범위 외.

## 쟁점 / 결정 필요

1. **데스크톱 vs 웹 모델**: ClipMiner는 Windows(Electron) 설치형. `programs.type` enum은 `web`/`mobile`뿐이고
   플랫폼 실행은 launch-token 웹 redirect 기반. → `type=web`로 근사 등록은 가능하나, 실제 실행/배포는
   "설치본 다운로드 링크" 형태여야 함(웹앱 redirect 아님). 실행 연결 시 모델 정합 결정 필요.
2. **homepage 측 설명 불일치(SSOT 위반)**: `homepage/lib/site.ts`와 `lib/apps.ts`의 clipminer 설명이
   "영상에서 클립을 자동 채굴/하이라이트 추출"로 **실제 정체와 다름**. 본 시트 기준으로 homepage 코드도
   정정 필요(별도 repo·별도 작업).

## 실행 경로 (제안)

- 등록 자체: 코지/코비가 Admin `/admin/programs`에서 본 시트 값으로 신규 생성(status=draft) → 검수 → published.
- 코드 정정(homepage lib/site.ts·apps.ts 설명 동기화)은 homepage repo 작업으로 분리.

---

_Common Brain OS v1.0 · ClipMiner_
