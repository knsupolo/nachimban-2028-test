/**
 * 2028 내 입시 나침반 — 전형 자가 진단 (quiz.js)
 * 12문항 (그렇다 2점 / 보통 1점 / 아니다 0점), 점수 규칙 투명 공개
 */

export function scoreQuiz(quizData, answers) {
  const questions = quizData?.questions || [];
  const types = quizData?.types || {};
  const scores = {};
  const maxScores = {};

  Object.keys(types).forEach((k) => {
    scores[k] = 0;
    maxScores[k] = 0;
  });

  questions.forEach((q) => {
    const val = answers && answers[q.id] != null ? Number(answers[q.id]) : 0;
    (q.targets || []).forEach((tKey) => {
      if (maxScores[tKey] == null) maxScores[tKey] = 0;
      if (scores[tKey] == null) scores[tKey] = 0;
      maxScores[tKey] += 2;
      scores[tKey] += Math.max(0, Math.min(2, val));
    });
  });

  return Object.keys(types)
    .map((k) => {
      const max = maxScores[k] || 1;
      const pct = Math.round((scores[k] / max) * 100);
      return {
        id: k,
        name: types[k].name,
        score: scores[k],
        maxScore: maxScores[k],
        pct,
        todo: types[k].todo || []
      };
    })
    .sort((a, b) => b.pct - a.pct);
}

let quizAnswers = {};
let showResult = false;

export function renderQuizView(root, ctx) {
  const { escapeHtml, quizData, showToast } = ctx;
  const questions = quizData?.questions || [];
  const answeredCount = Object.keys(quizAnswers).length;
  const results = scoreQuiz(quizData, quizAnswers);
  const top2 = results.slice(0, 2);

  root.innerHTML = `
    <div class="notice-bar">방향 잡기용 진단이에요. 실제 지원은 선생님과 상담해요. (약 3분, 12문항)</div>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">나에게 맞는 전형 자가 진단</h3>
        <span class="badge">${answeredCount}/${questions.length} 응답</span>
      </div>
      <div class="list-stack" id="quiz-list">
        ${questions
          .map((q) => {
            const cur = quizAnswers[q.id];
            return `
              <div class="preview-result">
                <div style="font-weight:700;">${q.id}. ${escapeHtml(q.text)}</div>
                <div class="chip-row" role="group" aria-label="문항 ${q.id} 선택">
                  <button class="chip-btn ${cur === 2 ? 'active' : ''}" type="button" data-q="${q.id}" data-v="2">그렇다 (2)</button>
                  <button class="chip-btn ${cur === 1 ? 'active' : ''}" type="button" data-q="${q.id}" data-v="1">보통 (1)</button>
                  <button class="chip-btn ${cur === 0 ? 'active' : ''}" type="button" data-q="${q.id}" data-v="0">아니다 (0)</button>
                </div>
              </div>`;
          })
          .join('')}
      </div>
      <div class="btn-row">
        <button id="btn-quiz-result" class="btn btn-primary" type="button">결과 보기</button>
        <button id="btn-quiz-reset" class="btn" type="button">다시 풀기</button>
      </div>
    </section>

    ${
      showResult
        ? `
      <section class="card" id="quiz-result-card">
        <h3 class="card-title">나와 맞는 정도 (5유형)</h3>
        <div class="list-stack">
          ${results
            .map(
              (r) => `
            <div class="stat-bar-row">
              <div class="stat-bar-head">
                <strong>${escapeHtml(r.name)}</strong>
                <span class="muted">${r.pct}% (${r.score}/${r.maxScore}점)</span>
              </div>
              <div class="stat-bar-track">
                <div class="stat-bar-fill" style="width:${Math.max(2, r.pct)}%"></div>
              </div>
            </div>`
            )
            .join('')}
        </div>
        <div class="divider-note">
          <strong>상위 2개 유형 · 다음에 할 일</strong>
          ${top2
            .map(
              (r) => `
            <div style="margin-top:8px;">
              <strong>${escapeHtml(r.name)}</strong>
              <ul style="margin:4px 0 0;padding-left:18px;">
                ${r.todo.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
              </ul>
            </div>`
            )
            .join('')}
        </div>
        <details class="opt-details">
          <summary>점수 계산 규칙 보기</summary>
          <p class="muted" style="font-size:0.84rem;margin-top:6px;">
            각 문항은 '그렇다 2점 · 보통 1점 · 아니다 0점'으로 계산하고, 해당 문항이 가리키는 전형 유형 점수 합 ÷ 최대 점수로 비율(%)을 구해요.
          </p>
        </details>
      </section>`
        : ''
    }
  `;

  root.querySelectorAll('[data-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      quizAnswers[Number(btn.dataset.q)] = Number(btn.dataset.v);
      renderQuizView(root, ctx);
    });
  });

  root.querySelector('#btn-quiz-result').addEventListener('click', () => {
    if (Object.keys(quizAnswers).length < questions.length) {
      showToast('아직 안 고른 문항이 있어요. 고른 문항 기준으로 먼저 보여 줄게요.');
    }
    showResult = true;
    renderQuizView(root, ctx);
    const rc = root.querySelector('#quiz-result-card');
    if (rc) rc.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  root.querySelector('#btn-quiz-reset').addEventListener('click', () => {
    quizAnswers = {};
    showResult = false;
    renderQuizView(root, ctx);
    showToast('자가 진단을 초기화했어요.');
  });
}
