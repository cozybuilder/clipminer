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
| 구분(type) | `web`로 근사 등록 + **다운로드형**으로 노출 (웹 실행 redirect 대상 아님 — 아래 쟁점 참조) |
| 이름(name) | `ClipMiner` |
| slug | `clipminer` (lib/apps.ts·lib/site.ts와 일치 필수) |
| 부제(subtitle) | 숏폼 영상 URL 다운로드 + 쇼츠 제작 관리 데스크톱 프로그램 (Windows) |
| 요약(summary) | Douyin·Xiaohongshu 영상 URL을 내려받아 저장하고, 쇼츠 제작 진행 상태까지 관리합니다. |
| 설명(description) | ClipMiner는 쇼핑쇼츠 제작자를 위한 Windows 데스크톱 프로그램입니다. Douyin·Xiaohongshu 영상 URL을 입력하면 내장 yt-dlp로 다운로드해 로컬에 저장하고, 제목·태그·메모로 관리하며, 제작완료 상태와 완성된 제작영상(업로드 결과)까지 한곳에서 관리합니다. (검색 자동수집·로그인 우회·DRM 우회·무단 대량 다운로드는 제공하지 않습니다.) |
| 주요 기능(features) | • URL 기반 영상 다운로드 (Douyin / Xiaohongshu, 내장 yt-dlp)<br>• 다운로드 영상 저장·태그·메모·즐겨찾기 (제목 한국어 변환)<br>• 제작완료 상태 관리 + 제작영상(완성본) 관리<br>• 일괄 작업(제작완료/미제작/즐겨찾기) · 로컬 영상 재생<br>• 로컬 SQLite 저장 · Windows 설치형/무설치형 |
| 실행 방식 | **다운로드형** — 설치본(exe) / 무설치(exe) 다운로드 버튼 (웹 실행 URL 없음) |
| 공개 상태(status) | `draft`로 먼저 저장 → 검수 후 `published` |
| 정렬 순서(sort_order) | 기존 프로그램과 조율 후 지정 |
| 대표 이미지(image) | ⛔ 자산 준비 필요(아래) |
| 스크린샷(screenshots) | ⛔ 자산 준비 필요(아래) |
| 다운로드 링크 | ⛔ 설치본 exe / 무설치 exe 배포 위치 확정 후 등록 |

## 필요 자산 (별도 준비)

- 대표 이미지 1장(홈페이지 Admin 업로드, storage folder `programs`).
- 스크린샷 N장(folder `programs/screenshots`). Dashboard/Search/Settings 화면 권장.
- ※ 이미지 생성은 본 작업 범위 외.

## 결정 사항 / 남은 쟁점

1. **데스크톱 다운로드형으로 확정 (2026-06-26, 코지 결정)**: ClipMiner는 웹앱으로 재구현하지 않는다.
   Homepage에는 `/apps/clipminer` 웹 실행(launch-token redirect)이 아니라 **Programs 소개 + 다운로드형 프로그램**으로 등록한다.
   `programs.type` enum이 `web`/`mobile`뿐이므로 `type=web`로 근사 등록하되, 노출/실행은 **설치본·무설치 exe 다운로드 버튼**으로 한다.
   → 통합 원칙: [PROGRAM_INTEGRATION.md](https://github.com/cozybuilder/cozybuilder-ops/blob/main/PROGRAM_INTEGRATION.md) (본체는 독립 프로젝트 유지, Homepage는 소개/권한/진입/다운로드만).
   - 남은 작업: `type`에 데스크톱/다운로드 구분이 없으므로, Admin/스키마에 다운로드형 표현(다운로드 링크 필드 등) 보강이 필요한지 코비 확인.
2. **homepage 측 설명 정정 — 완료**: `homepage/lib/site.ts`·`lib/apps.ts`의 clipminer 설명("자동 클립 채굴/하이라이트")을
   위 표 기준(URL 다운로드 + 제작 관리)으로 정정 완료(homepage repo commit `7496aa5`). Admin CMS published 행 입력은 별도 운영 작업으로 남는다.

## 실행 경로 (제안)

- 등록 자체: 코지/코비가 Admin `/admin/programs`에서 본 시트 값으로 신규 생성(status=draft) → 검수 → published.
- 코드 정정(homepage lib/site.ts·apps.ts 설명 동기화)은 homepage repo 작업으로 분리.

---

_Common Brain OS v1.0 · ClipMiner_
