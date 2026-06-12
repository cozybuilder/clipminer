# REAL_SEARCH_RESEARCH.md
# Douyin / Xiaohongshu 실제 검색 연동 조사 보고서

> 작성일: 2026-06-11  
> 최종 갱신: 2026-06-11 (v0.5 완료 후)  
> 대상 버전: ClipMiner v0.5 이후  
> 목적: MockSearchService를 대체하는 실제 검색 연동 방안 설계

---

## 현황 요약 (v0.5 기준)

| 플랫폼 | 상태 | 방식 | 비고 |
|--------|------|------|------|
| **Douyin** | ✅ **Phase 2 완료** | Electron hidden BrowserWindow + DOM-only | 실제 검색 결과 수집 확인 |
| **Xiaohongshu** | ⚠️ **실험 격리** | 동일 구조 시도 → 로그인 모달 visible | 기본 비활성화, `xhsExperimentalSearch` ON 시에만 |

### Douyin — 구현 완료 내용

- `electron/search/douyinExtractor.cjs`: DOM 추출 + 자동 스크롤(8회 × 1,200ms)
- CDP 완전 비활성화 — `webContents.debugger.attach()` 시 Chromium 네이티브 크래시 발생 (exit code 4294930435)
- 외부 앱 링크(`bytedance://` 등) `will-navigate` 차단
- 25s 타임아웃 + 타임아웃 시 수집된 결과 반환
- 조회수·좋아요 한자 만(万)/억(亿) 단위 파싱

### Xiaohongshu — 근본 한계

`persist:xiaohongshu` 파티션에 `web_session` 쿠키가 정상 저장되어 있어도 XHS `/explore` 접근 시 로그인 모달이 visible 상태로 표시된다.

**추정 원인** (확인 불가):
1. XHS 서버 측 HMAC 서명 검증 — Electron WebContents는 정상 서명을 생성할 수 없음
2. Device fingerprint 불일치 — 모바일 앱/공식 브라우저와 다른 환경
3. Anti-bot JS 감지 — 비정상 UserAgent 또는 WebDriver 감지
4. 쿠키 외 추가 인증 요소 (localStorage token 등)

**대안 검토 현황** (v0.6 이후):

| 대안 | 상태 | 검토 시기 |
|------|------|---------|
| Chrome Extension (쿠키 공유) | 미검토 | v0.7 |
| Chrome 쿠키 DB 직접 읽기 | 미검토 | v0.7 |
| Playwright persistent context | 미검토 (가장 유망) | v0.7 |
| 서드파티 데이터 API | 미검토 (비용 발생) | v0.8 |
| XHS 공식 API | 불가 (기업 계약 필요) | — |

---

---

## 1. 플랫폼 개요

| 항목 | Douyin (抖音) | Xiaohongshu (小红书 / RED) |
|------|--------------|--------------------------|
| 운영사 | ByteDance (字节跳动) | 上海行吟信息科技有限公司 |
| 웹 주소 | www.douyin.com | www.xiaohongshu.com |
| 모바일 앱 | iOS / Android | iOS / Android |
| 주요 콘텐츠 | 숏폼 동영상 | 사진·영상 라이프스타일 |
| 로그인 필요 여부 | 일부 기능 없이 가능, 전체 기능은 필요 | 검색은 비로그인 가능, 상세 데이터는 로그인 필요 |

---

## 2. 방법별 비교

### 2-1. 공식 API

#### Douyin 오픈 플랫폼 (open.douyin.com)

- **성격**: 크리에이터·기업용 파트너 API
- **제공 기능**: 계정 데이터 조회, 영상 업로드, 팔로워 통계
- **검색 API 제공 여부**: ❌ **없음**  
  — 타 사용자의 영상을 키워드로 검색하는 공개 API는 제공하지 않는다.
