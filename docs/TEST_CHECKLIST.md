# ClipMiner 테스트 체크리스트

쿠키 수정(Chrome 자동 폴백 제거 → cookies.txt 우선) 이후, 배포 exe를 직접 검증하기 위한 사용자용 체크리스트.

> 핵심: 로그 첫 줄이 **"쿠키 방식: 없음"** 또는 **"쿠키 방식: cookies.txt"** 면 성공,
> **"Chrome browser cookies"** 가 보이면 구버전 exe(재빌드 안 됨)다.

---

## 0단계 — 필수 준비 (재빌드)

수정 코드는 소스에만 있을 수 있으므로, 새 패키지를 먼저 만들어야 한다.

- [ ] 실행 중인 **ClipMiner 창을 모두 닫기**
- [ ] **작업 관리자**(Ctrl+Shift+Esc) → ClipMiner 항목 우클릭 → **작업 끝내기** (여러 개면 전부)
- [ ] 종료 확인:
  ```powershell
  Get-Process ClipMiner -ErrorAction SilentlyContinue
  ```
  (아무것도 안 나오면 OK)
- [ ] (권장) Windows 보안 → 실시간 보호 잠시 끄기 (빌드 중 파일 잠금 방지)
- [ ] 재패키징:
  ```powershell
  cd C:\projects\ClipMiner
  npm run dist            # 포터블
  # 또는
  npm run dist:installer  # 설치형
  ```
- [ ] 빌드 로그가 **에러(⨯ EBUSY/EPERM) 없이** 끝남
- [ ] 새 빌드 시각 확인:
  ```powershell
  Get-Item C:\projects\ClipMiner\release\win-unpacked\ClipMiner.exe | Select LastWriteTime
  ```

---

## 1단계 — 실행 파일

- [ ] **포터블**: `C:\projects\ClipMiner\release\win-unpacked\ClipMiner.exe` 더블클릭
- [ ] **설치형**: `C:\projects\ClipMiner\release\ClipMiner Setup 0.1.0.exe` 실행 → 설치 후 ClipMiner 실행
- [ ] (SmartScreen 경고 시) "추가 정보 → 실행"

---

## 2단계 — 데이터 처리

- [ ] 기본: `%APPDATA%\ClipMiner\data` 유지 (기존 DB/다운로드 유지)
- [ ] (선택) 완전 초기화: ClipMiner 종료 후 `%APPDATA%\ClipMiner\data`에서
  - `clipminer.sqlite`(+`-wal`/`-shm`) 삭제 → 재실행 시 새 DB(예시 8개 재삽입)
  - `settings.json` 삭제 → 쿠키 설정 초기화
- [ ] 쿠키 "미설정" 테스트를 하려면: settings의 쿠키 설정 없음 + `data\cookies.txt` 없음

---

## 3단계 — 쿠키 미설정 상태 테스트 (가장 중요)

- [ ] 설정(⚙) → 쿠키 설정 = "설정된 cookies.txt 없음"
- [ ] 다운로드 화면에 Douyin 영상 URL 붙여넣고 다운로드 클릭
- [ ] 다운로드 로그 첫 줄:
  - ✅ 정상: `쿠키 방식: 없음 (설정에서 cookies.txt 지정 가능)`
  - ❌ 구버전: `쿠키 방식: Chrome browser cookies`
- [ ] `Could not copy Chrome cookie database` 오류가 더 이상 안 나옴
- [ ] (쿠키 없이 실패 시 "설정에서 cookies.txt를 지정해주세요" 안내 표시)

---

## 4단계 — cookies.txt 설정 상태 테스트

- [ ] Chrome 확장(Get cookies.txt LOCALLY 등)으로 Douyin 로그인 상태 `cookies.txt` 내보내기
- [ ] 설정(⚙) → 쿠키 설정 → cookies.txt 선택 → 파일 지정 (경로 표시 확인)
- [ ] Douyin URL 다운로드 → 로그 확인:
  - ✅ 정상: `쿠키 방식: cookies.txt` + `쿠키 파일: C:\...\cookies.txt`
  - ❌ "Chrome browser cookies" 나오면 실패

---

## 5단계 — 다운로드 성공 기준

- [ ] 파일 저장: `%APPDATA%\ClipMiner\data\downloads\<제목>.mp4` (+ 썸네일)
- [ ] DB 반영: 다운로드 화면 "완료" 표시
- [ ] 대시보드 카드: 홈에 새 영상 카드 표시
- [ ] 로컬 재생: 카드 hover 미리보기, 클릭 시 소리 재생
- [ ] 폴더 열기: 상세 → "폴더 열기" → 탐색기에서 mp4 선택된 채 열림
- [ ] (ffmpeg 미설치 시 병합 필요한 영상은 실패 가능 → `winget install ffmpeg` 후 재실행)

---

## 6단계 — 실패 시 캡처해서 보낼 것

- [ ] ① 다운로드 화면 (입력 URL + 상태)
- [ ] ② 다운로드 로그 전체 (특히 첫 줄 "쿠키 방식: ...") — 텍스트 복사 권장
- [ ] ③ 설정 → 환경 점검 화면 (yt-dlp/ffmpeg/cookies/다운로드 폴더/DB)
- [ ] ④ release 폴더 파일 목록 + 빌드 시각:
  ```powershell
  Get-ChildItem C:\projects\ClipMiner\release -Recurse -Depth 1 |
    Select-Object LastWriteTime, Length, FullName | Format-Table -AutoSize
  ```
