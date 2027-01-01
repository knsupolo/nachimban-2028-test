/**
 * 2028 내 입시 나침반 — 수시 6장 카드 체험 (cards.js)
 * - grades.js 평균 자동 연동 + convert.js 안정·적정·소신(0.3/1.0) 판정
 * - 종합전형: '종합은 등급만으로 판단 어려워요' 항상 표시
 * - gradeAndAchievement: true 대학: '성취도 반영 대학' 표시
 * - 결과 공유 요약: 기본 내 등급 숫자 제외, '내 성적 포함' 스위치 + 워터마크 문구
 */
import { getStudentData, setStudentData } from '../storage.js?v=0.5.0';
import { fiveToNine, judge, formatRange } from '../convert.js?v=0.5.0';
import { getOverallAvg } from './grades.js?v=0.5.0';

export const MAX_CARDS = 6;

export function judgeTrackCard(trackCard, myRange, judgeSettings) {
  const cut9 = trackCard.p70 != null ? trackCard.p70 : trackCard.p50;
  if (!myRange) return { label: '성적 입력 필요', cut9 };
  const res = judge(cut9, myRange, judgeSettings);
  return { ...res, cut9 };
}

export function buildBoardSummaryText(cards, myAvg, includeGrade, judgeSettings, conversion, todayStr) {
  const myRange = myAvg != null && conversion ? fiveToNine(myAvg, conversion) : null;
  const header = `[2028 내 입시 나침반 · 수시 6장 카드]\n`;
  const gradeLine = includeGrade && myAvg != null
    ? `내 평균등급: ${myAvg.toFixed(2)} (9등급 환산 ${formatRange(myRange)})\n`
    : `(내 등급 숫자는 제외했어요)\n`;

  const lines = (cards || []).map((c, i) => {
    const jr = judgeTrackCard(c, myRange, judgeSettings);
    const notes = [];
    if (c.track === '종합') notes.push('종합은 등급만으로 판단 어려워요');
    if (c.gradeAndAchievement) notes.push('성취도 반영 대학');
    if (jr.note) notes.push(jr.note);
    return `${i + 1}. ${c.univ} · ${c.name} [${jr.label}]${notes.length ? ` (${notes.join(' / ')})` : ''}`;
  });

  const footer = `\n2028 참고용 · 합격 예측 아님 · 기준일 ${todayStr || new Date().toISOString().slice(0, 10)}`;
  return header + gradeLine + lines.join('\n') + footer;
}

let searchTxt = '';
let regionFilter = 'all';
let includeMyGrade = false;

