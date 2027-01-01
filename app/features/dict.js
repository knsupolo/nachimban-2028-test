/**
 * 2028 내 입시 나침반 — 대입 사전 (초성 검색 · 분류 탭 · 즐겨찾기 · 연관 용어 스크롤 이동)
 * v0.2.1: 입력 시 목록만 부분 갱신(한글 조합·포커스 유지), 검색창 × 버튼, 연관 용어 스크롤+강조+이전 용어 칩
 */
import { getSettings, updateSettings } from '../storage.js';

const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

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

export function filterTerms(items, query, category, favIds) {
  const q = String(query || '').replace(/\s+/g, '').toLowerCase();
  const isChoQuery = /^[ㄱ-ㅎ]+$/.test(q);

  return (items || []).filter((t) => {
    if (category === '즐겨찾기' && !favIds.includes(t.id)) return false;
    if (category && category !== '전체' && category !== '즐겨찾기' && t.category !== category) return false;
    if (!q) return true;

    const hay = [t.term, ...(t.alias || []), t.short].join(' ').replace(/\s+/g, '').toLowerCase();
    if (hay.includes(q)) return true;
    if (isChoQuery) {
      const choHay = toChoseong([t.term, ...(t.alias || [])].join(' ')).replace(/\s+/g, '');
      if (choHay.includes(q)) return true;
    }
    return false;
  });
}

