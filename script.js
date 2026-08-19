let recentCache = [];
let bookmarksCache = [];

/* ================= WORD LISTS ================= */
const EXTRA_WORDS = ["apple","banana","cat","dog","house","car","water","music","happy","sad","angry","beautiful","fast","slow","strong","weak","bright","dark","love","hate","friend","family","school","work","travel","food","book","science","technology","computer","internet","language","culture","history","future","present","past","knowledge","wisdom","courage","fear","hope","dream","journey","adventure","mountain","ocean","forest","river","garden","weather","season","summer","winter","spring","autumn","morning","evening","night","light","shadow","silence","sound","color","shape","idea","thought","memory","story","poem","art","dance","song","game","sport","health","medicine","exercise","nature","animal","plant","planet","universe","gravity","energy","power","freedom","justice","peace","war","victory","defeat","success","failure","effort","patience","kindness","honesty","respect","trust","loyalty","gratitude","curiosity","creativity","imagination","logic","reason","emotion","passion","desire","ambition","goal","purpose","meaning","truth","beauty","balance","chaos","order","structure","system","pattern","design","function","process","method","strategy","solution","problem","challenge","opportunity","risk","reward","value","quality","quantity","measure","standard","level","degree","rate","speed","distance","direction","position","location","space","time","moment","instant","duration","period","era","century","decade","year","month","week","day","hour","minute","second"];
const ALL_SUGGEST_WORDS = [...new Set([...WORD_LIST, ...EXTRA_WORDS])];

/* ================= STORAGE ================= */
function getRecentLocal(){ try{ return JSON.parse(localStorage.getItem('diction_recent')||'[]'); }catch{ return []; } }
function getBookmarksLocal(){ try{ return JSON.parse(localStorage.getItem('diction_bookmarks')||'[]'); }catch{ return []; } }

// load saved data on startup
function initApp(){
  recentCache = getRecentLocal();
  bookmarksCache = getBookmarksLocal();
  refreshStats();
  renderRecent();
  loadWotd();
}
initApp();

/* ================= VIEW SWITCHING ================= */
const viewTitles = { dashboard:['Dashboard',''], search:['Search Result',''], bookmarks:['Bookmarks',''], history:['History',''], settings:['Settings',''] };
function switchView(name){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.getElementById('view-'+name).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active', b.dataset.view===name));
  document.getElementById('topbarTitle').firstChild.textContent = viewTitles[name][0];
  if(name==='bookmarks') renderBookmarks();
  if(name==='history') renderHistoryList();
  closeSidebar();
}
function openSidebar(){ document.getElementById('sidebar').classList.add('open'); document.getElementById('mobileOverlay').classList.add('show'); }
function closeSidebar(){ document.getElementById('sidebar').classList.remove('open'); document.getElementById('mobileOverlay').classList.remove('show'); }

/* ================= DARK MODE ================= */
let darkMode = false;
try{ darkMode = localStorage.getItem('diction_dark') === '1'; }catch{}
function applyDark(){
  document.body.classList.toggle('dark', darkMode);
  const t = document.getElementById('darkToggle');
  if(t) t.classList.toggle('on', darkMode);
}
function toggleDark(){
  darkMode = !darkMode;
  try{ localStorage.setItem('diction_dark', darkMode ? '1' : '0'); }catch{}
  applyDark();
}
applyDark();

/* ================= HISTORY ================= */
function getRecent(){ return recentCache; }
function saveRecent(word){
  recentCache = recentCache.filter(o=>o.word.toLowerCase()!==word.toLowerCase());
  recentCache.unshift({ word, ts: Date.now() });
  recentCache = recentCache.slice(0,25);
  try{ localStorage.setItem('diction_recent', JSON.stringify(recentCache)); }catch{}
}
function renderRecent(){
  const r = getRecent().slice(0,6);
  const bar = document.getElementById('recentBar');
  if(!r.length){ bar.innerHTML=''; refreshStats(); return; }
  bar.innerHTML = '<span class="recent-label">Recent:</span>' + r.map(o =>
    `<button class="recent-chip" onclick="searchWord('${o.word.replace(/'/g,"\\'")}')">${o.word}</button>`).join('');
  refreshStats();
}
function renderHistoryList(){
  const r = getRecent();
  const el = document.getElementById('historyList');
  if(!r.length){ el.innerHTML = '<div class="list-empty">No searches yet. Try looking up a word!</div>'; return; }
  el.innerHTML = r.map(o => `
    <div class="list-row">
      <div><div class="list-word" onclick="searchWord('${o.word.replace(/'/g,"\\'")}')">${o.word}</div><div class="list-meta">${new Date(o.ts).toLocaleString()}</div></div>
      <div class="list-actions"><button onclick="removeHistoryItem('${o.word.replace(/'/g,"\\'")}')" aria-label="Remove">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button></div>
    </div>`).join('');
}
function removeHistoryItem(word){
  recentCache = recentCache.filter(o=>o.word.toLowerCase()!==word.toLowerCase());
  renderRecent(); renderHistoryList();
  try{ localStorage.setItem('diction_recent', JSON.stringify(recentCache)); }catch{}
}
function clearHistory(){
  recentCache = [];
  renderRecent(); renderHistoryList();
  try{ localStorage.removeItem('diction_recent'); }catch{}
}