- **가입 조건**: 중국 기업 사업자 등록 필요, 심사 수개월 소요
- **결론**: 현재 요구 사항(키워드 검색 → 타인 영상 목록) 충족 불가

#### Xiaohongshu 오픈 플랫폼

- **성격**: 기업 파트너 전용 (薯店·MCN 계약 필요)
- **제공 기능**: 브랜드 계정 관리, 광고 API
- **검색 API 제공 여부**: ❌ **없음** (일반 검색 결과 수집 API 미제공)
- **결론**: 동일하게 요구 사항 충족 불가

---

### 2-2. Playwright 브라우저 자동화

#### 개요

Playwright(또는 Puppeteer)로 실제 웹 브라우저를 제어해 플랫폼 웹사이트에서 검색 결과를 추출하는 방식.

#### Douyin 웹 (www.douyin.com)

| 항목 | 내용 |
|------|------|
| 검색 기능 | www.douyin.com/search/`{keyword}` 로 접근 가능 |
| 로그인 필요 | 검색 자체는 비로그인 가능, 조회수 등 일부 수치는 로그인 후 더 정확 |
| 추출 가능 항목 | 영상 제목, 썸네일 URL, 업로더, 좋아요 수 (DOM 파싱) |
| 조회수 | DOM에 일부 표시되나 숫자 포맷이 "xxx万" 형태 → 파싱 필요 |
| 댓글 수 | 상세 페이지 진입 후 추출 가능 |
| 영상 URL | 페이지 URL에 포함 (video_id 추출 가능) |
| Anti-bot | Fingerprint 감지, CAPTCHA 간헐적 발생, TLS 지문 검사 |
| 감지 우회 가능성 | `playwright-extra` + `puppeteer-extra-plugin-stealth` 조합으로 일부 우회 가능, 완전 보장 불가 |

#### Xiaohongshu 웹 (www.xiaohongshu.com)

| 항목 | 내용 |
|------|------|
| 검색 기능 | www.xiaohongshu.com/search_result?keyword=`{keyword}` |
| 로그인 필요 | 검색 결과 페이지 로드는 비로그인 가능, 실제 콘텐츠 렌더링은 로그인 후 완전히 노출 |
| 추출 가능 항목 | 게시물 제목, 썸네일, 좋아요 수, 수집 수, 게시 날짜 (DOM 또는 `__NUXT_DATA__` JSON) |
| 조회수 | 웹에서 조회수가 표시되지 않음 → 앱 전용 데이터 |
| Anti-bot | Cloudflare 미사용, 자체 JS Challenge, 과도한 요청 시 IP 차단 |
| 감지 우회 가능성 | Playwright stealth 모드로 상당 부분 우회 가능, 계정 로그인 시 더 안정적 |

#### Electron에서 Playwright 구동 방법

```
메인 프로세스 (main.cjs)
  └─ child_process.spawn('node', ['playwright-worker.js'])
       └─ chromium.launch({ headless: true })
            └─ 검색 → 결과 파싱 → IPC → Renderer
```

- Electron 빌드에 Chromium을 포함하지 않아도 됨 → `playwright` 패키지 별도 설치
- `@playwright/test` 대신 `playwright-core` 사용으로 번들 크기 절감 가능
- 단점: 앱 번들 크기 100~200MB 증가, 초기 실행 2~5초 소요

---

### 2-3. 서드파티 데이터 API (상업 서비스)

중국 시장에는 플랫폼 데이터를 제공하는 SaaS 업체들이 존재한다.

| 서비스명 | 대상 플랫폼 | 특징 | 예상 비용 |
|---------|------------|------|---------|
| **飞瓜数据** (feigua.tv) | Douyin, Xiaohongshu | 영상 검색, 트렌드, KOL 분석 | 월 ¥3,000~10,000 |
| **新红** (xinhong.net) | Xiaohongshu 특화 | 게시물 검색, 키워드 분석 | 월 ¥2,000~8,000 |
| **蝉妈妈** (chanmama.com) | Douyin, 타오바오 | 상품 영상 추적에 특화 | 월 ¥2,000~6,000 |
| **灰豚数据** (huitun.com) | Douyin, Xiaohongshu | API 형태 제공, 영어 문서 없음 | 문의 필요 |
| **Tikok API** (비공식) | Douyin 데이터 | 국제 Tiktok 기반 추정, 신뢰성 불확실 | 월 $50~300 |

