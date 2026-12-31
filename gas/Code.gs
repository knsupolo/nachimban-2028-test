/**
 * 2028 내 입시 나침반 — 앱 비밀번호 확인용 Google Apps Script (참고용)
 *
 * 보안 원칙:
 * - 이 파일에는 실제 비밀번호, 해시, 솔트, 토큰, 학생 데이터를 절대 넣지 않습니다.
 * - 배포 시 Apps Script [프로젝트 설정 > 스크립트 속성]에만 아래 값을 저장합니다.
 *   PW_SALT    : Utilities.getUuid()로 생성한 임의 솔트
 *   PW_HASH    : SHA-256(PW_SALT + 비밀번호) 16진수 문자열
 *   PW_VERSION : 숫자 문자열 (비밀번호 변경 시 1씩 증가)
 * - 웹앱 배포 설정: 실행 주체 = 나, 액세스 권한 = 모든 사용자
 * - 학생의 성적·메모·녹음 등 개인 기록은 절대 서버로 전송하거나 저장하지 않습니다.
 */

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var p = PropertiesService.getScriptProperties();
    var ver = Number(p.getProperty('PW_VERSION') || 1);
    var salt = p.getProperty('PW_SALT') || '';
    var savedHash = p.getProperty('PW_HASH') || '';

    if (!salt || !savedHash) {
      Utilities.sleep(2000);
      return json_({ ok: false, pwVersion: ver, error: 'not_configured' });
    }

    var inputPw = String(body.pw || '');
    var computed = hash_(salt + inputPw);
    var ok = computed === savedHash;

    if (!ok) {
      Utilities.sleep(2000);
      return json_({ ok: false, pwVersion: ver });
    }

    // 성공 시 ok와 pwVersion만 반환 (비밀번호·해시·솔트 절대 미반환)
    return json_({ ok: true, pwVersion: ver });
  } catch (err) {
    Utilities.sleep(2000);
    return json_({ ok: false, pwVersion: 1, error: 'bad_request' });
  }
}

function doGet() {
  var ver = Number(PropertiesService.getScriptProperties().getProperty('PW_VERSION') || 1);
  return json_({ pwVersion: ver });
}

/**
 * 비밀번호 최초 설정 / 변경용 도우미 함수
 * 사용법:
 * 1) 스크립트 속성에 PW_PLAIN 을 임시로 추가하고 8자 이상 영문+숫자 비밀번호를 입력
 * 2) 에디터에서 setPassword 함수를 1회 실행
 * 3) 실행 직후 PW_PLAIN 은 자동으로 삭제됨
 */
function setPassword() {
  var p = PropertiesService.getScriptProperties();
  var plain = p.getProperty('PW_PLAIN');
  if (!plain) {
    throw new Error('스크립트 속성에 PW_PLAIN 값이 없습니다.');
  }
  if (plain.length < 8) {
    throw new Error('비밀번호는 8자 이상(영문+숫자 권장)으로 설정해 주세요.');
  }
  var salt = Utilities.getUuid();
  var nextVer = Number(p.getProperty('PW_VERSION') || 0) + 1;
  p.setProperties({
    PW_SALT: salt,
    PW_HASH: hash_(salt + plain),
    PW_VERSION: String(nextVer)
  });
  p.deleteProperty('PW_PLAIN');
}

function hash_(s) {
  return Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    s,
    Utilities.Charset.UTF_8
  )
    .map(function (b) {
      return ('0' + (b & 255).toString(16)).slice(-2);
    })
    .join('');
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(
    ContentService.MimeType.JSON
  );
}
