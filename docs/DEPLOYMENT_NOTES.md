# ClipMiner 사용 안내

## 처음 실행 후 한 번만 설정하면 됩니다.

### 1. Douyin 영상 다운로드가 안 될 경우

Douyin 정책상 최신 쿠키가 필요할 수 있습니다.

#### 준비 방법

1. Chrome에서 Douyin 사이트 접속
2. 확장 프로그램 **Get cookies.txt LOCALLY** 설치
3. cookies.txt 파일 내보내기(Export)
4. ClipMiner → 설정(⚙) → **cookies.txt 선택**
5. 설정 완료 후 계속 사용

※ 쿠키는 만료될 수 있으며, 다운로드가 실패하면 다시 한 번 Export 하면 됩니다.

---

## 다운로드 위치

영상은 아래 폴더에 저장됩니다.

```text
%APPDATA%\clipminer\data\downloads
```

---

## ffmpeg 설치 (권장)

일부 영상은 ffmpeg가 필요할 수 있습니다.

Windows PowerShell에서 아래 명령어 실행:

```powershell
winget install ffmpeg
```

설치 후 ClipMiner를 다시 실행해주세요.

---

## 환경 점검

설정(⚙) → 환경 점검에서

* yt-dlp
* ffmpeg
* cookies.txt
* 다운로드 폴더

상태를 확인할 수 있습니다.

---

## 자주 묻는 질문

### Q. Douyin 다운로드가 실패합니다.

A.

1. Douyin 사이트를 방문합니다.
2. 최신 cookies.txt 파일을 다시 Export 합니다.
3. ClipMiner 설정에서 cookies.txt를 다시 지정합니다.

---

### Q. 프로그램을 다른 PC로 옮기면 기존 영상 목록이 보이지 않습니다.

A.

ClipMiner는 PC마다 별도의 로컬 DB를 사용합니다.

기존 데이터를 옮기려면 아래 폴더의 파일을 함께 복사하세요.

```text
%APPDATA%\clipminer\data
```

---

### Q. 프로그램 삭제 시 영상도 삭제되나요?

A.

아닙니다.

다운로드한 영상과 데이터는 로컬 PC에 저장되며, 프로그램을 다시 설치해도 그대로 유지됩니다.

---

## 권장 사용 순서

1. 영상 URL 복사
2. 다운로드
3. ClipMiner에서 영상 관리
4. 쇼츠 제작
5. SNS 업로드

---

ClipMiner v0.1

영상 리서치 + 관리 + 제작을 위한 개인용 도구
