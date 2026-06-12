# Xiaohongshu Real Search — 기술 조사 및 한계 기록

> 작성일: 2026-06-11  
> 상태: **실험적 기능 (기본 비활성화)**

---

## 현재 구현 방식 및 한계

### 구현 방식

- Electron `persist:xiaohongshu` 파티션에 사용자 쿠키 저장
- 검색 시 hidden `BrowserWindow` 생성, 동일 파티션으로 Xiaohongshu 검색 URL 로드
- DOM `executeJavaScript`로 `.note-item` 등 검색 결과 카드 파싱

### 확인된 문제

1. **로그인 세션 공유 실패**  
   `web_session`, `a1` 등 15개 이상의 쿠키가 `persist:xiaohongshu`에 저장되지만,  
   hidden window가 `/explore`를 로드하면 **login modal이 실제 visible 상태**로 렌더링됨.

2. **쿠키 ≠ 유효 세션**  
   Xiaohongshu는 단순 쿠키 외에 추가 헤더(`x-s`, `x-t` HMAC 서명 등) 또는  
   디바이스 핑거프린트 검증을 수행하는 것으로 추정됨.  
   Electron WebContents는 일반 Chrome과 User-Agent, 헤더 구성이 달라 세션 인식 실패 가능.

3. **Anti-bot 감지**  
   Xiaohongshu는 headless/automated 환경을 감지하는 클라이언트 측 스크립트를 포함.  
   hidden BrowserWindow는 `window.outerWidth/Height === 0`, `navigator.webdriver` 등  
   자동화 환경 지표를 노출할 수 있음.

4. **SPA 세션 검증**  
   React 기반 SPA로서 첫 렌더 시 JS가 세션 유효성을 재검증하여 로그인 모달을 동적으로 표시함.  
   쿠키만으로는 서버 측 세션 토큰(SSO) 전체를 재현할 수 없음.

### 로그 예시 (재현 확인됨)

```
[XHS] cookies found (15): [a1, web_session, customer-sso-sid, ...]
[XHS] strong check: loadURL complete
[XHS] login modal VISIBLE: .login-container   ← 실제 visible 판정됨
[XHS] session status: invalid
```

---

## 대안 방식 조사

### 방식 1: Browser Extension (Chrome Extension) ★ 유망

**개념**: 사용자가 직접 로그인한 Chrome 인스턴스에 Extension을 설치.  
Extension이 현재 탭의 쿠키+세션+헤더를 캡처하여 ClipMiner에 전달.

**장점**:
- 실제 Chrome 세션 그대로 사용 → 세션 공유 문제 없음
- Anti-bot 감지 우회 가능 (실제 사용자 환경)
- 추가 로그인 불필요

**단점**:
- Extension 설치 마찰 (별도 설치 과정 필요)
- Chrome Extension Manifest V3 Service Worker 제약
- ClipMiner ↔ Extension 간 통신 구현 필요 (Native Messaging 또는 WebSocket)

**구현 개요**:
```
Chrome Extension (content_script)
  → 현재 탭 cookies + document.cookie 수집
  → background.js → Native Messaging Host
  → ClipMiner Electron main process 수신
  → persist:xiaohongshu 세션에 쿠키 주입
```

---

### 방식 2: 사용자 Chrome 세션 직접 활용

**개념**: 사용자가 로그인된 Chrome 프로파일의 쿠키 DB를 직접 읽어 Electron 세션에 주입.

**장점**:
- Extension 불필요
- 기존 로그인 상태 그대로 재사용

**단점**:
- Chrome 쿠키 DB (`Cookies` SQLite 파일) 암호화됨 (DPAPI/Keychain)
- macOS/Windows/Linux 각각 복호화 방법 다름
- Chrome 실행 중 DB 접근 시 lock 충돌
- 보안 민감: 사용자 동의 및 명확한 안내 필수

**참고**:
- `chrome-cookies-secure` npm 패키지 (Windows DPAPI 지원)
- 복호화 후 `session.fromPartition().cookies.set()` 으로 주입

---

### 방식 3: Playwright Persistent Context ★ 유망

**개념**: Playwright의 `launchPersistentContext`로 실제 Chromium을 headful로 실행.  
사용자 로그인 상태를 `userDataDir`에 영속화.

**장점**:
- 실제 Chromium 인스턴스 → 세션 완전 재현
- Playwright의 `stealth` 플러그인으로 anti-bot 우회 가능
- 로그인 창 = 실제 브라우저 창 → 사용자 경험 자연스러움

**단점**:
- Playwright 번들 크기 (~200MB)
- Electron 앱 내 별도 프로세스로 실행 필요
- 자동화 감지 우회가 완전하지 않을 수 있음

**구현 개요**:
```typescript
import { chromium } from 'playwright'

const context = await chromium.launchPersistentContext(
  './xiaohongshu-profile',
  { headless: false, args: ['--disable-blink-features=AutomationControlled'] }
)
const page = await context.newPage()
await page.goto('https://www.xiaohongshu.com/search_result?keyword=...')
const results = await page.evaluate(() => { /* DOM 파싱 */ })
```

---

### 방식 4: 서드파티 API

**개념**: 비공식 Xiaohongshu API 래퍼 서비스 또는 데이터 제공 업체 활용.

**옵션**:
- `xhs-api` (GitHub 비공식 Python/Node 클라이언트)  
  → 내부적으로 서명 생성 로직 포함, 법적 불확실성 있음
- RapidAPI 등 유료 API 서비스
- Apify Actor (클라우드 스크래핑)

**장점**: 구현 단순, 안정성 높음

**단점**: 
- 법적/이용약관 리스크
- 비용 발생
- 서비스 중단 위험

---

### 방식 5: 공식 API (현실적으로 어려움)

Xiaohongshu는 공개 검색 API를 제공하지 않음.  
파트너 프로그램을 통한 API 접근은 기업 계정 및 심사 필요.

---

## 권장 로드맵

| 단계 | 방식 | 예상 공수 | 안정성 |
|------|------|-----------|--------|
| Phase 2 (현재) | Mock fallback | 완료 | ✅ 안정 |
| Phase 3 | Playwright persistent context | 2~3일 | 🟡 중간 |
| Phase 4 | Chrome Extension + Native Messaging | 3~5일 | ✅ 높음 |
| Phase 5 | Chrome 쿠키 직접 주입 | 1~2일 | 🔴 복잡 |

**즉시 시도 추천**: Playwright persistent context  
→ Electron child_process로 별도 실행, 기존 코드 변경 최소화

---

## 현재 상태 요약

- Xiaohongshu 실제 검색: **기본 비활성화 (Mock fallback)**
- Settings > "실험적 실제 검색 사용" 토글로 활성화 가능
- 실험적 검색 활성화 시: 쿠키 확인 후 DOM 추출 시도, 실패 시 Mock fallback 자동 전환
- Douyin: 로그인/가입 이슈로 Phase 2 보류 유지
