/**
 * 2028 내 입시 나침반 — 면접 연습 (interview.js)
 * - 예상 질문 은행(필터·랜덤·내 질문 추가) + 키워드 질문 생성
 * - 생각 타이머 + 답변 타이머 (시작/일시정지/초기화)
 * - MediaRecorder → IndexedDB(dpa-audio / dpa-test-audio) 실제 녹음·재생·삭제·용량 표시
 * - 마이크 권한 거부/미지원 시 녹음 없이 연습 폴백
 * - 자기 점검 체크리스트 기기 저장
 */
import {
  getStudentData,
  setStudentData,
  saveAudioRecord,
  listAudioRecords,
  deleteAudioRecord,
  deleteOldAudioRecords,
  getAudioStats
} from '../storage.js?v=0.6.0-menu1';

/* ---------------- 순수 헬퍼 (단위 테스트 가능) ---------------- */

export function formatTimer(sec) {
  const s = Math.max(0, Math.floor(Number(sec || 0)));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function pickRandomQuestion(list, currentId = null) {
  if (!Array.isArray(list) || !list.length) return null;
  if (list.length === 1) return list[0];
  const pool = list.filter((q) => q.id !== currentId);
  return pool[Math.floor(Math.random() * pool.length)] || list[0];
}

export function generateKeywordQuestions(keyword, templates) {
  const kw = String(keyword || '').trim();
  if (!kw) return [];
  return (templates || []).map((tpl, idx) => ({
    id: `kw-${Date.now()}-${idx}`,
    category: '내 키워드',
    text: tpl.replace(/\{kw\}/g, kw),
    tip: '실제 활동 계기·역할·배운 점을 1분 내외로 또렷하게 말해 보세요.'
  }));
}

export function isRecordingSupported(nav = typeof navigator !== 'undefined' ? navigator : null, MR = typeof MediaRecorder !== 'undefined' ? MediaRecorder : null) {
  return Boolean(nav && nav.mediaDevices && typeof nav.mediaDevices.getUserMedia === 'function' && MR);
}

/* ---------------- 화면 상태 ---------------- */

let activeCat = '전체';
let selectedQ = null;
let thinkSec = 30;
let answerSec = 90;
let timerMode = 'think'; // 'think' | 'answer'
let remainingSec = 30;
let timerHandle = null;

let activeView = null;
let pendingMic = null;
let recording = null;
let nextRecordingId = 0;
let micFallbackMsg = '';
let checkState = {};
let activeUrls = [];

// 앱 버튼 효과음이 면접 녹음에 들어가지 않도록 현재 마이크 상태만 공유.
export function isInterviewAudioBusy() {
  return Boolean(pendingMic || recording);
}


function stopTimer() {
  if (timerHandle) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
}

function revokeActiveUrls() {
  activeUrls.forEach((u) => {
    try {
      URL.revokeObjectURL(u);
    } catch {}
  });
  activeUrls = [];
}

function releaseStream(stream) {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try { track.stop(); } catch {}
  });
}

function isCurrentView(view) {
  return activeView === view && view.root.isConnected;
}

export function isInterviewViewActive(root) {
  return Boolean(activeView && activeView.root === root && root?.isConnected);
}

function stopRecording(session = recording) {
  if (!session || session.stopping) return;
  session.stopping = true;
  try {
    if (session.recorder.state !== 'inactive') session.recorder.stop();
  } catch {
    // Even if the recorder cannot stop normally, release the mic immediately.
    session.ctx.showToast('녹음을 멈추지 못했어요. 마이크를 닫았어요.');
  } finally {
    releaseStream(session.stream);
    if (recording === session) recording = null;
  }
}

export function leaveInterviewView() {
  activeView = null;
  pendingMic = null; // a late permission response will release its own stream
  stopTimer();
  stopRecording(); // queued dataavailable/stop events still save this session
  revokeActiveUrls();
}

