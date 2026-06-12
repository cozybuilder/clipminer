/**
 * 로컬 파일 경로(Windows 절대경로 등)를 <video> src로 쓸 수 있는 clip:// URL로 변환한다.
 *
 * dev 모드(http://localhost 렌더러)에서는 file://가 webSecurity로 차단되므로,
 * Electron main에 등록된 커스텀 스킴 clip:// 를 사용한다. (electron/main.cjs)
 *
 * - 백슬래시(\)를 슬래시(/)로 변환
 * - 드라이브 문자(C:)는 보존하고 나머지 세그먼트만 encodeURIComponent 처리
 *   → 공백, '#'(프래그먼트로 깨짐), 한자 등 특수문자를 안전하게 인코딩
 * - 이미 http(s)/file/clip URL이면 그대로 반환
 *
 * 경로 전체를 단일 컴포넌트로 인코딩하고 고정 호스트(local)를 둔다.
 *   → 드라이브 콜론(C:)·슬래시·'#'·공백·한자가 URL 구조 파싱에 끼어들지 않는다.
 *     (standard 스킴에서 clip:///C:/... 의 빈 호스트+드라이브가 오파싱되는 문제 회피)
 *
 * 예) C:\path\동영상 #1.mp4  →  clip://local/C%3A%2Fpath%2F%EB%8F%99...%20%231.mp4
 */
export function toVideoSrc(filePath: string): string {
  if (!filePath) return ''
  if (/^(https?|file|clip):\/\//i.test(filePath)) return filePath

  const normalized = filePath.replace(/\\/g, '/')
  return 'clip://local/' + encodeURIComponent(normalized)
}