/* ================= BOOKMARKS ================= */
function getBookmarks(){ return bookmarksCache; }
function isBookmarked(word){ return bookmarksCache.some(w=>w.toLowerCase()===word.toLowerCase()); }
function toggleBookmark(word){
  let saved;
  if(isBookmarked(word)){
    bookmarksCache = bookmarksCache.filter(w=>w.toLowerCase()!==word.toLowerCase());
    saved = false;
  } else {
    bookmarksCache.unshift(word);
    saved = true;
  }
  try{ localStorage.setItem('diction_bookmarks', JSON.stringify(bookmarksCache)); }catch{}
  refreshStats();
  const btn = document.getElementById('bookmarkBtn');
  if(btn) btn.classList.toggle('saved', saved);
  if(document.getElementById('view-bookmarks').classList.contains('active')) renderBookmarks();
}
function renderBookmarks(){
  const b = getBookmarks();
  const el = document.getElementById('bookmarksList');
  if(!b.length){ el.innerHTML = '<div class="list-empty">No bookmarks yet. Save words from a search result to see them here.</div>'; return; }
  el.innerHTML = b.map(w => `
    <div class="list-row">
      <div class="list-word" onclick="searchWord('${w.replace(/'/g,"\\'")}')">${w}</div>
      <div class="list-actions"><button onclick="toggleBookmark('${w.replace(/'/g,"\\'")}')" aria-label="Remove bookmark">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button></div>
    </div>`).join('');
}
function clearBookmarks(){
  bookmarksCache = [];
  refreshStats(); renderBookmarks();
  try{ localStorage.removeItem('diction_bookmarks'); }catch{}
}

function refreshStats(){
  document.getElementById('statSearches').textContent = getRecent().length;
  document.getElementById('statBookmarks').textContent = getBookmarks().length;
  document.getElementById('statHistory').textContent = Math.min(getRecent().length,25);
}

/* ================= AUTOSUGGEST ================= */
const searchInput = document.getElementById('searchInput');
const suggestDropdown = document.getElementById('suggestDropdown');
let suggestIndex = -1;
let currentSuggestions = [];

function buildSuggestions(query){
  const q = query.toLowerCase();
  if(!q) return [];
  const bookmarks = getBookmarks();
  const recents = getRecent().map(o=>o.word);
  const pool = [...new Set([...bookmarks, ...recents, ...ALL_SUGGEST_WORDS])];
  return pool.filter(w => w.toLowerCase().startsWith(q)).slice(0,7);
}
function renderSuggestions(list, query){
  currentSuggestions = list;
  suggestIndex = -1;
  if(!list.length){ suggestDropdown.classList.remove('show'); suggestDropdown.innerHTML=''; return; }
  suggestDropdown.innerHTML = list.map(w => {
    const idx = w.toLowerCase().indexOf(query.toLowerCase());
    const before = w.slice(0, idx>=0?idx:0);
    const match = idx>=0 ? w.slice(idx, idx+query.length) : w;
    const after = idx>=0 ? w.slice(idx+query.length) : '';
    return `<div class="suggest-item" onclick="pickSuggestion('${w.replace(/'/g,"\\'")}')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
      <span>${before}<span class="match">${match}</span>${after}</span>
    </div>`;
  }).join('');
  suggestDropdown.classList.add('show');
}
function pickSuggestion(word){
  searchInput.value = word;
  suggestDropdown.classList.remove('show');
  searchWord(word);
}
searchInput.addEventListener('input', () => {
  const v = searchInput.value.trim();
  renderSuggestions(buildSuggestions(v), v);
});
searchInput.addEventListener('keydown', e => {
  const items = suggestDropdown.querySelectorAll('.suggest-item');
  if(e.key === 'ArrowDown' && items.length){
    e.preventDefault();
    suggestIndex = Math.min(suggestIndex+1, items.length-1);
    items.forEach((it,i)=>it.classList.toggle('active', i===suggestIndex));
  } else if(e.key === 'ArrowUp' && items.length){
    e.preventDefault();
    suggestIndex = Math.max(suggestIndex-1, 0);
    items.forEach((it,i)=>it.classList.toggle('active', i===suggestIndex));
  } else if(e.key === 'Enter'){
    if(suggestIndex >= 0 && currentSuggestions[suggestIndex]){
      pickSuggestion(currentSuggestions[suggestIndex]);
    } else {
      doSearch();
    }
  } else if(e.key === 'Escape'){
    suggestDropdown.classList.remove('show');
  }
});
document.addEventListener('click', e => {
  if(!e.target.closest('.search-wrapper')) suggestDropdown.classList.remove('show');
});

