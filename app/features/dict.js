/**
 * 2028 내 입시 나침반 — 대입 사전 (v0.2.2)
 * - 초성 검색 + 큰 × 지우기 버튼 + 입력 시 목록만 부분 갱신(한글 조합·포커스 유지)
 * - 상단 추천 키워드 칩 8개 토글 필터 (검색창 글자를 덮어쓰지 않음)
 * - 기본 접힘 아코디언 목록 ([제목 + 분류 + 즐겨찾기 별], 한 번에 하나만 펼침, 결과 1건 자동 펼침)
 * - 연관 용어 인라인 펼침 (현재 카드 안쪽 아래, ← 이전 용어 / 닫기 스택 지원)
 */
import { getSettings, updateSettings } from '../storage.js?v=0.6.0-menu1';

const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

export const RECOMMENDED_KEYWORDS = Object.freeze([
  '5등급제',
  '수능최저',
  '3합7',
  '학종',
  '교과전형',
  '논술',
  '세특',
  '성취도'
]);

export function toChoseong(str) {
  let out = '';
  for (const ch of String(str || '')) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      out += CHO[Math.floor((code - 0xac00) / 588)];
    } else {
      out += ch;
    }
  }
  return out;
}

function matchesTextQuery(t, rawQuery) {
  const q = String(rawQuery || '').replace(/\s+/g, '').toLowerCase();
  if (!q) return true;
  const isChoQuery = /^[ㄱ-ㅎ]+$/.test(q);

  const hay = [t.term, ...(t.alias || []), t.short].join(' ').replace(/\s+/g, '').toLowerCase();
  if (hay.includes(q)) return true;
  if (isChoQuery) {
    const choHay = toChoseong([t.term, ...(t.alias || [])].join(' ')).replace(/\s+/g, '');
    if (choHay.includes(q)) return true;
  }
  return false;
}

/**
 * 추천 키워드 칩 토글 (검색창 값과 완전히 분리)
 */
export function toggleKeyword(currentKeyword, clickedKeyword) {
  return currentKeyword === clickedKeyword ? null : clickedKeyword;
}

/**
 * 용어 필터링 (분류 + 검색창 + 추천 키워드 칩 토글 동시 적용)
 */
export function filterTerms(items, query, category, favIds, activeKeyword = null) {
  return (items || []).filter((t) => {
    if (category === '즐겨찾기' && !(favIds || []).includes(t.id)) return false;
    if (category && category !== '전체' && category !== '즐겨찾기' && t.category !== category) return false;
    if (activeKeyword && !matchesTextQuery(t, activeKeyword)) return false;
    if (!matchesTextQuery(t, query)) return false;
    return true;
  });
}

/**
 * 아코디언 펼침 ID 계산:
 * - 검색/필터 결과 1건이면 자동 펼침
 * - 그 외에는 사용자가 연 1개만 유지 (목록에 없으면 접힘)
 */
export function getEffectiveExpandedId(displayList, expandedId) {
  if (!Array.isArray(displayList) || displayList.length === 0) return null;
  if (displayList.length === 1) return displayList[0].id;
  if (expandedId && displayList.some((x) => x.id === expandedId)) return expandedId;
  return null;
}

/**
 * 연관 용어 인라인 스택 헬퍼
 */
export function pushInlineTerm(stack, termId) {
  const cur = Array.isArray(stack) ? [...stack] : [];
  if (!termId) return cur;
  if (cur[cur.length - 1] === termId) return cur;
  cur.push(termId);
  if (cur.length > 10) cur.shift();
  return cur;
}

export function popInlineTerm(stack) {
  const cur = Array.isArray(stack) ? [...stack] : [];
  cur.pop();
  return cur;
}

export function clearInlineStack() {
  return [];
}

let activeCategory = '전체';
let searchQuery = '';
let activeKeyword = null;
let expandedId = null;
let inlineStack = [];