let activeCategory = '전체';
let searchQuery = '';
let jumpHistory = [];
let pinnedTermId = null;
let highlightTimer = null;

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

    <div id="dict-back-slot"></div>
    <div class="list-stack" id="dict-list"></div>
  `;

  const searchInput = root.querySelector('#dict-search');
  const clearBtn = root.querySelector('#dict-clear-btn');
  const catsEl = root.querySelector('#dict-cats');
  const countEl = root.querySelector('#dict-count');
  const backSlot = root.querySelector('#dict-back-slot');
  const listEl = root.querySelector('#dict-list');

  function syncClearBtn() {
    clearBtn.classList.toggle('hidden', !searchQuery);
  }

  function syncCategoryButtons() {
    catsEl.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cat === activeCategory);
    });
  }

  function highlightAndScroll(termId) {
    const targetCard = listEl.querySelector(`#term-${CSS.escape ? CSS.escape(termId) : termId}`);
    if (!targetCard) return;
    listEl.querySelectorAll('.card-highlight').forEach((el) => el.classList.remove('card-highlight'));
    targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    targetCard.classList.add('card-highlight');
    if (highlightTimer) clearTimeout(highlightTimer);
    highlightTimer = setTimeout(() => {
      targetCard.classList.remove('card-highlight');
    }, 2200);
  }

  function renderBackBar() {
    if (!jumpHistory.length) {
      backSlot.innerHTML = '';
      return;
    }
    const prev = jumpHistory[jumpHistory.length - 1];
    backSlot.innerHTML = `
      <div class="dict-back-bar">
        <button type="button" class="dict-back-chip" id="dict-back-btn">
          ← 이전 용어: ${escapeHtml(prev.term)}
        </button>
      </div>
    `;
    backSlot.querySelector('#dict-back-btn').addEventListener('click', () => {
      const target = jumpHistory.pop();
      pinnedTermId = null;
      if (!target) {
        renderBackBar();
        return;
      }
      const settings = getSettings();
      const favIds = Array.isArray(settings.dictFavs) ? settings.dictFavs : [];
      const currentFiltered = filterTerms(items, searchQuery, activeCategory, favIds);
      if (!currentFiltered.some((x) => x.id === target.id)) {
        if (activeCategory !== '전체') {
          activeCategory = '전체';
          syncCategoryButtons();
        }
        const afterCat = filterTerms(items, searchQuery, activeCategory, favIds);
        if (!afterCat.some((x) => x.id === target.id)) {
          pinnedTermId = target.id;
        }
      }
      updateDictList();
      highlightAndScroll(target.id);
    });
  }

  function updateDictList() {
    const settings = getSettings();
    const favIds = Array.isArray(settings.dictFavs) ? settings.dictFavs : [];
    const filtered = filterTerms(items, searchQuery, activeCategory, favIds);

    let displayList = filtered;
    let pinnedExtra = false;
    if (pinnedTermId && !filtered.some((x) => x.id === pinnedTermId)) {
      const pinnedItem = byId.get(pinnedTermId);
      if (pinnedItem) {
        displayList = [pinnedItem, ...filtered];
        pinnedExtra = true;
      }
    }

    countEl.textContent = `총 ${filtered.length}개 용어 표시 중 (전체 ${items.length}개)`;
    renderBackBar();

    listEl.innerHTML = displayList.length
      ? displayList
          .map((t, idx) => {
            const isFav = favIds.includes(t.id);
            const relButtons = (t.related || [])
              .map((rid) => byId.get(rid))
              .filter(Boolean)
              .map(
                (rt) =>
                  `<button class="chip-btn" type="button" data-jump-id="${escapeHtml(rt.id)}" data-from-id="${escapeHtml(t.id)}" data-from-term="${escapeHtml(t.term)}">${escapeHtml(rt.term)}</button>`
              )
              .join('');

            const pinnedHint =
              pinnedExtra && idx === 0
                ? '<div class="muted" style="font-size:0.8rem;margin-bottom:4px;">연관 용어로 바로 이동했어요 (검색어 유지 중)</div>'
                : '';

            return `
              <article class="card" id="term-${escapeHtml(t.id)}">
                ${pinnedHint}
                <div class="card-head">
                  <div>
                    <h3 class="card-title">${escapeHtml(t.term)}</h3>
                    <span class="muted" style="font-size:0.8rem;">${escapeHtml(t.category)}</span>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;">
                    <span class="badge">${escapeHtml(t.status || '예상')}</span>
                    <button class="icon-btn" type="button" data-fav="${escapeHtml(t.id)}" aria-pressed="${isFav}" aria-label="즐겨찾기">
                      ${isFav ? '★' : '☆'}
                    </button>
                  </div>
                </div>
                <p style="margin:0;font-weight:600;">${escapeHtml(t.short)}</p>
                ${t.example ? `<div class="preview-result"><span class="muted" style="font-size:0.8rem;">쉬운 예시</span><span>${escapeHtml(t.example)}</span></div>` : ''}
                ${t.detail ? `<p class="muted" style="font-size:0.9rem;">${escapeHtml(t.detail)}</p>` : ''}
                ${t.caution ? `<p class="muted" style="font-size:0.84rem;">주의: ${escapeHtml(t.caution)}</p>` : ''}
                ${relButtons ? `<div class="chip-row">${relButtons}</div>` : ''}
                <div class="card-foot">${escapeHtml(t.year)}학년도 참고 · ${escapeHtml(t.source)} · 확인 ${escapeHtml(t.checked)}</div>
              </article>`;
          })
          .join('')
      : '<section class="card"><p class="muted">검색 결과가 없어요. 다른 단어나 초성으로 찾아보세요.</p></section>';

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

    listEl.querySelectorAll('[data-jump-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.jumpId;
        const fromId = btn.dataset.fromId;
        const fromTerm = btn.dataset.fromTerm;
        if (!targetId || targetId === fromId) return;

        jumpHistory.push({ id: fromId, term: fromTerm });
        if (jumpHistory.length > 10) jumpHistory.shift();

        pinnedTermId = null;
        const cur = getSettings();
        const favs = Array.isArray(cur.dictFavs) ? cur.dictFavs : [];
        const visibleNow = filterTerms(items, searchQuery, activeCategory, favs);

        if (!visibleNow.some((x) => x.id === targetId)) {
          if (activeCategory !== '전체') {
            activeCategory = '전체';
            syncCategoryButtons();
          }
          const visibleAfterCat = filterTerms(items, searchQuery, activeCategory, favs);
          if (!visibleAfterCat.some((x) => x.id === targetId)) {
            // 검색창은 덮어쓰지 않고 해당 용어 카드만 상단에 함께 표시
            pinnedTermId = targetId;
          }
        }

        updateDictList();
        highlightAndScroll(targetId);
      });
    });
  }

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    pinnedTermId = null;
    syncClearBtn();
    updateDictList();
  });

  clearBtn.addEventListener('click', () => {
    searchQuery = '';
    pinnedTermId = null;
    searchInput.value = '';
    syncClearBtn();
    updateDictList();
    searchInput.focus();
  });

  catsEl.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      pinnedTermId = null;
      syncCategoryButtons();
      updateDictList();
    });
  });

  syncClearBtn();
  updateDictList();
}