export function renderCardsView(root, ctx) {
  const { escapeHtml, showToast, conversion, judgeSettings, admissionsIndex } = ctx;
  const grades = getStudentData('grades');
  const boards = getStudentData('boards');
  const selected = Array.isArray(boards) ? boards.slice(0, MAX_CARDS) : [];
  const overall = getOverallAvg(grades);
  const myRange = overall.value != null && conversion ? fiveToNine(overall.value, conversion) : null;

  const featured = admissionsIndex?.featuredTracks || [];
  const regions = admissionsIndex?.regions || [];

  const q = searchTxt.trim().toLowerCase();
  const catalog = featured.filter((t) => {
    if (regionFilter !== 'all' && t.region !== regionFilter) return false;
    if (!q) return true;
    return `${t.univ} ${t.name} ${t.track} ${t.unit}`.toLowerCase().includes(q);
  });

  const counts = { 안정: 0, 적정: 0, 소신: 0 };
  selected.forEach((c) => {
    const jr = judgeTrackCard(c, myRange, judgeSettings);
    if (counts[jr.label] != null) counts[jr.label] += 1;
  });

  const summaryText = buildBoardSummaryText(selected, overall.value, includeMyGrade, judgeSettings, conversion);

  const badgeClassFor = (label) =>
    label === '안정'
      ? 'badge-verdict-safe'
      : label === '적정'
      ? 'badge-verdict-fit'
      : label === '소신'
      ? 'badge-verdict-reach'
      : '';

  root.innerHTML = `
    <div class="notice-bar">참고용, 합격 예측 아님. 원서는 선생님과 상담해요.</div>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">내 수시 6장 판 (${selected.length}/${MAX_CARDS})</h3>
        <span class="badge">${overall.value != null ? `내 평균 ${overall.value.toFixed(2)}` : '성적 미입력'}</span>
      </div>
      <div class="kpi-row">
        <div class="kpi-box"><span class="kpi-label">안정</span><strong class="kpi-val">${counts.안정}장</strong></div>
        <div class="kpi-box"><span class="kpi-label">적정</span><strong class="kpi-val">${counts.적정}장</strong></div>
        <div class="kpi-box"><span class="kpi-label">소신</span><strong class="kpi-val">${counts.소신}장</strong></div>
      </div>
      ${
        selected.length === MAX_CARDS && counts.소신 === MAX_CARDS
          ? '<p class="muted">다 과감하면 부담이 커요. 안정을 한두 장 넣어 볼까요?</p>'
          : selected.length === MAX_CARDS && counts.안정 === MAX_CARDS
          ? '<p class="muted">하나라도 합격하면 정시를 쓸 수 없어요. 정시 계획도 같이 봐요.</p>'
          : '<p class="muted" style="font-size:0.84rem;">설명회 참고 배분: 안정 2 · 적정 2 · 소신 2 (도전=적정, 상향=소신)</p>'
      }

      <div class="list-stack">
        ${
          selected.length
            ? selected
                .map((c, idx) => {
                  const jr = judgeTrackCard(c, myRange, judgeSettings);
                  return `
                    <div class="row-item" style="flex-direction:column;align-items:stretch;">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <div>
                          <strong>${idx + 1}. ${escapeHtml(c.univ)}</strong> <span class="muted">${escapeHtml(c.track)}</span>
                        </div>
                        <span class="badge ${badgeClassFor(jr.label)}">${escapeHtml(jr.label)}</span>
                      </div>
                      <div class="muted" style="font-size:0.86rem;">${escapeHtml(c.name)} · 기준 9등급 컷 ${jr.cut9 ?? '-'}</div>
                      <div class="chip-row">
                        ${jr.note ? `<span class="badge badge-verdict-reach">${escapeHtml(jr.note)}</span>` : ''}
                        ${c.track === '종합' ? '<span class="badge">종합은 등급만으로 판단 어려워요</span>' : ''}
                        ${c.gradeAndAchievement ? '<span class="badge">성취도 반영 대학</span>' : ''}
                      </div>
                      <div class="btn-row">
                        <button class="btn" type="button" data-rm-card="${escapeHtml(c.id)}">판에서 빼기</button>
                      </div>
                    </div>`;
                })
                .join('')
            : '<p class="muted">아래 목록에서 대학·전형 카드를 최대 6장 담아 보세요.</p>'
        }
      </div>

      ${
        selected.length
          ? `
        <div class="divider-note">
          <label style="display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer;">
            <input id="toggle-inc-grade" type="checkbox" ${includeMyGrade ? 'checked' : ''} style="width:18px;height:18px;" />
            <span><strong>내 성적 포함</strong> (켜면 요약에 내 등급이 들어가요)</span>
          </label>
          <pre class="summary-pre">${escapeHtml(summaryText)}</pre>
          <button id="btn-copy-summary" class="btn btn-primary" type="button" style="width:100%;margin-top:8px;">결과 요약 복사</button>
        </div>`
          : ''
      }
    </section>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">카드 고르기 (공식 2026 결과 기반)</h3>
        <span class="badge">예상</span>
      </div>
      <div class="form-2col">
        <div class="field">
          <label for="card-search">대학·전형 검색</label>
          <input id="card-search" type="text" placeholder="예: 서울대, 교과" value="${escapeHtml(searchTxt)}" />
        </div>
        <div class="field">
          <label for="card-region">권역</label>
          <select id="card-region">
            <option value="all" ${regionFilter === 'all' ? 'selected' : ''}>전체</option>
            ${regions.map((r) => `<option value="${r.id}" ${regionFilter === r.id ? 'selected' : ''}>${r.name}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="list-stack" id="card-catalog">
        ${catalog
          .map((c) => {
            const added = selected.some((x) => x.id === c.id);
            const jr = judgeTrackCard(c, myRange, judgeSettings);
            return `
              <div class="row-item" style="flex-direction:column;align-items:stretch;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div>
                    <strong>${escapeHtml(c.univ)}</strong> <span class="muted">${escapeHtml(c.regionName)} · ${escapeHtml(c.track)}</span>
                  </div>
                  <span class="badge ${badgeClassFor(jr.label)}">${escapeHtml(jr.label)}</span>
                </div>
                <div class="muted" style="font-size:0.86rem;">${escapeHtml(c.name)} (${escapeHtml(c.unit || '전체')}) · 70%/50% 컷 ${c.p70 ?? c.p50 ?? '-'}</div>
                <div class="chip-row">
                  ${c.track === '종합' ? '<span class="badge">종합은 등급만으로 판단 어려워요</span>' : ''}
                  ${c.gradeAndAchievement ? '<span class="badge">성취도 반영 대학</span>' : ''}
                </div>
                <button class="btn ${added ? '' : 'btn-primary'}" type="button" data-add-card="${escapeHtml(c.id)}" ${added ? 'disabled' : ''}>
                  ${added ? '담겨 있음' : '판에 넣기'}
                </button>
              </div>`;
          })
          .join('')}
      </div>
    </section>
  `;

  root.querySelector('#card-search').addEventListener('input', (e) => {
    searchTxt = e.target.value;
    renderCardsView(root, ctx);
    const inp = root.querySelector('#card-search');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });

  root.querySelector('#card-region').addEventListener('change', (e) => {
    regionFilter = e.target.value;
    renderCardsView(root, ctx);
  });

  root.querySelectorAll('[data-add-card]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (selected.length >= MAX_CARDS) {
        showToast('수시 카드는 최대 6장까지 담을 수 있어요.');
        return;
      }
      const target = featured.find((x) => x.id === btn.dataset.addCard);
      if (!target) return;
      if (selected.some((x) => x.id === target.id)) {
        showToast('이미 담은 카드예요.');
        return;
      }
      setStudentData('boards', [...selected, target]);
      showToast(`${target.univ} 카드를 판에 넣었어요.`);
      renderCardsView(root, ctx);
    });
  });

  root.querySelectorAll('[data-rm-card]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setStudentData('boards', selected.filter((x) => x.id !== btn.dataset.rmCard));
      showToast('카드를 판에서 뺐어요.');
      renderCardsView(root, ctx);
    });
  });

  const incCb = root.querySelector('#toggle-inc-grade');
  if (incCb) {
    incCb.addEventListener('change', (e) => {
      includeMyGrade = e.target.checked;
      renderCardsView(root, ctx);
    });
  }

  const copyBtn = root.querySelector('#btn-copy-summary');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(summaryText);
        showToast('결과 요약을 복사했어요.');
      } catch {
        showToast('복사 권한이 없어요. 위 요약 텍스트를 직접 길게 눌러 복사해 주세요.');
      }
    });
  }
}
