/**
 * 2028 내 입시 나침반 — 대학별 입결 참고 (cutoffs.js)
 * - 대학 목록(data/admissions/index.json)은 처음에 불러옴
 * - 권역별 입결(data/cutoffs/{region}.json)은 탭 선택 시 나중에 지연 로딩!
 * - JSON에는 9등급 원값(p50·p70)만 두고, 5등급 환산값은 실시간 계산 + '(보간)' 표시
 */
import { nineToFive, formatG5 } from '../convert.js?v=0.6.0-menu1';
import { requestPrivateMetadata, requestPrivatePage, reopenPrivateLogin, registerClassInviteLink } from '../auth.js?v=0.6.0-guide4';

const regionCache = new Map();
let activeRegion = 'capital';
let cutoffSearch = '';
let mode = 'cutoffs'; // 'cutoffs' | 'campuses'

export async function loadRegionCutoffs(regionKey) {
  if (regionCache.has(regionKey)) return regionCache.get(regionKey);
  const res = await fetch(`./data/cutoffs/${regionKey}.json?v=0.5.0`, { cache: 'default' });
  if (!res.ok) throw new Error(`${regionKey} 입결을 불러오지 못했어요.`);
  const data = await res.json();
  regionCache.set(regionKey, data);
  return data;
}

export function formatCutoffRow(row, conversion) {
  const raw9 = row.p70 != null ? row.p70 : row.p50;
  const g5Res = raw9 != null && conversion ? nineToFive(Number(raw9), conversion) : null;
  return {
    metricLabel: row.p70 != null ? '70% 컷' : row.p50 != null ? '50% 컷' : '준비 중',
    raw9,
    g5Text: g5Res ? formatG5(g5Res) : '-'
  };
}

