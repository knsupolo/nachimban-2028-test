/**
 * 2028 내 입시 나침반 — 앱 비밀번호 확인 모듈 (v0.4.3 세션 유지 방식)
 *
 * 규칙:
 * - 통과 표시({ ok: true, pwVersion })는 sessionStorage에만 저장 → 앱/탭을 완전히 닫았다 다시 열면 재입력
 * - 열어 둔 동안 탭 이동·새로고침은 세션 유지
 * - 기존 localStorage에 남아 있던 구 30일 통과 표시(ok/expires/pwVersion)는 최초 로드 시 자동 정리
 * - 오답 횟수/1분 잠금(failCount, lockUntil)은 우회 방지를 위해 localStorage(dpa.auth / dpa-test.auth)에 유지
 * - 서버 요청 시 Content-Type: text/plain 으로 보내 CORS 사전 요청을 피함
 */
import { CONFIG } from './config.js?v=0.6.0-menu1';
import { getAuthState, setAuthState } from './storage.js?v=0.6.0-menu1';

export const SESSION_AUTH_KEY = `${CONFIG.KEY_PREFIX}auth.session`;

function getSessionPass() {
  try {
    if (typeof sessionStorage === 'undefined') return { ok: false, pwVersion: 0 };
    const raw = sessionStorage.getItem(SESSION_AUTH_KEY);
    if (!raw) return { ok: false, pwVersion: 0 };
    const parsed = JSON.parse(raw);
    return {
      ok: Boolean(parsed && parsed.ok === true),
      pwVersion: Number(parsed && parsed.pwVersion ? parsed.pwVersion : 0)
    };
  } catch {
    return { ok: false, pwVersion: 0 };
  }
}

function setSessionPass(pwVersion) {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.setItem(
      SESSION_AUTH_KEY,
      JSON.stringify({ ok: true, pwVersion: Number(pwVersion || 1) })
    );
  } catch {
    // sessionStorage 차단 환경에서도 오류로 멈추지 않음
  }
}

function clearSessionPass() {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  } catch {}
}

/**
 * 구 30일 통과 표시가 localStorage에 남아 있으면 즉시 제거 (failCount/lockUntil은 유지)
 */
export function purgeLegacyLocalPass() {
  try {
    const cur = getAuthState();
    if (cur.ok || cur.expires || cur.pwVersion) {
      setAuthState({
        ok: false,
        pwVersion: 0,
        expires: 0,
        failCount: cur.failCount || 0,
        lockUntil: cur.lockUntil || 0
      });
    }
  } catch {}
}

export function isAuthConfigured() {
  return Boolean(CONFIG.AUTH_ENDPOINT && CONFIG.AUTH_ENDPOINT.trim());
}

export function isLocked() {
  const state = getAuthState();
  const now = Date.now();
  return state.lockUntil > now ? state.lockUntil - now : 0;
}

export function hasValidSessionPass() {
  const pass = getSessionPass();
  return Boolean(pass.ok);
}

/**
 * 앱 실행 시 접근 가능 여부 점검
 * 반환값: { allowed: boolean, reason: string, pwVersion?: number }
 */
export async function checkAccess() {
  purgeLegacyLocalPass();

  if (!isAuthConfigured()) {
    return { allowed: true, reason: 'unconfigured_preview' };
  }

  const sess = getSessionPass();

  if (!navigator.onLine) {
    return sess.ok
      ? { allowed: true, reason: 'offline_session_valid', pwVersion: sess.pwVersion }
      : { allowed: false, reason: 'offline_no_session' };
  }

  try {
    const res = await fetch(CONFIG.AUTH_ENDPOINT, {
      method: 'GET',
      cache: 'no-store'
    });
    if (!res.ok) throw new Error('version_check_failed');
    const data = await res.json();
    const serverVer = Number(data.pwVersion || 1);

    if (sess.ok && Number(sess.pwVersion) === serverVer) {
      return { allowed: true, reason: 'online_session_valid', pwVersion: serverVer };
    }

    clearSessionPass();
    return {
      allowed: false,
      reason: sess.ok ? 'version_changed' : 'session_missing',
      pwVersion: serverVer
    };
  } catch {
    return sess.ok
      ? { allowed: true, reason: 'fallback_session_valid', pwVersion: sess.pwVersion }
      : { allowed: false, reason: 'network_error' };
  }
}

/**
 * 비밀번호 검증 요청 (doPost)
 */
export async function verifyPassword(pw) {
  purgeLegacyLocalPass();

  const remaining = isLocked();
  if (remaining > 0) {
    const sec = Math.ceil(remaining / 1000);
    return {
      ok: false,
      lockRemainingMs: remaining,
      message: `잠시 후 다시 시도해 주세요 (${sec}초 남음).`
    };
  }

  const trimmed = String(pw || '');
  if (!trimmed) {
    return { ok: false, message: '비밀번호를 입력해 주세요.' };
  }

  if (!isAuthConfigured()) {
    return { ok: false, message: 'Apps Script 주소가 아직 설정되지 않았어요.' };
  }

  try {
    const res = await fetch(CONFIG.AUTH_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      cache: 'no-store',
      body: JSON.stringify({ pw: trimmed })
    });
    const data = await res.json();

    if (data && data.ok === true) {
      const pwVersion = Number(data.pwVersion || 1);
      setSessionPass(pwVersion);
      setAuthState({
        ok: false,
        pwVersion: 0,
        expires: 0,
        failCount: 0,
        lockUntil: 0
      });
      return { ok: true, pwVersion, message: '확인됐어요.' };
    }

    clearSessionPass();
    const cur = getAuthState();
    const failCount = (cur.failCount || 0) + 1;
    const locked = failCount >= CONFIG.AUTH_MAX_FAILS;
    const lockUntil = locked ? Date.now() + CONFIG.AUTH_LOCK_MS : 0;
    setAuthState({
      ok: false,
      pwVersion: 0,
      expires: 0,
      failCount: locked ? 0 : failCount,
      lockUntil
    });

    return {
      ok: false,
      lockRemainingMs: locked ? CONFIG.AUTH_LOCK_MS : 0,
      message: locked
        ? '5번 틀려서 1분 동안 잠시 쉬어요.'
        : `비밀번호가 맞지 않아요. (${failCount}/${CONFIG.AUTH_MAX_FAILS})`
    };
  } catch {
    return {
      ok: false,
      message: '연결하지 못했어요. 학교 와이파이에서 안 되면 LTE로 한 번 열어 주세요.'
    };
  }
}
