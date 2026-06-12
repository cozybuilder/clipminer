# resources/bin

패키징(`npm run dist`) 시 `extraResources`로 앱의 `resources/bin/`에 복사되는 외부 실행 파일을 둔다.
바이너리(.exe)는 용량이 커서 git에 커밋하지 않으므로(`.gitignore`), **패키징 전에 직접 배치**해야 한다.

## 필요한 파일

- `yt-dlp.exe` — 다운로드 엔진. 패키징 시 내장되어 PATH 의존 없이 동작한다.
  - 예: winget으로 설치한 yt-dlp.exe를 이 폴더로 복사
    ```
    copy "%LOCALAPPDATA%\Microsoft\WinGet\Packages\yt-dlp.yt-dlp_*\yt-dlp.exe" resources\bin\yt-dlp.exe
    ```

## 미포함 (의도적)

- `ffmpeg.exe` — 용량(약 190MB)이 커서 번들하지 않는다. 사용자 PC의 PATH에 설치된 ffmpeg를 사용한다.
  (설치: `winget install ffmpeg`. 미설치 시 병합이 필요한 다운로드가 실패할 수 있음.)
- `cookies.txt` — 민감정보이므로 절대 번들하지 않는다. 앱 설정에서 경로만 지정한다.

런타임 경로: 패키징 환경에서는 `process.resourcesPath/bin/yt-dlp.exe`, 개발 환경에서는 PATH의 `yt-dlp`.