// Expanded actual-results archive; separate from the legacy curated card input.
// Region shards loaded only when requested. Original snapshot indices stay intact.
let archiveIndex=null, archiveIndexRequest=null;
let resultRound='susi', campusFilter='all', trackFilter='all', disclosedFilter='all';
let page=0;
const PAGE_SIZE=24;
const serials=new WeakMap();
export function setCutoffQuery(query='', filters) {
  cutoffSearch=String(query??'').trim();
  if(cutoffSearch || filters) {
    activeRegion=filters?.region || 'all';
    mode='cutoffs';campusFilter='all';trackFilter='all';disclosedFilter='all';
  }
  if(filters?.round === 'susi' || filters?.round === 'jeongsi') resultRound=filters.round;
  page=0;
}
export async function loadResultArchiveIndex() {
  if(archiveIndex)return archiveIndex;
  if(!archiveIndexRequest)archiveIndexRequest=requestPrivateMetadata().then(data=>{
    if(!data||data.schema!==1||data.year!==2026||!Array.isArray(data.campuses)||!Array.isArray(data.regions))throw Error('자료 형식 확인 필요');
    archiveIndex=data;return data;
  }).catch(e=>{archiveIndexRequest=null;throw e});
  return archiveIndexRequest;
}
export function expandResultShard(shard, campusByCode, path='') {
  if(shard.schema!==1||shard.year!==2026||!Array.isArray(shard.rows))throw Error('자료 형식 확인 필요');
  return shard.rows.map((raw,i)=>{
    const r={};shard.fields.forEach((f,j)=>{r[f]=shard.dicts?.[j]?shard.dicts[j][raw[j]]:raw[j]});
    const c=campusByCode.get(r.code);
    if(!c)throw Error('대학 코드 확인 필요');
    return {...r,id:'actual-2026-'+encodeURIComponent([r.code,shard.round,r.roundDetail,r.unit,r.track,r.occurrence??1].join('|')),univ:c.univ,campus:c.campus,region:c.region,regionName:c.regionName,sourceUrl:c.sourceUrl,year:shard.year,round:shard.round};
  });
}
function words(q){return String(q||'').toLowerCase().trim().split(/\s+/).filter(Boolean)}
function matched(q,value) {
  const hay=String(value).toLowerCase().replace(/\s+/g,'');
  return words(q).every(w=>hay.includes(w.replace(/\s+/g,'')) || (w.endsWith('대')&&hay.includes(w.slice(0,-1)+'대학교')));
}
export function filterArchiveRows(rows,{query='',campus='all',track='all',disclosed='all'}={}) {
  return rows.filter(r=>(campus==='all'||r.code===campus)&&(track==='all'||track===r.type||track===r.roundDetail)&&(disclosed==='all'||(disclosed==='yes'&&r.eligible)||(disclosed==='no'&&!r.eligible))&&matched(query,`${r.univ} ${r.campus} ${r.track} ${r.type} ${r.unit} ${r.roundDetail}`));
}
function safeOfficialUrl(u) {
  try {const a=new URL(u);if(a.protocol==='https:'&&a.hostname==='www.adiga.kr')return a.href;}catch{}
  return '';
}
const metricValue=(v,eligible,round)=>{
  const max=round==='수시'?9:100,min=round==='수시'?1:0;
  return eligible&&v!=null&&Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v).toFixed(2):'—';
}
export function makeInterestCandidate(r) {
  return {id:r.id,year:r.year,univ:r.univ,name:r.track,unit:r.unit,track:r.type,round:r.round,roundDetail:r.roundDetail,region:r.region,regionName:r.regionName,univCode:r.code,campus:r.campus,p50:r.round==='수시'&&r.eligible?r.p50:null,p70:r.round==='수시'&&r.eligible?r.p70:null,percentile50:r.round==='정시'&&r.eligible?r.p50:null,percentile70:r.round==='정시'&&r.eligible?r.p70:null,sourceUrl:r.sourceUrl,referenceOnly:true};
}
export async function renderCutoffsView(root,ctx) {
  const {escapeHtml:esc,showToast}=ctx;
  const token=(serials.get(root)||0)+1;serials.set(root,token);
  const alive=()=>serials.get(root)===token && root.isConnected!==false;
  root.innerHTML='<section class="card"><p class="muted">2026학년도 실제 입결 자료 목록을 불러오는 중…</p></section>';
  let index;
  try{index=await loadResultArchiveIndex();}catch(err){
    if(alive()){
      const label=err.code==='invite_required'?'선생님이 공유한 학급 전용 링크로 처음 한 번 열어 주세요.':err.code==='reauth_required'?'전용 입결 자료를 보려면 비밀번호 확인이 필요해요.':err.code==='pending'?'학급 입결 자료 연결을 준비하고 있어요.':'자료 연결을 확인하고 다시 열어 주세요.';
      const register=err.code==='invite_required'?`<p class="muted">홈 화면에 추가한 앱이나 다른 브라우저에서는 처음 한 번만 학급 링크를 등록하면 돼요. 기존 성적·일정은 그대로 남아요.</p>
        <form id="class-invite-register"><div class="field"><label for="class-invite-url">학급 전용 링크 붙여넣기</label><input id="class-invite-url" type="password" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" required placeholder="선생님이 공유한 전체 링크"></div>
        <button class="btn btn-primary" type="submit">학급 링크 등록 및 비밀번호 확인</button><p class="muted" id="class-invite-status" role="status" aria-live="polite"></p></form>
        <p class="muted">선생님에게 받은 링크는 다른 사람에게 공유하지 마세요.</p>`:'';
      root.innerHTML=`<section class="card"><h3>학급 전용 입결 자료</h3><p class="muted">${label}</p><p>학생 진학지도 목적 · 한국대학교육협의회 대입정보포털 2026학년도 결과</p>${register}${err.code==='reauth_required'?'<button class="btn" type="button" id="reauth-private-archive">비밀번호 다시 확인</button>':''}</section>`;
      root.querySelector('#reauth-private-archive')?.addEventListener('click',reopenPrivateLogin);
      const form=root.querySelector('#class-invite-register');
      if(form)form.addEventListener('submit',e=>{
        e.preventDefault();
        const input=root.querySelector('#class-invite-url'),status=root.querySelector('#class-invite-status');
        if(!input||!status)return;
        const value=input.value;input.value=''; // remove the pasted capability immediately.
        try{registerClassInviteLink(value)}catch(error){status.textContent=error.message;input.focus();return}
        status.textContent='비밀번호를 다시 확인해 주세요.';
        reopenPrivateLogin();
      });
    }return;
  }
  if(!alive())return;
  const campusByCode=new Map(index.campuses.map(c=>[c.code,c]));
  const regions=index.regions;
  const options=(list,value)=>list.map(([k,n])=>`<option value="${esc(k)}"${value===k?' selected':''}>${esc(n)}</option>`).join('');
  root.innerHTML=`
    <div class="notice-bar"><strong>2026학년도 실제 결과 참고 · 학급 전용</strong><br>출처: 한국대학교육협의회 대입정보포털. 비영리 진학지도용이며 외부 공유를 삼가 주세요.<br>수시 9등급과 정시 수능 평균 백분위는 서로 다른 지표입니다. 내신 5등급으로 환산하거나 2028학년도 합격 가능성을 판정하지 않습니다.</div>
    <section class="card">
      <div class="seg-tabs" role="tablist" aria-label="입결 보기 모드">
        <button class="seg-btn" type="button" data-cmode="cutoffs" aria-selected="${mode==='cutoffs'}">실제 입결</button>
        <button class="seg-btn" type="button" data-cmode="campuses" aria-selected="${mode==='campuses'}">전체 대학 (${index.campuses.length})</button>
      </div>
      <div class="seg-tabs" role="tablist" aria-label="모집 구분">
        <button class="seg-btn" type="button" data-round="susi" aria-selected="${resultRound==='susi'}">수시 · 내신 9등급</button>
        <button class="seg-btn" type="button" data-round="jeongsi" aria-selected="${resultRound==='jeongsi'}">정시 · 수능 백분위</button>
      </div>
      <div class="field"><label for="cutoff-search">대학·학과·전형 검색</label><input id="cutoff-search" type="search" value="${esc(cutoffSearch)}" placeholder="예: 서울대 컴퓨터, 체육교육, 교과" /></div>
      <div class="chip-row" role="tablist" aria-label="권역 선택">
        ${[['all','전국'],...regions.map(r=>[r.id,r.name])].map(([id,n])=>`<button type="button" data-creg="${id}" class="chip-btn ${activeRegion===id?'active':''}">${esc(n)}</button>`).join('')}
      </div>
      ${mode==='cutoffs'?`<div class="form-2col">
        <div class="field"><label for="cutoff-campus">대학·캠퍼스</label><select id="cutoff-campus">${options([['all','전체 대학'],...index.campuses.filter(c=>activeRegion==='all'||c.region===activeRegion).map(c=>[c.code,`${c.univ} · ${c.campus}`])],campusFilter)}</select></div>
        <div class="field"><label for="cutoff-track">전형·모집군</label><select id="cutoff-track">${options([['all','전체 전형'],...['교과','종합','수능','실기'].map(v=>[v,v]),...(resultRound==='jeongsi'?['정시(가)','정시(나)','정시(다)'].map(v=>[v,v]):[])],trackFilter)}</select></div>
      </div><div class="field"><label for="cutoff-disclosed">공개 상태</label><select id="cutoff-disclosed">${options([['all','전체 (미공개 포함)'],['yes','지표 공개·참고 가능'],['no','미공개·확인 필요']],disclosedFilter)}</select></div>`:''}
      <div class="card-foot" id="cutoff-status" aria-live="polite">자료를 불러오는 중…</div>
    </section>
    <div class="list-stack" id="cutoff-list"></div>
    <div class="btn-row" id="cutoff-page"></div>
    <p class="muted" style="font-size:.82rem">출처: ${esc(index.source)} · 수집 ${esc(index.checked)}. 2028학년도 지원은 해당 대학 최신 공식 모집요강을 확인하세요. 2027학년도 최종등록자 성적은 별도 확인 필요.</p>`;
  const statusEl=root.querySelector('#cutoff-status'),listEl=root.querySelector('#cutoff-list'),pager=root.querySelector('#cutoff-page');
  const rebuild=()=>{page=0;void renderCutoffsView(root,ctx)};
  root.querySelectorAll('[data-cmode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.cmode;rebuild()}));
  root.querySelectorAll('[data-round]').forEach(b=>b.addEventListener('click',()=>{resultRound=b.dataset.round;trackFilter='all';rebuild()}));
  root.querySelectorAll('[data-creg]').forEach(b=>b.addEventListener('click',()=>{activeRegion=b.dataset.creg;campusFilter='all';rebuild()}));
  let rows=null,totalRows=0,eligibleRows=0,debounce;
  const formatValue=v=>v==null?'—':esc(String(v));
  function showCampusList(){
    const items=index.campuses.filter(c=>(activeRegion==='all'||c.region===activeRegion)&&matched(cutoffSearch,`${c.univ} ${c.campus} ${c.regionName}`));
    const selected=items.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);
    statusEl.textContent=`${items.length}개 캠퍼스 · ${resultRound==='susi'?'수시':'정시'} 공개 현황`;
    listEl.innerHTML=selected.map(c=>`<section class="card"><h3 class="card-title">${esc(c.univ)} · ${esc(c.campus)}</h3><p class="muted">원문 ${c.counts[resultRound]||0}행 · 공개 참고 지표 ${c.eligible[resultRound]||0}행</p><button class="btn" type="button" data-campus-open="${esc(c.code)}">이 대학 입결 보기</button> ${safeOfficialUrl(c.sourceUrl)?`<a href="${esc(safeOfficialUrl(c.sourceUrl))}" target="_blank" rel="noopener noreferrer">공식 출처</a>`:''}</section>`).join('')||'<section class="card">검색 결과가 없어요.</section>';
    listEl.querySelectorAll('[data-campus-open]').forEach(b=>b.addEventListener('click',()=>{campusFilter=b.dataset.campusOpen;activeRegion=campusByCode.get(campusFilter).region;cutoffSearch='';mode='cutoffs';rebuild()}));
    renderPager(items.length);
  }
  function displayRows(){
    if(!alive())return;
    if(mode==='campuses'){showCampusList();return;}
    if(rows===null)return;
    const shown=rows;
    statusEl.textContent=`총 ${totalRows.toLocaleString('ko-KR')}행 · 공개 참고 지표 ${eligibleRows.toLocaleString('ko-KR')}행 · ${shown.length}행 표시`;
    listEl.innerHTML=shown.map(r=>{
      const label=r.round==='수시'?'내신 9등급':'수능 평균 백분위';
      const p50=metricValue(r.p50,r.eligible,r.round),p70=metricValue(r.p70,r.eligible,r.round);
      const metricStatus=r.eligible?'공개 · 참고용':r.flags.some(x=>x!=='성적 미공개/없음')?'원문 확인 필요':'지표 미공개/없음';
      const showOriginal=r.reference&&r.score50!=null||r.reference&&r.score70!=null;
      return `<article class="card">
        <h3 class="card-title">${esc(r.univ)} · ${esc(r.unit||'모집단위 미표기')}</h3>
        <p class="muted">${esc(r.campus)} · ${esc(r.roundDetail)} · ${esc(r.track)}</p>
        <span class="badge">${esc(metricStatus)}</span>
        <div class="kpi-row">
          <div class="kpi-box"><span class="kpi-label">50% 컷<br>${label}</span><strong class="kpi-val">${p50}</strong></div>
          <div class="kpi-box"><span class="kpi-label">70% 컷<br>${label}</span><strong class="kpi-val">${p70}</strong></div>
          <div class="kpi-box"><span class="kpi-label">경쟁률</span><strong class="kpi-val">${formatValue(r.competition)}</strong></div>
        </div>
        <details class="opt-details"><summary>상세 결과·출처 펼치기</summary>
          <p>최초 모집 ${formatValue(r.initial)}명 · 이월 ${formatValue(r.carryover)}명 · 최종 모집 ${formatValue(r.recruit)}명 · 충원 ${formatValue(r.fill)} ${esc(r.fillUnit||'')}</p>
          ${showOriginal?`<p>대학별 환산점수 (원문 단위) 50%: ${formatValue(r.score50)} / 70%: ${formatValue(r.score70)}<br><small>대학·전형 간 점수 척도가 달라 직접 비교할 수 없어요.</small></p>`:''}
          ${!r.eligible?`<p><strong>지표 비교 제외:</strong> ${esc(r.reason||r.flags.join(' · ')||'해당 지표 없음')}</p>`:''}
          <p>${esc(r.year)}학년도 결과 · ${esc(index.source)} · 수집 ${esc(index.checked)}</p>
          ${safeOfficialUrl(r.sourceUrl)?`<a href="${esc(safeOfficialUrl(r.sourceUrl))}" target="_blank" rel="noopener noreferrer">대입정보포털 공식 대학 원문 ↗</a>`:''}
          <p class="muted">2028학년도에는 대학별 최신 기준이 적용됩니다. 이 값으로 합격 가능성을 단정하지 않습니다.</p>
        </details>
        <button class="btn" type="button" data-save-interest="${esc(r.id)}">관심대학 저장</button>
      </article>`;
    }).join('')||'<section class="card"><p class="muted">검색 결과가 없어요. 학과명이나 권역·전형 필터를 바꿔 보세요.</p></section>';
    const byId=new Map(shown.map(r=>[r.id,r]));
    listEl.querySelectorAll('[data-save-interest]').forEach(b=>b.addEventListener('click',async()=>{
      const r=byId.get(b.dataset.saveInterest);if(!r)return;
      if(typeof ctx.onSaveInterest==='function'){
        try{const result=await ctx.onSaveInterest(makeInterestCandidate(r));showToast?.(result===false?'이미 저장했거나 저장할 수 없어요.':'관심대학에 저장했어요.');}catch{showToast?.('저장하지 못했어요. 다시 시도해 주세요.');}
      } else showToast?.('관심대학 저장은 현재 준비 중이에요.');
    }));
    renderPager(totalRows);
  }
  function renderPager(n){
    const count=Math.max(1,Math.ceil(n/PAGE_SIZE));
    pager.innerHTML=n>PAGE_SIZE?`<button class="btn" type="button" data-page="-1" ${page===0?'disabled':''}>‹ 이전</button><span class="muted">${page+1} / ${count} 페이지</span><button class="btn" type="button" data-page="1" ${page+1>=count?'disabled':''}>다음 ›</button>`:'';
    pager.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>{page=Math.max(0,Math.min(count-1,page+Number(b.dataset.page)));if(mode==='campuses')displayRows();else void reload();statusEl.scrollIntoView?.({block:'nearest'})}));
  }
  root.querySelector('#cutoff-search').addEventListener('input',e=>{cutoffSearch=e.target.value;page=0;clearTimeout(debounce);if(mode==='campuses')displayRows();else {request++;rows=null;statusEl.textContent='검색 중…';listEl.innerHTML='';pager.innerHTML='';debounce=setTimeout(()=>void reload(),450)}});
  if(mode==='campuses'){showCampusList();return;}
  root.querySelector('#cutoff-campus').addEventListener('change',e=>{campusFilter=e.target.value;page=0;clearTimeout(debounce);void reload()});
  root.querySelector('#cutoff-track').addEventListener('change',e=>{trackFilter=e.target.value;page=0;clearTimeout(debounce);void reload()});
  root.querySelector('#cutoff-disclosed').addEventListener('change',e=>{disclosedFilter=e.target.value;page=0;clearTimeout(debounce);void reload()});
  let request=0;
  async function reload(){
    const seq=++request;
    rows=null;statusEl.textContent='선택한 권역의 실제 결과를 불러오는 중…';listEl.innerHTML='';pager.innerHTML='';
    if(!alive())return;
    try{
      const data=await requestPrivatePage({round:resultRound,region:activeRegion,campus:campusFilter,track:trackFilter,disclosed:disclosedFilter,query:cutoffSearch.slice(0,120),page});
      if(!alive()||seq!==request)return;
      if(!Array.isArray(data.rows)||data.rows.length>PAGE_SIZE||!Number.isInteger(data.total)||!Number.isInteger(data.eligible)||data.page!==page)throw Error('자료 페이지 형식 확인 필요');
      if(page>0&&page*PAGE_SIZE>=data.total){page=0;void reload();return;}
      rows=data.rows;totalRows=data.total;eligibleRows=data.eligible;displayRows();
    }catch(err){if(alive()&&seq===request){if(err.code==='reauth_required'){archiveIndex=null;archiveIndexRequest=null;statusEl.textContent='자료 접근 시간이 만료됐어요.';listEl.innerHTML='<button class="btn" type="button" id="cutoff-reauth">비밀번호 다시 확인</button>';listEl.querySelector('#cutoff-reauth').addEventListener('click',reopenPrivateLogin);return;}statusEl.textContent='입결 상세 자료를 불러오지 못했어요.';listEl.innerHTML='<button class="btn" type="button" id="cutoff-retry">다시 시도</button>';listEl.querySelector('#cutoff-retry').addEventListener('click',()=>void reload())}}
  }
  await reload();
}