async function finishRecording(session) {
  if (session.finished) return;
  session.finished = true;
  if (recording === session) recording = null;
  // Also covers stream ended by the OS rather than by our stop button.
  if (!session.stopping) releaseStream(session.stream);
  const blob = new Blob(session.chunks, { type: session.recorder.mimeType || 'audio/webm' });
  try {
    if (!blob.size) {
      session.ctx.showToast('저장할 녹음이 없어요.');
    } else {
      await saveAudioRecord({
        id: session.id,
        title: session.title,
        createdAt: session.createdAt,
        size: blob.size,
        blob
      });
      session.ctx.showToast('녹음을 이 휴대폰 보관함에 저장했어요.');
    }
  } catch {
    session.ctx.showToast('녹음 저장에 실패했어요. 용량을 확인해 주세요.');
  }
  // Never put the interview HTML back into a view that the student left.
  if (activeView && isCurrentView(activeView)) renderInterviewView(activeView.root, activeView.ctx);
}

async function startRecording(view, ctx) {
  if (!isCurrentView(view) || pendingMic || recording) return;
  const createdAt = Date.now();
  const token = {view, title: selectedQ ? selectedQ.text.slice(0, 28) : '면접 답변', createdAt};
  pendingMic = token;
  micFallbackMsg = '';
  const button = view.root.querySelector('#btn-rec-toggle');
  if (button) { button.disabled = true; button.textContent = '마이크 확인 중…'; }
  let stream = null;
  let session = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (pendingMic !== token || !isCurrentView(view)) {
      if (pendingMic === token) pendingMic = null;
      releaseStream(stream);
      return;
    }
    const recorder = new MediaRecorder(stream);
    session = {
      recorder, stream, view, ctx, createdAt, title: token.title,
      id: `aud-${createdAt}-${++nextRecordingId}`, chunks: [], stopping: false, finished: false
    };
    recording = session;
    pendingMic = null;
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) session.chunks.push(ev.data);
    };
    recorder.onstop = () => finishRecording(session);
    recorder.start();
    if (isCurrentView(view)) renderInterviewView(view.root, ctx);
  } catch {
    releaseStream(stream);
    if (session && recording === session) recording = null;
    if (pendingMic === token) pendingMic = null;
    if (!isCurrentView(view)) return;
    micFallbackMsg = '마이크 권한이 허용되지 않았어요. 녹음 없이 타이머와 자기 점검만으로 연습할 수 있어요.';
    ctx.showToast('녹음 없이 연습 모드로 계속할게요.');
    renderInterviewView(view.root, ctx);
  }
}