/* ================= AUDIO ================= */
let currentAudio = null;
function playAudio(url, btnId){
  if(currentAudio){ currentAudio.pause(); currentAudio = null; }
  const btn = document.getElementById(btnId);
  if(btn) btn.classList.add('playing');
  const a = new Audio(url);
  currentAudio = a;
  a.play().catch(()=>{});
  a.onended = () => { if(btn) btn.classList.remove('playing'); currentAudio=null; };
  a.onerror = () => { if(btn) btn.classList.remove('playing'); currentAudio=null; };
}
function audioBtn(url, id){
  if(!url) return '';
  return `<button class="audio-btn" id="${id}" onclick="playAudio('${url}','${id}')" aria-label="Play pronunciation">
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M8 5.14v14l11-7-11-7z"/></svg> Listen</button>`;
}

/* ================= FETCH HELPER (with retry) ================= */
// retry a few times if the API server errors out
async function fetchDictionary(word, signal){
  const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
  const maxAttempts = 3;
  let lastErr;
  for(let attempt = 1; attempt <= maxAttempts; attempt++){
    try{
      const res = await fetch(url, { signal });
      if(res.status >= 500){
        lastErr = new Error(`HTTP ${res.status}`);
        if(attempt < maxAttempts){ await new Promise(r=>setTimeout(r, 500*attempt)); continue; }
        throw lastErr;
      }
      return res;
    }catch(err){
      if(err?.name === 'AbortError') throw err;
      lastErr = err;
      if(attempt < maxAttempts){ await new Promise(r=>setTimeout(r, 500*attempt)); continue; }
      throw lastErr;
    }
  }
  throw lastErr;
}