- **장점**: 구현 복잡도 최소, 안정적 데이터 품질
- **단점**: 비용 높음, 한국어 지원 없음, API 연속성 보장 없음, 실제 Douyin 기반인지 불분명한 경우 있음

---

### 2-4. Electron BrowserView / WebContents 방식

Electron 내장 `BrowserWindow`로 플랫폼 페이지를 숨겨서 열고 `webContents.executeJavaScript()`로 DOM을 추출하는 방식.

```
메인 프로세스
  └─ new BrowserWindow({ show: false })
       ├─ loadURL('https://www.douyin.com/search/收纳盒')
       ├─ webContents.on('did-finish-load') → executeJavaScript(파싱 스크립트)
       └─ 결과 → IPC → Renderer
```

- **장점**: Playwright 설치 불필요, Electron 내장 Chromium 활용
- **단점**: 숨겨진 창 관리 복잡, 세션/쿠키 관리 필요, 플랫폼 로그인 상태 유지 어려움
- **Anti-bot**: Electron WebView는 일반 Chromium과 User-Agent가 동일하여 감지 가능성 낮음

---

### 2-5. 모바일 앱 API 역공학 (비추천)

Douyin / Xiaohongshu 모바일 앱의 내부 API를 프록시로 캡처하여 재현하는 방식.

- 기술적으로 가능하지만 매우 복잡 (sign 파라미터, 암호화, 앱 버전 종속)
- 앱 업데이트마다 재구현 필요
- 법적 리스크가 가장 높음
- **결론**: 검토 제외

---

## 3. 방법별 종합 비교

| 방법 | 기술 난이도 | 안정성 | 비용 | 법적 리스크 | 추천도 |
|------|------------|--------|------|------------|-------|
| 공식 API | 낮음 | 높음 | 높음 (계약) | 없음 | ❌ 불가 |
| Playwright 자동화 | 중간 | 중간 (Anti-bot) | 무료 | 중간 (ToS) | ⭐⭐⭐ |
| 서드파티 API | 낮음 | 높음 | 높음 (월정액) | 낮음 | ⭐⭐ |
| Electron WebContents | 중간 | 중간 | 무료 | 중간 (ToS) | ⭐⭐⭐ |
| 모바일 API 역공학 | 매우 높음 | 낮음 | 무료 | 높음 | ❌ 제외 |

---

## 4. 추천 구현 방식

### Phase 1 추천: Electron WebContents + 세션 캐시

**이유**:
- Playwright 별도 설치 없이 Electron 내장 Chromium 재활용
- 앱 내에서 사용자가 직접 로그인 → 세션 유지 → 검색 가능
- 자동 크롤링이 아닌 "사용자가 직접 로그인한 브라우저로 검색"이므로 ToS 해석 여지 있음

**구조**:

```
[Renderer] searchByKeyword('收纳盒')
    ↓ IPC: 'search:fetch'
[Main] HiddenBrowserManager
    ├─ session.defaultSession 또는 별도 파티션
    ├─ hiddenWin.loadURL('https://www.douyin.com/search/收纳盒')
    ├─ waitForSelector('.video-card') → executeJavaScript(extractFn)
    └─ 결과 배열 반환
    ↓ IPC 응답
[Renderer] SearchResult[] 표시
```

**SearchResult 추출 가능 필드**:

| 필드 | Douyin 웹 | Xiaohongshu 웹 |
|------|-----------|---------------|
| title | ✓ | ✓ |
| thumbnail_url | ✓ | ✓ |
| video_url | ✓ (video_id 기반) | ✓ |
| views_count | ✓ (만 단위 파싱) | ❌ (앱 전용) |
| likes_count | ✓ | ✓ |
| comments_count | ✓ (상세 페이지) | ✓ |
| uploaded_at | ✓ | ✓ |
| tags | ✓ (해시태그) | ✓ |

---

## 5. 법적 / 정책 리스크

| 리스크 | 내용 | 대응 방안 |
|--------|------|---------|
| **ToS 위반** | Douyin·Xiaohongshu 이용약관은 자동화 수집 금지 | 사용자가 직접 로그인 + 수동적 검색으로 제한, 과도한 요청 방지 |
| **IP 차단** | 과도한 요청 시 IP 블랙리스트 등록 | Rate limit (검색당 3~5초 지연), 요청 횟수 제한 |
| **저작권** | 영상 썸네일·URL 수집은 표시 목적이므로 저작권보다 링크 공유에 해당 | 영상 다운로드 자동화는 영구 제외 |
| **중국 사이버 보안법** | 중국 내 데이터를 국외로 전송하는 경우 규제 | 앱이 사용자 로컬에서 동작하므로 전송 없음 → 해당 없음 |
| **계정 정지** | 비정상 패턴 감지 시 로그인 계정 정지 | 사용자 계정 사용 명시, 별도 테스트 계정 권고 |

> **원칙**: 로그인 우회 없음 · 자동 다운로드 없음 · 과도한 요청 없음 · 사용자가 직접 인지하고 수행하는 검색만 지원

---

## 6. v0.5 구현 결과 (완료)

> 아래는 v0.5 착수 전 계획이며, 실제 구현 결과는 **현황 요약 섹션** 참고.

### 원래 목표

"사용자가 앱 내 WebView에서 Douyin / Xiaohongshu에 로그인하면, 이후 검색 시 실제 결과를 가져온다"

### 달성 여부

| Step | 목표 | 결과 |
|------|------|------|
| 1 | 로그인 관리 UI | ✅ 완료 (Settings > 플랫폼 연결) |
| 2 | DouyinSearchService | ✅ 완료 (DOM-only, 자동 스크롤) |
| 3 | XiaohongshuSearchService | ⚠️ 구현했으나 서버 측 차단 — 실험 격리 |
| 4 | SearchService 팩토리 + 폴백 | ✅ 완료 (RealSearchService + xhsExperimentalSearch) |
| 5 | 결과 정규화 | ✅ 완료 (만/억 파싱, ID 추출) |

### 단계별 개발 순서 (원안)

#### Step 1. 로그인 관리 UI (1~2일)

- Settings 페이지에 "플랫폼 연결" 섹션 추가
- `BrowserWindow`를 표시 모드로 열어 사용자가 직접 Douyin / Xiaohongshu 로그인
- 로그인 완료 감지 (URL 또는 쿠키 확인) → 연결 상태 저장
- 세션은 `session.fromPartition('persist:platform')` 으로 영속 관리

```
[Settings] "Douyin 연결" 버튼
  → BrowserWindow({ show: true, partition: 'persist:douyin' })
  → loadURL('https://www.douyin.com/login')
  → 로그인 감지 (URL: /discover 이동 시) → 창 닫기 → 연결 완료
```

#### Step 2. DouyinSearchService 구현 (2~3일)

```typescript
// src/services/search/DouyinSearchService.ts
export class DouyinSearchService implements SearchService {
  async search(request: SearchRequest): Promise<SearchResult[]> {
    const rawResults = await window.electronAPI.search.douyinSearch(request.keyword)
    return rawResults.map(parseDouyinResult)
  }
}
```

