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

const CLASS_INVITE_KEY=`${CONFIG.KEY_PREFIX}class.invite`;
const DATA_TOKEN_KEY=`${CONFIG.KEY_PREFIX}class.session`;
let memoryInvite='',memoryToken='';
function rememberInvite(){
  if(typeof location==='undefined')return;
  const match=location.hash.match(/^#invite=([A-Za-z0-9_-]{40,100})$/);
  if(!match)return;
  memoryInvite=match[1];
  try{localStorage.setItem(CLASS_INVITE_KEY,memoryInvite)}catch{}
  try{sessionStorage.removeItem(SESSION_AUTH_KEY);sessionStorage.removeItem(DATA_TOKEN_KEY)}catch{}
  // Remove capability from visible address and browser history before any other navigation.
  try{history.replaceState(history.state,'',location.pathname+location.search+'#home')}catch{}
}
rememberInvite();
function getInvite(){try{return memoryInvite||localStorage.getItem(CLASS_INVITE_KEY)||''}catch{return memoryInvite}}
// Accept a teacher-shared link only for this exact app environment.
// Never open the pasted URL, print its fragment, or add it to student backups.
export function registerClassInviteLink(value){
  let url;
  try{url=new URL(String(value??'').trim())}catch{throw Error('선생님이 공유한 학급 전용 링크 전체를 붙여 넣어 주세요.')}
  const expectedPath=CONFIG.IS_TEST_ENV?'/nachimban-2028-test/':'/nachimban-2028/';
  const match=url.hash.match(/^#invite=([A-Za-z0-9_-]{40,100})$/);
  if(typeof location==='undefined'||url.protocol!=='https:'||url.origin!==location.origin||url.username||url.password||url.pathname!==expectedPath||!match)
    throw Error('현재 앱에 맞는 학급 전용 링크인지 확인해 주세요.');
  // Reloading into PIN confirmation requires persistence; a memory-only value is not enough.
  const key=match[1];
  try{
    localStorage.setItem(CLASS_INVITE_KEY,key);
    if(localStorage.getItem(CLASS_INVITE_KEY)!==key)throw Error('storage unavailable');
  }catch{
    throw Error('이 앱에 학급 링크를 저장하지 못했어요. 기존 기록을 삭제하지 말고 Safari의 학급 전용 링크로 열어 주세요.');
  }
  memoryInvite=key;
  clearSessionPass(); // never reuse a data token from another capability.
  return true;
}

function setDataToken(v){memoryToken=typeof v==='string'?v:'';try{if(memoryToken)sessionStorage.setItem(DATA_TOKEN_KEY,memoryToken);else sessionStorage.removeItem(DATA_TOKEN_KEY)}catch{}}
function getDataToken(){try{return memoryToken||sessionStorage.getItem(DATA_TOKEN_KEY)||''}catch{return memoryToken}}
export function getPrivateArchiveAvailability(){return !CONFIG.DATA_GATEWAY?'pending':!getInvite()?'invite_required':!getDataToken()?'reauth_required':'ready'}
async function gateway(body){
  if(!CONFIG.DATA_GATEWAY)throw Error('자료 서버 연결 준비 중');
  const res=await fetch(CONFIG.DATA_GATEWAY,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',body:JSON.stringify(body),redirect:'follow'});
  if(!res.ok)throw Error('자료 서버 연결 실패');return res.json();
}
async function requestPrivateData(action,query={}){
  const status=getPrivateArchiveAvailability();if(status!=='ready'){const e=Error(status);e.code=status;throw e}
  const res=await gateway({...query,action,token:getDataToken()});
  if(res.ok!==true){const e=Error('자료 접근 확인 필요');e.code=res.error==='denied'||res.error==='expired'?'reauth_required':'unavailable';if(e.code==='reauth_required')setDataToken('');throw e}
  return res;
}
export async function requestPrivateMetadata(){return (await requestPrivateData('metadata')).index;}
export async function requestPrivatePage(query){return requestPrivateData('search',query);}
export function reopenPrivateLogin(){clearSessionPass();setDataToken('');if(typeof location!=='undefined')location.reload()}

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
  setDataToken('');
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
    const invite=getInvite();
    let data;
    if(invite&&CONFIG.DATA_GATEWAY){
      data=await gateway({action:'login',classKey:invite,pw:trimmed});
      if(data.ok===true&&typeof data.token==='string')setDataToken(data.token);
      else if(data.ok===true)throw Error('missing data token');
      if(data.error==='busy'||data.error==='rate_limit'||data.error==='unavailable'||data.error==='not_configured')return {ok:false,message:'자료 접근 확인이 잠시 지연되고 있어요. 잠시 후 다시 시도해 주세요.'};
    }else{
      const res=await fetch(CONFIG.AUTH_ENDPOINT,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',body:JSON.stringify({pw:trimmed})});
      data=await res.json();
    }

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