export async function renderInterviewView(root, ctx) {
  if (!root?.isConnected) return;
  if (!activeView || activeView.root !== root) {
    if (activeView) leaveInterviewView();
    activeView = {root, ctx, renderId: 0};
  }
  const view = activeView;
  const renderId = ++view.renderId;
  const { escapeHtml, interviewData, showToast } = ctx;
  const saved = getStudentData('interview');
  const customQs = Array.isArray(saved.customQuestions) ? saved.customQuestions : [];
  const logs = Array.isArray(saved.logs) ? saved.logs : [];
  const keywords = Array.isArray(saved.keywords) ? saved.keywords : [];

  const bankQs = [...(interviewData?.questions || []), ...customQs];
  const cats = [...(interviewData?.categories || ['전체', '공통', '진로·계열', '학생부 확인', '인성·상황']), '내 질문'];
  const checklist = interviewData?.checklist || [];
  const templates = interviewData?.keywordTemplates || [];

  const filteredQs = bankQs.filter((q) => {
    if (activeCat === '전체') return true;
    if (activeCat === '내 질문') return String(q.id).startsWith('custom-');
    return q.category === activeCat;
  });

  if (!selectedQ || !bankQs.some((q) => q.id === selectedQ.id)) {
    selectedQ = filteredQs[0] || bankQs[0] || null;
  }

  const audioStats = await getAudioStats();
  const audioList = await listAudioRecords();
  if (!isCurrentView(view) || renderId !== view.renderId) return;
  revokeActiveUrls();

  const canRecord = isRecordingSupported();

  root.innerHTML = `
    <div class="notice-bar">${escapeHtml(interviewData?.notice || '참고용 예상 질문이에요.')} 녹음은 이 휴대폰 안 녹음 보관함에만 저장되고 백업 파일에는 담기지 않아요.</div>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">면접 실전 타이머 · 녹음</h3>
        <span class="badge">참고용</span>
      </div>
      ${
        selectedQ
          ? `<div class="preview-result">
              <span class="muted" style="font-size:0.78rem;">${escapeHtml(selectedQ.category)}</span>
              <strong style="font-size:1.02rem;">${escapeHtml(selectedQ.text)}</strong>
              ${selectedQ.tip ? `<span class="muted" style="font-size:0.84rem;">팁: ${escapeHtml(selectedQ.tip)}</span>` : ''}
            </div>`
          : '<p class="muted">아래에서 질문을 선택해 주세요.</p>'
      }
      <div class="btn-row">
        <button id="btn-rand-q" class="btn" type="button">랜덤 질문 뽑기</button>
      </div>

      <div class="seg-tabs" role="tablist" aria-label="타이머 구분">
        <button class="seg-btn" type="button" data-tmode="think" aria-selected="${timerMode === 'think'}">생각 (${thinkSec}초)</button>
        <button class="seg-btn" type="button" data-tmode="answer" aria-selected="${timerMode === 'answer'}">답변 (${answerSec}초)</button>
      </div>
      <div class="kpi-box" style="padding:14px;">
        <span class="kpi-label">${timerMode === 'think' ? '생각 시간' : '답변 시간'}</span>
        <strong class="kpi-val" id="timer-display" style="font-size:2rem;">${formatTimer(remainingSec)}</strong>
      </div>
      <div class="btn-row">
        <button id="btn-timer-start" class="btn btn-primary" type="button">시작</button>
        <button id="btn-timer-pause" class="btn" type="button">일시정지</button>
        <button id="btn-timer-reset" class="btn" type="button">초기화</button>
      </div>

      <div class="divider-note">
        ${
          !canRecord
            ? `<p class="muted">이 기기에서는 녹음 기능을 쓸 수 없어요. 녹음 없이 타이머와 자기 점검으로 계속 연습할 수 있어요.</p>`
            : `
          <div class="btn-row">
            <button id="btn-rec-toggle" class="btn ${recording ? '' : 'btn-primary'}" type="button" ${pendingMic ? 'disabled' : ''}>
              ${pendingMic ? '마이크 확인 중…' : recording ? '■ 녹음 멈추기 및 저장' : '● 답변 녹음 시작'}
            </button>
          </div>
          <p class="muted" style="margin-top:6px;">다른 메뉴로 이동하면 지금까지의 녹음을 자동으로 멈추고 저장해요.</p>
          ${micFallbackMsg ? `<p class="muted" style="margin-top:6px;">${escapeHtml(micFallbackMsg)}</p>` : ''}
        `
        }
      </div>
    </section>

    <section class="card">
      <h3 class="card-title">자기 점검 체크리스트</h3>
      <div class="list-stack">
        ${checklist
          .map(
            (item) => `
          <label style="display:flex;align-items:center;gap:10px;min-height:40px;cursor:pointer;">
            <input type="checkbox" data-chk="${escapeHtml(item.id)}" ${checkState[item.id] ? 'checked' : ''} style="width:18px;height:18px;" />
            <span>${escapeHtml(item.text)}</span>
          </label>`
          )
          .join('')}
      </div>
      <button id="btn-save-log" class="btn btn-primary" type="button">이번 연습 기록 저장</button>
      <div class="card-foot">저장된 연습 기록: ${logs.length}건</div>
    </section>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">내 녹음 보관함 (${audioStats.count}개 · ${(audioStats.bytes / 1024).toFixed(1)}KB)</h3>
        ${audioList.length > 3 ? '<button id="btn-clean-old" class="chip-btn" type="button">오래된 녹음 정리</button>' : ''}
      </div>
      <p class="muted" style="font-size:0.84rem;">녹음은 새 폰으로 옮겨지지 않아요. 최대 2분 연습 녹음을 권장해요.</p>
      <div class="list-stack">
        ${
          audioList.length
            ? audioList
                .map((rec) => {
                  const blobUrl = rec.blob ? URL.createObjectURL(rec.blob) : '';
                  if (blobUrl) activeUrls.push(blobUrl);
                  return `
                    <div class="row-item" style="flex-direction:column;align-items:stretch;">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <strong>${escapeHtml(rec.title || '면접 답변')}</strong>
                        <span class="muted" style="font-size:0.8rem;">${((rec.size || 0) / 1024).toFixed(1)}KB</span>
                      </div>
                      ${blobUrl ? `<audio controls src="${blobUrl}" style="width:100%;height:36px;"></audio>` : '<span class="muted">재생 데이터를 찾을 수 없어요.</span>'}
                      <button class="btn" type="button" data-del-audio="${escapeHtml(rec.id)}">이 녹음 삭제</button>
                    </div>`;
                })
                .join('')
            : '<p class="muted">저장된 녹음이 없어요.</p>'
        }
      </div>
    </section>

    <section class="card">
      <h3 class="card-title">예상 질문 은행 · 내 질문 · 키워드</h3>
      <div class="chip-row" role="tablist">
        ${cats.map((c) => `<button class="chip-btn ${activeCat === c ? 'active' : ''}" type="button" data-icat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
      </div>
      <form id="custom-q-form" class="sub-form" style="margin-top:6px;">
        <div class="field">
          <label for="custom-q-input">내 예상 질문 추가</label>
          <input id="custom-q-input" type="text" placeholder="예: 동아리 발표에서 가장 어려웠던 점은?" required />
        </div>
        <button class="btn" type="submit">질문 추가</button>
      </form>
      <form id="kw-gen-form" class="sub-form" style="margin-top:6px;">
        <div class="field">
          <label for="kw-input">학생부 키워드로 질문 만들기</label>
          <input id="kw-input" type="text" placeholder="예: 데이터 분석, 학급 반장" />
        </div>
        <button class="btn" type="submit">키워드 질문 6개 생성</button>
      </form>
      ${
        keywords.length
          ? `<div class="muted" style="font-size:0.82rem;">최근 키워드: ${escapeHtml(keywords.join(', '))}</div>`
          : ''
      }
      <div class="list-stack" style="margin-top:6px;">
        ${filteredQs
          .map(
            (q) => `
          <div class="row-item">
            <div>
              <strong>${escapeHtml(q.text)}</strong><br />
              <span class="muted" style="font-size:0.8rem;">${escapeHtml(q.category)}</span>
            </div>
            <button class="chip-btn" type="button" data-pick-q="${escapeHtml(q.id)}">연습</button>
          </div>`
          )
          .join('')}
      </div>
    </section>
  `;

  // 타이머 모드 전환
  root.querySelectorAll('[data-tmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopTimer();
      timerMode = btn.dataset.tmode;
      remainingSec = timerMode === 'think' ? thinkSec : answerSec;
      renderInterviewView(root, ctx);
    });
  });

  const displayEl = root.querySelector('#timer-display');
  root.querySelector('#btn-timer-start').addEventListener('click', () => {
    if (timerHandle) return;
    timerHandle = setInterval(() => {
      remainingSec -= 1;
      if (displayEl) displayEl.textContent = formatTimer(remainingSec);
      if (remainingSec <= 0) {
        stopTimer();
        showToast(timerMode === 'think' ? '생각 시간이 끝났어요! 답변해 보세요.' : '답변 시간이 끝났어요!');
      }
    }, 1000);
  });
  root.querySelector('#btn-timer-pause').addEventListener('click', () => stopTimer());
  root.querySelector('#btn-timer-reset').addEventListener('click', () => {
    stopTimer();
    remainingSec = timerMode === 'think' ? thinkSec : answerSec;
    if (displayEl) displayEl.textContent = formatTimer(remainingSec);
  });

  // 랜덤 질문
  root.querySelector('#btn-rand-q').addEventListener('click', () => {
    selectedQ = pickRandomQuestion(filteredQs.length ? filteredQs : bankQs, selectedQ?.id);
    checkState = {};
    renderInterviewView(root, ctx);
  });

  // 녹음 토글
  const recBtn = root.querySelector('#btn-rec-toggle');
  if (recBtn) {
    recBtn.addEventListener('click', async () => {
      if (!isCurrentView(view)) return;
      if (recording) {
        stopRecording();
        // The stop event updates the saved list once data is written.
        recBtn.disabled = true;
        recBtn.textContent = '녹음 저장 중…';
        return;
      }
      await startRecording(view, ctx);
    });
  }

  // 체크리스트 저장
  root.querySelectorAll('[data-chk]').forEach((cb) => {
    cb.addEventListener('change', (e) => {
      checkState[e.target.dataset.chk] = e.target.checked;
    });
  });

  root.querySelector('#btn-save-log').addEventListener('click', () => {
    const score = checklist.filter((c) => checkState[c.id]).length;
    const nextLogs = [
      {
        id: `log-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        question: selectedQ ? selectedQ.text : '',
        score,
        total: checklist.length
      },
      ...logs
    ];
    setStudentData('interview', { ...saved, logs: nextLogs });
    showToast(`연습 기록을 저장했어요 (${score}/${checklist.length} 체크).`);
    renderInterviewView(root, ctx);
  });

  // 녹음 개별 삭제 & 오래된 녹음 정리
  root.querySelectorAll('[data-del-audio]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await deleteAudioRecord(btn.dataset.delAudio);
      showToast('녹음을 삭제했어요.');
      renderInterviewView(root, ctx);
    });
  });

  const cleanBtn = root.querySelector('#btn-clean-old');
  if (cleanBtn) {
    cleanBtn.addEventListener('click', async () => {
      const removed = await deleteOldAudioRecords(3);
      showToast(`오래된 녹음 ${removed}개를 정리했어요.`);
      renderInterviewView(root, ctx);
    });
  }

  // 질문 분류·선택·추가·키워드 생성
  root.querySelectorAll('[data-icat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.dataset.icat;
      renderInterviewView(root, ctx);
    });
  });

  root.querySelectorAll('[data-pick-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedQ = bankQs.find((q) => q.id === btn.dataset.pickQ) || selectedQ;
      checkState = {};
      renderInterviewView(root, ctx);
    });
  });

  root.querySelector('#custom-q-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = root.querySelector('#custom-q-input');
    const txt = inp.value.trim();
    if (!txt) return;
    const item = { id: `custom-${Date.now()}`, category: '내 질문', text: txt, tip: '' };
    setStudentData('interview', { ...saved, customQuestions: [item, ...customQs] });
    selectedQ = item;
    showToast('내 질문을 추가했어요.');
    renderInterviewView(root, ctx);
  });

  root.querySelector('#kw-gen-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const kw = root.querySelector('#kw-input').value.trim();
    if (!kw) return;
    const gen = generateKeywordQuestions(kw, templates).map((g, i) => ({
      ...g,
      id: `custom-kw-${Date.now()}-${i}`
    }));
    const nextKws = [...new Set([kw, ...keywords])].slice(0, 5);
    setStudentData('interview', { ...saved, keywords: nextKws, customQuestions: [...gen, ...customQs] });
    selectedQ = gen[0] || selectedQ;
    activeCat = '내 질문';
    showToast(`'${kw}' 키워드 질문 ${gen.length}개를 만들었어요.`);
    renderInterviewView(root, ctx);
  });
}
