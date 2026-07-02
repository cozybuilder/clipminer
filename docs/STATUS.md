# STATUS — ClipMiner

> Common Brain OS v1.0
> 이 프로젝트의 **살아있는 상태**를 소유하는 단일 문서(SSOT).
> 계획은 [ROADMAP.md](ROADMAP.md), 결정은 [DECISIONS.md](DECISIONS.md)가 소유한다.

## 현재 정체성

ClipMiner는 **URL 기반 영상 다운로드 + 쇼츠 제작 관리 데스크톱 프로그램**(Windows)이다.
(2026-06-26 코지 결정) 웹앱으로 재구현하지 않는다. Homepage에는 `/apps/clipminer` 웹 실행이 아니라
**Programs 소개 + 다운로드형 프로그램**으로 등록한다. → 통합 원칙 [PROGRAM_INTEGRATION.md](https://github.com/cozybuilder/cozybuilder-ops/blob/main/PROGRAM_INTEGRATION.md)

## 현재 상태

- **단계**: 운영/개발 (active) — v0.1.1 패키징 완료, 홈페이지 Programs 등록 준비 중
- **요약**: URL 다운로드(내장 yt-dlp)·영상 저장/관리·제작완료 관리·제작영상 관리·일괄 작업·로컬 재생 구현 완료. 검색 자동수집 기능은 제거됨(과거 계획, [ROADMAP.md](ROADMAP.md) 참조).
- **패키지 빌드 버전**: 0.1.1 (Windows nsis/portable)
- **저장소**: github.com/cozybuilder/clipminer
- **최종 갱신**: 2026-07-02

## 진행 중

- 홈페이지 Programs 등록 준비 — 입력 시트([HOMEPAGE_REGISTRATION.md](HOMEPAGE_REGISTRATION.md))를 실제 정체(다운로드 관리)로 정리 완료. Admin 입력·자산 준비 대기.

## 다음 할 일

- (배포) v0.1.1 exe(설치형/무설치)를 **GitHub Release**로 게시 → 다운로드 링크 확보(방식 결정됨, 게시 대기).
- (운영) 홈페이지 Admin `/admin/programs`에 ClipMiner를 **다운로드형**으로 등록(시트 값, status draft→published) + 대표이미지/스크린샷 + 다운로드 링크 입력.
- (homepage repo) lib/site.ts·lib/apps.ts ClipMiner 설명 정정은 **완료**(homepage commit 7496aa5).

## 변경 이력

| 날짜 | 변경 | 사유 |
|------|------|------|
| 2026-07-02 | 문서 정합성 정리: DECISIONS 유효/폐기 분리, CHANGELOG v0.1.1 정리·검색계열 Historical 분리, DB설계서 코드 대조 정정, 기능정의서 금지문구 정리, ROADMAP 후속 후보 정리 | v0.1.1 실제 구현과 문서 일치 (코비 지시) |
| 2026-06-26 | ClipMiner 정체성 재정의(검색 수집 → URL 다운로드 + 제작 관리), 문서 SSOT 정리(README/CLAUDE/STATUS/ROADMAP/기준정보/기능정의서/HOMEPAGE_REGISTRATION) | 실제 구현(v0.1.1)과 문서 정합, 코지 결정 반영 |
| 2026-06-26 | Common Brain 최소 템플릿 적용(README/CLAUDE/STATUS), 루트 중복문서 정리, GitHub 초기화 | 홈페이지 편입 전 표준 프로젝트 승격 |
| 2026-06-26 | 홈페이지 Programs 등록 시트 작성(HOMEPAGE_REGISTRATION.md) | Admin 입력값 SSOT 확정, 등록 작업 착수 |

---

_Common Brain OS v1.0 · ClipMiner_