```javascript
// electron/searchers/douyinSearcher.cjs
async function douyinSearch(keyword) {
  const win = new BrowserWindow({ show: false, webPreferences: { partition: 'persist:douyin' } })
  await win.loadURL(`https://www.douyin.com/search/${encodeURIComponent(keyword)}`)
  await win.webContents.waitForSelector('.video-card-big-info', { timeout: 8000 })
  const results = await win.webContents.executeJavaScript(EXTRACT_SCRIPT)
  win.destroy()
  return results
}
```

#### Step 3. XiaohongshuSearchService 구현 (2~3일)

- 동일한 구조, `xiaohongshu.com` 셀렉터 적용
- `__NUXT_DATA__` JSON 파싱으로 구조화된 데이터 추출 시도 (DOM보다 안정적)

#### Step 4. SearchService 팩토리 + 폴백 (0.5일)

```typescript
// src/services/search/index.ts
export function createSearchService(platform: SearchPlatform): SearchService {
  const isConnected = platformConnectionStore.isConnected(platform)
  if (isConnected) {
    return platform === 'douyin' ? new DouyinSearchService() : new XiaohongshuSearchService()
  }
  return new MockSearchService() // 로그인 전까지 Mock 유지
}
```

#### Step 5. 결과 정규화 (0.5일)

- 플랫폼별 조회수 포맷 통일: `"1.2万"` → `12000`, `"3.5亿"` → `350000000`
- 썸네일 URL 유효성 검사 + 실패 시 placeholder
- 날짜 포맷 통일: `"3天前"` → ISO 8601

---

## 7. 기술 난이도 평가

| 항목 | 난이도 | 주요 과제 |
|------|--------|---------|
| Electron BrowserWindow 세션 관리 | ★★☆☆☆ | partition 설정, 영속 쿠키 |
| Douyin DOM 파싱 셀렉터 | ★★★☆☆ | 동적 클래스명, 무한스크롤 |
| Xiaohongshu JSON 추출 | ★★★☆☆ | NUXT hydration 타이밍 |
| Anti-bot 우회 | ★★★★☆ | UA 지문, 마우스 이벤트 시뮬레이션 |
| 조회수 만/억 단위 파싱 | ★★☆☆☆ | 정규식 처리 |
| 전체 통합 안정화 | ★★★★☆ | 셀렉터 깨짐 시 재수리 필요 |

---

## 8. 예상 개발 일정

| 기간 | 작업 |
|------|------|
| v0.5 Week 1 | Step 1~2: 로그인 UI + DouyinSearchService 기초 구현 |
| v0.5 Week 2 | Step 3: XiaohongshuSearchService + 조회수 파싱 |
| v0.5 Week 3 | Step 4~5: 팩토리 + 정규화 + 통합 테스트 |
| v0.5 Week 4 | 안정화, 엣지케이스 처리, 문서화 |

---

## 9. 대안 검토: 서드파티 API 우선 사용

만약 자체 구현의 유지보수 부담이 크다면 다음 순서로 검토:

1. **飞瓜数据 API** — Douyin + Xiaohongshu 모두 지원, API 문서 존재, 월 비용 발생
2. 비용 검증 후 자체 구현으로 전환 결정

---

## 10. 결론 및 권고

| 항목 | 권고 사항 |
|------|---------|
| **v0.5 우선 구현** | Electron WebContents + 사용자 직접 로그인 방식 |
| **Mock 유지** | 로그인 전 / 연동 실패 시 폴백으로 MockSearchService 계속 사용 |
| **자동화 수준** | 사용자의 검색 행위를 대리 실행하는 수준 — 일괄 크롤링 금지 |
| **다운로드 자동화** | 영구 제외 (기존 DECISIONS.md 방침 유지) |
| **재검토 시점** | 플랫폼 웹 구조 변경으로 셀렉터 2회 이상 깨질 경우 서드파티 API 전환 고려 |

---

*이 문서는 ClipMiner 내부 설계 참고용이며, 실제 구현 전 법률 검토를 권장합니다.*