export function renderDictView(root, ctx) {
  const { escapeHtml, termsData, showToast } = ctx;
  const items = termsData?.items || [];
  const categories = [...(termsData?.categories || ['전체', '전형', '성적', '수능', '일정', '과목']), '즐겨찾기'];
  const byId = new Map(items.map((x) => [x.id, x]));

  root.innerHTML = `
    <div class="notice-bar">${escapeHtml(termsData?.notice || '참고용 용어 설명이에요.')}</div>

    <section class="card">
      <div class="field">
        <label for="dict-search">용어 검색 (일부 단어 · 초성 예: ㅅㄴㅅㅈ)</label>
        <div class="search-wrap">
          <input
            id="dict-search"
            type="text"
            inputmode="search"
            autocomplete="off"
            placeholder="예: 3합7, 정성평가, ㅅㄴㅅㅈ"
            value="${escapeHtml(searchQuery)}"
          />
          <button
            id="dict-clear-btn"
            class="search-clear-btn ${searchQuery ? '' : 'hidden'}"
            type="button"
            aria-label="검색어 지우기"
            title="검색어 지우기"
          >×</button>
        </div>
      </div>

      <div class="dict-kw-section">
        <span class="muted" style="font-size:0.8rem;">자주 찾는 키워드 (다시 누르면 해제)</span>
        <div class="chip-row" id="dict-keywords" role="group" aria-label="추천 키워드">
          ${RECOMMENDED_KEYWORDS.map(
            (kw) => `<button
              class="chip-btn kw-chip ${activeKeyword === kw ? 'active' : ''}"
              type="button"
              data-kw="${escapeHtml(kw)}"
              aria-pressed="${activeKeyword === kw ? 'true' : 'false'}"
            >#${escapeHtml(kw)}</button>`
          ).join('')}
        </div>
      </div>

      <div class="chip-row" id="dict-cats" role="tablist" aria-label="용어 분류">
        ${categories
          .map(
            (cat) => `<button class="chip-btn ${activeCategory === cat ? 'active' : ''}" type="button" data-cat="${escapeHtml(cat)}">
              ${cat === '즐겨찾기' ? '★ 즐겨찾기' : escapeHtml(cat)}
            </button>`
          )
          .join('')}
      </div>
      <div class="card-foot" id="dict-count"></div>
    </section>

    <div class="list-stack" id="dict-list"></div>
  `;

  const searchInput = root.querySelector('#dict-search');
  const clearBtn = root.querySelector('#dict-clear-btn');
  const kwEl = root.querySelector('#dict-keywords');
  const catsEl = root.querySelector('#dict-cats');
  const countEl = root.querySelector('#dict-count');
  const listEl = root.querySelector('#dict-list');

  function syncClearBtn() {
    clearBtn.classList.toggle('hidden', !searchQuery);
  }

  function syncKeywordButtons() {
    kwEl.querySelectorAll('[data-kw]').forEach((btn) => {
      const on = btn.dataset.kw === activeKeyword;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function syncCategoryButtons() {
    catsEl.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cat === activeCategory);
    });
  }

  function buildInlineRelatedHtml(parentId) {
    if (!inlineStack.length) return '';
    const currentId = inlineStack[inlineStack.length - 1];
    const rt = byId.get(currentId);
    if (!rt) return '';

    const hasPrev = inlineStack.length > 1;
    const prevTerm = hasPrev ? byId.get(inlineStack[inlineStack.length - 2]) : null;
    const subRelButtons = (rt.related || [])
      .map((rid) => byId.get(rid))
      .filter((x) => x && x.id !== rt.id && x.id !== parentId)
      .map(
        (sub) =>
          `<button class="chip-btn" type="button" data-inline-id="${escapeHtml(sub.id)}">${escapeHtml(sub.term)}</button>`
      )
      .join('');

    return `
      <div class="inline-related-card" role="region" aria-label="연관 용어 설명">
        <div class="card-head">
          <div>
            <span class="muted" style="font-size:0.76rem;">연관 용어 보기 · ${escapeHtml(rt.category)}</span>
            <h4 class="inline-related-title">${escapeHtml(rt.term)}</h4>
          </div>
          <span class="badge">${escapeHtml(rt.status || '예상')}</span>
        </div>
        <p style="margin:0;font-weight:600;font-size:0.94rem;">${escapeHtml(rt.short)}</p>
        ${rt.example ? `<div class="preview-result" style="font-size:0.88rem;"><span class="muted" style="font-size:0.78rem;">쉬운 예시</span><span>${escapeHtml(rt.example)}</span></div>` : ''}
        ${rt.detail ? `<p class="muted" style="font-size:0.86rem;">${escapeHtml(rt.detail)}</p>` : ''}
        ${subRelButtons ? `<div class="chip-row">${subRelButtons}</div>` : ''}
        <div class="inline-related-actions">
          <button class="chip-btn" type="button" data-inline-prev="1">
            ${hasPrev && prevTerm ? `← 이전 용어 (${escapeHtml(prevTerm.term)})` : '← 이전 용어'}
          </button>
          <button class="chip-btn" type="button" data-inline-close="1">닫기</button>
        </div>
      </div>
    `;
  }

  function updateDictList() {
    const settings = getSettings();
    const favIds = Array.isArray(settings.dictFavs) ? settings.dictFavs : [];
    const filtered = filterTerms(items, searchQuery, activeCategory, favIds, activeKeyword);
    const openId = getEffectiveExpandedId(filtered, expandedId);
    const kwSuffix = activeKeyword ? ` · #${activeKeyword} 필터` : '';
    countEl.textContent = `총 ${filtered.length}개 용어 표시 중 (전체 ${items.length}개${kwSuffix})`;

    listEl.innerHTML = filtered.length
      ? filtered
          .map((t) => {
            const isFav = favIds.includes(t.id);
            const isOpen = t.id === openId;
            const relButtons = (t.related || [])
              .map((rid) => byId.get(rid))
              .filter(Boolean)
              .map(
                (rt) =>
                  `<button class="chip-btn" type="button" data-inline-id="${escapeHtml(rt.id)}">${escapeHtml(rt.term)}</button>`
              )
              .join('');

            return `
              <article class="card acc-card ${isOpen ? 'is-open' : ''}" id="term-${escapeHtml(t.id)}">
                <div class="acc-header">
                  <button
                    class="acc-toggle"
                    type="button"
                    data-acc-id="${escapeHtml(t.id)}"
                    aria-expanded="${isOpen ? 'true' : 'false'}"
                  >
                    <span class="acc-title-wrap">
                      <span class="acc-title">${escapeHtml(t.term)}</span>
                      <span class="acc-cat">${escapeHtml(t.category)}</span>
                    </span>
                    <span class="acc-chevron" aria-hidden="true">${isOpen ? '▴' : '▾'}</span>
                  </button>
                  <button class="icon-btn acc-fav" type="button" data-fav="${escapeHtml(t.id)}" aria-pressed="${isFav}" aria-label="즐겨찾기">
                    ${isFav ? '★' : '☆'}
                  </button>
                </div>

                ${
                  isOpen
                    ? `
                  <div class="acc-body">
                    <div class="acc-status-row">
                      <span class="badge">${escapeHtml(t.status || '예상')}</span>
                    </div>
                    <p style="margin:0;font-weight:600;">${escapeHtml(t.short)}</p>
                    ${t.example ? `<div class="preview-result"><span class="muted" style="font-size:0.8rem;">쉬운 예시</span><span>${escapeHtml(t.example)}</span></div>` : ''}
                    ${t.detail ? `<p class="muted" style="font-size:0.9rem;">${escapeHtml(t.detail)}</p>` : ''}
                    ${t.caution ? `<p class="muted" style="font-size:0.84rem;">주의: ${escapeHtml(t.caution)}</p>` : ''}
                    ${relButtons ? `<div class="chip-row" aria-label="연관 용어">${relButtons}</div>` : ''}
                    ${buildInlineRelatedHtml(t.id)}
                    <div class="card-foot">${escapeHtml(t.year)}학년도 참고 · ${escapeHtml(t.source)} · 확인 ${escapeHtml(t.checked)}</div>
                  </div>`
                    : ''
                }
              </article>`;
          })
          .join('')
      : '<section class="card"><p class="muted">조건에 맞는 용어가 없어요. 키워드를 해제하거나 다른 단어로 찾아보세요.</p></section>';

    // 아코디언 토글 (한 번에 하나씩만 펼침)
    listEl.querySelectorAll('[data-acc-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const clickedId = btn.dataset.accId;
        if (expandedId === clickedId) {
          expandedId = null;
        } else {
          expandedId = clickedId;
        }
        inlineStack = clearInlineStack();
        updateDictList();
      });
    });

    // 즐겨찾기 토글
    listEl.querySelectorAll('[data-fav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.fav;
        const cur = getSettings();
        const set = new Set(Array.isArray(cur.dictFavs) ? cur.dictFavs : []);
        if (set.has(id)) {
          set.delete(id);
          showToast('즐겨찾기에서 뺐어요.');
        } else {
          set.add(id);
          showToast('즐겨찾기에 추가했어요.');
        }
        updateSettings({ dictFavs: [...set] });
        updateDictList();
      });
    });

    // 연관 용어 인라인 펼침 (스크롤/검색창 변경 없음)
    listEl.querySelectorAll('[data-inline-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.inlineId;
        inlineStack = pushInlineTerm(inlineStack, targetId);
        updateDictList();
      });
    });

    listEl.querySelectorAll('[data-inline-prev]').forEach((btn) => {
      btn.addEventListener('click', () => {
        inlineStack = popInlineTerm(inlineStack);
        updateDictList();
      });
    });

    listEl.querySelectorAll('[data-inline-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        inlineStack = clearInlineStack();
        updateDictList();
      });
    });
  }

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    inlineStack = clearInlineStack();
    syncClearBtn();
    updateDictList();
  });

  clearBtn.addEventListener('click', () => {
    searchQuery = '';
    inlineStack = clearInlineStack();
    searchInput.value = '';
    syncClearBtn();
    updateDictList();
    searchInput.focus();
  });

  kwEl.querySelectorAll('[data-kw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeKeyword = toggleKeyword(activeKeyword, btn.dataset.kw);
      expandedId = null;
      inlineStack = clearInlineStack();
      // searchInput.value 및 searchQuery는 절대 덮어쓰지 않음!
      syncKeywordButtons();
      updateDictList();
    });
  });

  catsEl.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      expandedId = null;
      inlineStack = clearInlineStack();
      syncCategoryButtons();
      updateDictList();
    });
  });

  syncClearBtn();
  syncKeywordButtons();
  updateDictList();
}
