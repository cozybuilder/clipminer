# ClipMiner 사용 안내 (USER_GUIDE)

다른 Windows PC에서도 개발환경 없이 사용할 수 있도록 정리한 안내서.

---

## 설치 / 실행

두 가지 형태로 배포된다.

1. **설치형** — `ClipMiner Setup 0.1.0.exe` 실행 → 설치 후 바로 실행.
2. **포터블** — `release/win-unpacked/` 폴더 통째로 복사 → `ClipMiner.exe` 더블클릭.

> 코드 서명을 하지 않았으므로 SmartScreen 경고가 뜰 수 있다. "추가 정보 → 실행"으로 진행한다.

---

## 첫 실행 점검 (설정 화면)

설정(⚙) → **환경 점검** 에서 다음을 확인할 수 있다.

| 항목 | 정상 | 비고 |
|------|------|------|
| **yt-dlp** | ✅ 내장 | 앱에 포함되어 별도 설치 불필요 |
| **ffmpeg** | ✅ 또는 ⚠ | PC에 설치돼 있으면 사용. 미설치 시 병합 다운로드 실패 가능 |
| **cookies.txt** | 선택 | 미설정 시 Chrome 브라우저 쿠키 사용 |
| **다운로드 폴더** | 경로 표시 | `%APPDATA%\ClipMiner\data\downloads` |
| **DB 위치** | 경로 표시 | `%APPDATA%\ClipMiner\data\clipminer.sqlite` |

---

## ffmpeg 설치 (권장)

yt-dlp가 영상/음성 스트림을 mp4로 **병합**할 때 ffmpeg가 필요하다. (Douyin 등 다수)
용량이 커서 앱에 포함하지 않으므로 PC에 설치한다.

```
winget install ffmpeg
```

설치 후 **새 창에서 앱을 재실행**하면 환경 점검에 ffmpeg가 인식된다.

---

## cookies.txt 설정 (Chrome 쿠키 오류 시)

`Failed to decrypt with DPAPI` 등 Chrome 쿠키 복호화 오류가 나면 cookies.txt를 직접 지정한다.

1. Chrome 확장 "Get cookies.txt LOCALLY" 등으로 Douyin 로그인 상태에서 `cookies.txt` 내보내기
2. 설정 → **쿠키 설정** → `cookies.txt 선택` → 해당 파일 지정
3. 이후 다운로드는 지정한 cookies.txt를 우선 사용

> cookies.txt 파일 자체는 앱에 포함되지 않으며, **경로만** 설정에 저장된다(민감정보 비번들).

쿠키 우선순위: **설정한 cookies.txt → `…\data\cookies.txt` → Chrome 브라우저 쿠키**

---

## 다운로드 흐름

1. Douyin/Xiaohongshu 영상 URL 복사 → ClipMiner **다운로드** 화면에 붙여넣기
2. 다운로드 → mp4 + 썸네일이 `…\data\downloads`에 저장되고 DB에 기록
3. 홈에서 카드 hover로 미리보기, 클릭 시 소리 재생
4. 상세 화면에서 **폴더 열기**로 실제 파일 확인

---

## 데이터 위치 / 백업

- DB: `%APPDATA%\ClipMiner\data\clipminer.sqlite`
- 다운로드: `%APPDATA%\ClipMiner\data\downloads`
- 설정: `%APPDATA%\ClipMiner\data\settings.json`

이 `data` 폴더를 복사하면 다른 PC로 이관할 수 있다.

### 처음 실행 시 예시(시드) 데이터가 보이는 이유

패키징 exe는 개발 폴더(`./data`)가 아니라 **`%APPDATA%\ClipMiner\data`** 의 DB를 사용한다(정상).
DB가 처음 생성될 때 화면 확인용 **예시(시드) 영상 8개**가 자동 삽입되므로, 첫 실행 시 더미 데이터가 보일 수 있다.
(이 항목들은 로컬 파일이 없어 재생/폴더 열기는 동작하지 않는다.)

**초기화 방법**

- 예시 데이터만 정리: 홈에서 카드 선택 → "선택 삭제" (DB에서 제거).
- 완전 초기화: 앱 종료 후 `%APPDATA%\ClipMiner\data\clipminer.sqlite`(및 `-wal`/`-shm`) 삭제 → 재실행.
  - 단, DB가 비어 새로 생성되면 예시 8개가 **다시 삽입**된다. 빈 상태로 두려면 예시 데이터를 선택 삭제로 지우는 편이 낫다.

---

## 문제 해결

| 증상 | 원인/조치 |
|------|-----------|
| 다운로드 즉시 실패 | 설정 → 환경 점검에서 yt-dlp 상태 확인. (내장이라 보통 정상) |
| 병합 실패 / 일부만 받아짐 | ffmpeg 미설치 → `winget install ffmpeg` 후 재실행 |
| Chrome 쿠키 오류 | cookies.txt 설정 사용 |
| 화면이 비어 있음 | 앱 재실행. 지속 시 `data` 폴더 백업 후 재설치 |