/* ================= WORD OF THE DAY ================= */
function getTodayWord(){
  const now = new Date();
  const start = new Date(now.getFullYear(),0,0);
  const diff = now - start;
  const oneDay = 1000*60*60*24;
  const dayOfYear = Math.floor(diff/oneDay);
  return WORD_LIST[dayOfYear % WORD_LIST.length];
}
function formatDate(){ return new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'}); }

function renderWotd(data){
  const entry = data[0];
  const phonetic = entry.phonetics?.find(p=>p.text)?.text || entry.phonetic || '';
  const audioUrl = entry.phonetics?.find(p=>p.audio)?.audio || '';
  const meaning = entry.meanings?.[0] || {};
  const def = meaning.definitions?.[0] || {};
  const pos = meaning.partOfSpeech || '';
  const word = entry.word;
  document.getElementById('wotdContent').innerHTML = `
    <div class="wotd-card">
      <div>
        <div class="wotd-badge">Word of the Day · ${formatDate()}</div>
        <div class="wotd-word">${word}</div>
        ${phonetic ? `<div class="wotd-phonetic">${phonetic}</div>` : ''}
        ${pos ? `<span class="wotd-pos">${pos}</span>` : ''}
        <div class="wotd-definition">${def.definition || ''}</div>
      </div>
      <div class="wotd-right">
        ${audioUrl ? audioBtn(audioUrl,'wotd-audio') : ''}
        <button class="audio-btn" onclick="searchWord('${word}')">Full entry →</button>
      </div>
    </div>`;
}
async function loadWotd(){
  const word = getTodayWord();
  try{
    const res = await fetchDictionary(word);
    if(!res.ok) throw new Error();
    const data = await res.json();
    renderWotd(data);
  }catch{
    document.getElementById('wotdContent').innerHTML = `<div class="wotd-card"><div><div class="wotd-badge">Word of the Day</div><div class="settings-sub" style="color:rgba(255,255,255,0.85);">Could not load today's word — the dictionary service may be briefly unavailable. Try refreshing in a moment.</div></div></div>`;
  }
}

/* ================= SEARCH / RESULT RENDER ================= */
function renderResult(data){
  const entry = data[0];
  const word = entry.word;
  const phonetic = entry.phonetics?.find(p=>p.text)?.text || entry.phonetic || '';
  const audioUrl = entry.phonetics?.find(p=>p.audio)?.audio || '';
  const sources = entry.sourceUrls?.[0] || '';

  let allSyns=[], allAnts=[];
  entry.meanings?.forEach(m=>{
    m.definitions?.forEach(d=>{
      if(d.synonyms?.length) allSyns.push(...d.synonyms);
      if(d.antonyms?.length) allAnts.push(...d.antonyms);
    });
    if(m.synonyms?.length) allSyns.push(...m.synonyms);
    if(m.antonyms?.length) allAnts.push(...m.antonyms);
  });
  allSyns = [...new Set(allSyns)].slice(0,10);
  allAnts = [...new Set(allAnts)].slice(0,8);

  const meaningsHTML = entry.meanings?.map(m=>{
    const defs = m.definitions?.slice(0,5).map((d,i)=>`
      <div class="def-item">
        <div class="def-num">${i+1}</div>
        <div><div class="def-main">${d.definition}</div>${d.example ? `<div class="def-example">"${d.example}"</div>` : ''}</div>
      </div>`).join('') || '';
    return `<div class="meaning-block"><div class="meaning-header"><span class="meaning-pos">${m.partOfSpeech}</span></div><div class="meaning-body">${defs}</div></div>`;
  }).join('') || '';

  const synsHTML = allSyns.length ? `<div class="tags-section"><div class="tags-title">Synonyms</div><div class="tags-row">${allSyns.map(s=>`<button class="tag tag-syn" onclick="searchWord('${s.replace(/'/g,"\\'")}')">${s}</button>`).join('')}</div></div>` : '';
  const antsHTML = allAnts.length ? `<div class="tags-section"><div class="tags-title">Antonyms</div><div class="tags-row">${allAnts.map(a=>`<button class="tag tag-ant" onclick="searchWord('${a.replace(/'/g,"\\'")}')">${a}</button>`).join('')}</div></div>` : '';
  const sourceHTML = sources ? `<a href="${sources}" target="_blank" class="source-link">View on Wiktionary <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px;"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg></a>` : '';
  const saved = isBookmarked(word);

  document.getElementById('resultContent').innerHTML = `
    <div class="result-header">
      <div><div class="result-word">${word}</div>${phonetic ? `<div class="result-phonetic">${phonetic}</div>` : ''}</div>
      <div class="result-actions">
        ${audioUrl ? audioBtn(audioUrl,'result-audio') : ''}
        <button class="bookmark-btn ${saved?'saved':''}" id="bookmarkBtn" onclick="toggleBookmark('${word.replace(/'/g,"\\'")}')" aria-label="Bookmark word">
          <svg viewBox="0 0 24 24" fill="${saved?'currentColor':'none'}" stroke="currentColor" stroke-width="2"><path d="M19 21 12 16.5 5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
        </button>
      </div>
    </div>
    <div class="meanings-list">${meaningsHTML}</div>
    ${synsHTML}${antsHTML}${sourceHTML}`;
}
function renderError(word, reason, serverIssue){
  const title = serverIssue ? `Dictionary service is briefly unavailable` : `No results for "${word}"`;
  const sub = serverIssue
    ? `This isn't a spelling issue — the dictionary API is temporarily down or overloaded. Please try again in a moment.`
    : `Check the spelling, or try a different word.`;
  const detail = reason ? `<div class="settings-sub" style="margin-top:6px;opacity:0.7;">Details: ${reason}</div>` : '';
  const retryBtn = serverIssue ? `<button class="audio-btn" style="margin-top:10px;" onclick="searchWord('${word.replace(/'/g,"\\'")}')">Try again</button>` : '';
  document.getElementById('resultContent').innerHTML = `
    <div class="state-box"><span class="state-icon"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg></span><div class="state-title">${title}</div><div class="settings-sub">${sub}</div>${detail}${retryBtn}</div>`;
}
async function searchWord(word){
  word = word.trim().toLowerCase();
  if(!word) return;
  searchInput.value = word;
  suggestDropdown.classList.remove('show');
  switchView('search');
  document.getElementById('resultContent').innerHTML = '<div class="loader"></div>';
  saveRecent(word);
  renderRecent();
  const controller = new AbortController();
  const timeoutId = setTimeout(()=>controller.abort(), 10000);
  try{
    const res = await fetchDictionary(word, controller.signal);
    if(res.status === 404){ renderError(word, null, false); return; }
    if(!res.ok){ renderError(word, `HTTP ${res.status}`, true); return; }
    const data = await res.json();
    if(!Array.isArray(data) || !data.length){ renderError(word, 'empty response', false); return; }
    renderResult(data);
  }catch(err){
    console.error('Diction search failed:', err);
    const timedOut = err?.name === 'AbortError';
    renderError(word, timedOut ? 'request timed out' : (err?.message || 'network error'), true);
  }finally{
    clearTimeout(timeoutId);
  }
}
function doSearch(){
  const v = searchInput.value.trim();
  if(v) searchWord(v);
}
