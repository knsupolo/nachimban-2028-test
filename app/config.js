/**
 * 2028 내 입시 나침반 — 전역 설정 (한 곳에서만 관리)
 *
 * 참고:
 * - AUTH_ENDPOINT에는 Apps Script 웹앱 배포 URL(/exec)만 넣습니다.
 * - 비밀번호·해시·솔트·토큰은 이 파일이나 저장소에 절대 넣지 않습니다.
 * - 검수판(-test 경로)에서는 자동으로 dpa-test. / dpa-test- 접두어를 써서 배포판과 저장 공간을 분리합니다.
 */
const IS_TEST_ENV =
  typeof location !== 'undefined' && /-test(\/|$)/.test(location.pathname || '');

export const CONFIG = Object.freeze({
  APP_ID: '2028-nachimban',
  APP_NAME: '2028 내 입시 나침반',
  APP_VERSION: '0.6.0-menu1-class-guide1',
  SCHEMA_VERSION: 1,
  IS_TEST_ENV,
  KEY_PREFIX: IS_TEST_ENV ? 'dpa-test.' : 'dpa.',
  AUDIO_DB_NAME: IS_TEST_ENV ? 'dpa-test-audio' : 'dpa-audio',
  DATA_CACHE_NAME: IS_TEST_ENV ? 'dpa-test-data-v16-menu1-class' : 'dpa-data-v16-menu1-class',
  AUTH_ENDPOINT: 'https://script.google.com/macros/s/AKfycbzdHkgGWYxL-4h-DFzEQUKXD_hX7Ml2S7p5KNMZ51uhomL1EhJz-QZ5n0I11hq4iObA/exec',
  // Separate data gateway; configured only after verification. No class key/secret in source.
  DATA_GATEWAY: 'https://script.google.com/macros/s/AKfycbwpApJ_0hx_wGsCdEagZZhBCi-le-Y-nWL2GvAvcsYXInCxvGHE8fk_BVhamOWqJGgOZw/exec',
  AUTH_TTL_DAYS: 30,
  AUTH_MAX_FAILS: 5,
  AUTH_LOCK_MS: 60 * 1000,
  CSAT_DATE: '2027-11-18',
  CSAT_LABEL: '2028학년도 수능',
  DEFAULT_THEME: 'char-d',
  DEFAULT_FONT_SIZE: 'normal',
  DEFAULT_JUDGE: Object.freeze({ safe: 0.3, big: 1.0 })
});
