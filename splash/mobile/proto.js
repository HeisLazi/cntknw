(async () => {
const artSearch=document.getElementById('searchOpen').cloneNode(true)
artSearch.id='artSearch';artSearch.setAttribute('aria-label','Search gallery')
artSearch.onclick=()=>document.getElementById('artFrame')?.contentWindow.toggleFind?.()
document.getElementById('passageBtn').before(artSearch)
const res = await fetch('data.json');
const DATA = await res.json();
// Inject exact mark wordmark font
const st = document.createElement('style');
st.textContent = DATA.markRule;
document.head.append(st);

const libraryKey='cntknw.library.shelves.1'
const imports=JSON.parse(localStorage.getItem(libraryKey)||'{}').files||[]
const books = [...imports.filter(f=>!f.removed).reverse().map(f=>({id:f.id,title:f.name,author:f.size>=48*1024*1024&&/^(CBR|CBZ|ZIP)$/i.test(f.format)?'Comic · '+Math.ceil(f.size/1048576)+' MB':'On this device',genre:'Imported',tags:[f.format||(f.pdf?'PDF':'TXT')],places:[],local:true,imported:f})),...DATA.books];
const byId = new Map(books.map(b => [b.id, b]));
const audioSet = new Set(DATA.audioIds);
const params = new URLSearchParams(location.search);

const LS_KEY = 'cntknw.proto.p1.v1';
const state = Object.assign({
  trigger: params.get('trigger') === 'menu' ? 'menu' : 'portal',
  space: 'library',
  section: 'archive',
  view: 'collections',
  fav: [],
  recentReads: [], // populated only when user taps Read now — no fake data!
  recentSearches: [],
  shelves: [], // user-created shelves
  shelfOrder: null,
  progress: {}, // id -> pct
  filters: { fav: false, audio: false, genre: '', tag: '', date: '', sort: '' },
  era: null,
  place: ''
}, JSON.parse(localStorage.getItem(LS_KEY) || '{}'));
if(state.space==='study')state.space='library';
if(['gallery','library'].includes(params.get('space')))state.space=params.get('space');
if (params.get('trigger')) state.trigger = params.get('trigger') === 'menu' ? 'menu' : 'portal';

// Desktop indexes rows, mobile uses book identifiers. Share one source of truth.
const desktopIds=[...DATA.books.map(b=>b.id),...imports.map(b=>b.id)]
const readStore=()=>JSON.parse(localStorage.getItem('open-lib-v1')||'{"fav":[],"pos":{}}')
const readLib=()=>JSON.parse(localStorage.getItem(libraryKey)||'{"files":[],"shelves":[],"active":0,"sources":true}')
const desktop=readStore(),library=readLib()
const asIds=list=>(list||[]).map(i=>desktopIds[i]).filter(id=>byId.has(id))
const united=(a,b)=>[...new Set([...a,...b])]
if(!state.sharedLibrary){
 state.fav=united(state.fav,asIds(desktop.fav))
 state.recentReads=united(state.recentReads,asIds(desktop.recent)).slice(0,10)
 for(const sh of library.shelves){
  const existing=state.shelves.find(x=>x.name===sh.name)
  if(existing)existing.ids=united(existing.ids,sh.ids)
  else state.shelves.push({...sh,id:sh.id||'shared'+state.shelves.length})
 }
 state.sharedLibrary=true
}else{
 state.fav=asIds(desktop.fav)
 state.recentReads=asIds(desktop.recent)
 state.shelves=library.shelves.map((sh,i)=>({...sh,id:sh.id||'shared'+i}))
}
const wholeProgress=pos=>pos>0&&pos<.01?0.5:Math.round(pos*100)
const progressLabel=pct=>pct===0.5?'<1%':(pct||0)+'%'
for(const [id,pos] of Object.entries(desktop.pos||{}))state.progress[id]=wholeProgress(pos)
let lastLists=''
function persist(){
 try{
  const lists=JSON.stringify([state.fav,state.recentReads,state.shelves])
  if(lists!==lastLists){
   const current=readStore(),lib=readLib()
   const indexes=ids=>ids.map(id=>desktopIds.indexOf(id)).filter(i=>i>=0)
   current.fav=indexes(state.fav);current.recent=indexes(state.recentReads)
   lib.shelves=state.shelves
   localStorage.setItem('open-lib-v1',JSON.stringify(current))
   localStorage.setItem(libraryKey,JSON.stringify(lib))
   lastLists=lists
  }
  localStorage.setItem(LS_KEY,JSON.stringify(state))
 }catch{}
}
persist()
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

let allLimit = 40;
let activeSheet = null;
let savedScrollY = 0;

const portalAssets = {
  gallery: { poster: '/dist/assets/f2eb9624ac61c8466720.jpeg', src: '/dist/assets/c85310792007ce71fc53.mp4' },
  library: { poster: '/dist/assets/39dff1542e5e82fafb71.jpeg', src: '/dist/assets/e9b4abe3e219d87cb5d5.mp4' },
  study:   { poster: '/dist/assets/29d8a4b19d3dea1a4447.jpeg', src: '/dist/assets/8499d3a702686424b4da.mp4' }
};

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { el.hidden = true; }, 2200);
}

function makeCover(b, eager = false) {
  const div = document.createElement('div');
  div.className = 'cover';if(b.local)div.dataset.author=''
  if (b.genre) div.dataset.genre = b.genre;
  const img = document.createElement('img');
  img.alt = '';
  img.dataset.jacket = String(b.id);
  img.loading = eager ? 'eager' : 'lazy';
  const span = document.createElement('span');
  span.textContent = b.title;
  const em = document.createElement('i');
  em.textContent = b.author;
  div.append(img, span, em);
  return div;
}

function paintCoversIn(root) {
  if (!window.bookJackets) return;
  root.querySelectorAll('img[data-jacket]').forEach(img => {
    window.bookJackets.paint(img, Number(img.dataset.jacket), false);
  });
}

function syncHeader() {
  document.body.dataset.trigger = state.trigger;
  document.body.dataset.space = state.space;
  document.body.dataset.section = state.section;
  document.body.dataset.view = state.view;

  const pv = $('portalVideo');
  const asset = portalAssets[state.space];
  if (pv.getAttribute('src') !== asset.src) {
    pv.poster = asset.poster;
    pv.src = asset.src;
    pv.load();
  }
  if (state.trigger === 'portal' && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    pv.play().catch(() => {});
  } else {
    pv.pause();
  }

  document.querySelectorAll('.libNav > button[data-sec]').forEach(b => {
    b.classList.toggle('on', b.dataset.sec === state.section);
  });
  document.querySelectorAll('.viewTabs button').forEach(b => {
    const on = b.dataset.view === state.view;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  });

  const isLib = state.space === 'library';
  $('collectionsPane').hidden = !(isLib && state.section === 'archive' && state.view === 'collections');
  $('allPane').hidden = !(isLib && state.section === 'archive' && state.view === 'all');
  $('deskPane').hidden = !(isLib && state.section === 'desk');
  $('dictPane').hidden = !(isLib && state.section === 'dictionary');
  if(state.space==='gallery'&&!$('artFrame')){
    const frame=document.createElement('iframe')
    frame.id='artFrame';frame.title='Gallery';frame.src='/art-grid.html'+(location.hash==='#study'?'?preview=study':'')
    $('galleryPreview').replaceChildren(frame)
  }
  $('galleryPreview').hidden = state.space !== 'gallery';

  const f = state.filters;
  const hasFilter = f.fav || f.audio || f.genre || f.tag || f.date || f.sort;
  $('filterDot').hidden = !hasFilter;
  $('activeFilters').hidden = !(isLib && state.section === 'archive' && hasFilter);
  if (hasFilter) {
    const bits = [];
    if (f.fav) bits.push('Favourites');
    if (f.audio) bits.push('Audiobooks');
    if (f.genre) bits.push(f.genre);
    if (f.tag) bits.push(f.tag);
    if (f.date === 'known') bits.push('Dated');
    if (f.date === 'unknown') bits.push('Undated');
    if (f.sort) bits.push(({ asc: 'Oldest first', desc: 'Newest first', title: 'Title A–Z', author: 'Author A–Z' })[f.sort]);
    $('activeFilters').innerHTML = bits.map(x => `<span>${esc(x)}</span>`).join(' · ') + ' <button type="button" id="inlineClear">Clear</button>';
    $('inlineClear').onclick = () => {
      state.filters = { fav: false, audio: false, genre: '', tag: '', date: '', sort: '' };
      persist(); syncFiltersUI(); renderArchive();
    };
  }
}

function getFilteredBooks(base = books) {
  const f = state.filters;
  const favSet = new Set(state.fav);
  let out = base.filter(b => {
    if (f.fav && !favSet.has(b.id)) return false;
    if (f.audio && !audioSet.has(b.id)) return false;
    if (f.genre && b.genre !== f.genre) return false;
    if (f.tag && !b.tags.includes(f.tag)) return false;
    if (f.date === 'known' && b.year == null) return false;
    if (f.date === 'unknown' && b.year != null) return false;
    return true;
  });
  if (f.sort === 'title') out = [...out].sort((a, b) => a.title.localeCompare(b.title));
  if (f.sort === 'author') out = [...out].sort((a, b) => a.author.localeCompare(b.author));
  if (f.sort === 'asc') out = [...out].sort((a, b) => (a.year ?? 99999) - (b.year ?? 99999));
  if (f.sort === 'desc') out = [...out].sort((a, b) => (b.year ?? -99999) - (a.year ?? -99999));
  return out;
}

function buildShelves() {
  const shelves = [];
  const local=books.filter(b=>b.imported).map(b=>b.id)
  if(local.length)shelves.push({key:'imports',title:'On this device',ids:local})
  if (state.recentReads.length) {
    shelves.push({ key: 'continue', title: 'Continue Reading', ids: state.recentReads.filter(id => byId.has(id)), dynamic: true });
  }
  state.shelves.forEach(sh => {
    shelves.push({ key: 'u:' + sh.id, title: sh.name, ids: sh.ids.filter(id => byId.has(id)), user: sh });
  });
  shelves.push(
    { key: 'lazi', title: 'Lazi’s List', ids: DATA.lazi },
    { key: 'sacred', title: 'Sacred texts', ids: DATA.themed.sacred },
    { key: 'philosophy', title: 'Philosophy', ids: DATA.themed.philosophy },
    { key: 'africa', title: 'Africa & the diaspora', ids: DATA.themed.africa },
    { key: 'pg', title: 'Project Gutenberg', ids: DATA.books.map(b => b.id), limit: 18 }
  );
  if (state.shelfOrder?.length) {
    const rank = k => { const i = state.shelfOrder.indexOf(k); return i < 0 ? 999 : i; };
    const pinned = shelves.filter(s => s.dynamic);
    const rest = shelves.filter(s => !s.dynamic).sort((a, b) => rank(a.key) - rank(b.key));
    return [...pinned, ...rest];
  }
  return shelves;
}

function renderCollections() {
  const root = $('collectionsPane');
  const prevScroll = new Map([...root.querySelectorAll('.shelfRun')].map(n => [n.dataset.shelf, n.scrollLeft]));
  root.replaceChildren();
  const hasFilter = Object.values(state.filters).some(Boolean);
  for (const sh of buildShelves()) {
    let items = sh.ids.map(id => byId.get(id)).filter(Boolean);
    if (hasFilter && !sh.dynamic) items = getFilteredBooks(items);
    if (hasFilter && !items.length) continue;

    const block = document.createElement('div');
    block.className = 'shelfBlock';
    const head = document.createElement('div');
    head.className = 'shelfHead';
    const title = document.createElement('button');
    title.type = 'button';
    title.className = 'shelfTitle';
    title.textContent = sh.title;
    const count = document.createElement('span');
    count.className = 'shelfCount';
    count.textContent = items.length.toLocaleString();
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'shelfMore';
    more.textContent = 'View all →';
    const openAll = () => {
      state.view = 'all';
      allLimit = 40;
      if (sh.key === 'sacred') state.filters.genre = '';
      if (sh.key === 'philosophy') state.filters.genre = 'Philosophy';
      syncFiltersUI(); syncHeader(); renderAllBooks(sh.key === 'pg' ? DATA.books : items);
      window.scrollTo(0, 0);
    };
    title.onclick = openAll;
    more.onclick = openAll;
    head.append(title, count, more);
    block.append(head);

    if (!items.length) {
      const p = document.createElement('div');
      p.className = 'shelfEmptyNote';
      p.textContent = sh.user ? 'Empty shelf — open a book and choose Manage shelves.' : 'No matches in this shelf.';
      block.append(p);
      root.append(block);
      continue;
    }

    const run = document.createElement('div');
    run.className = 'shelfRun';
    run.dataset.shelf = sh.key;
    const slice = sh.limit ? items.slice(0, sh.limit) : items;
    slice.forEach((b, idx) => {
      const item = document.createElement('div');
      item.className = 'shelfItem';
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'bookCard';
      card.setAttribute('aria-label', `${b.title} by ${b.author}`);
      card.append(makeCover(b, idx < 3 && sh.key === 'lazi'));
      if(sh.key==='continue'){
        card.setAttribute('aria-label','Continue reading '+b.title+' · '+progressLabel(state.progress[b.id]))
        card.onclick=()=>markRead(b)
      }else card.onclick = () => openBookSheet(b);

      // Subtle progress hairline for Continue Reading only
      if (sh.dynamic && state.progress[b.id]) {
        const bar = document.createElement('div');
        bar.className = 'progRule';
        bar.innerHTML = `<i style="width:${state.progress[b.id]}%"></i>`;
        card.append(bar);
      }

      // Quiet metadata bar BELOW cover — zero overlap over title/author art!
      const meta = document.createElement('div');
      meta.className = 'shelfMeta';
      const prog = document.createElement('span');
      prog.className = 'shelfProg';
      prog.textContent = sh.dynamic ? progressLabel(state.progress[b.id]) : (audioSet.has(b.id) ? 'Audio' : '');
      const dots = document.createElement('button');
      dots.type = 'button';
      dots.className = 'shelfMoreDots';
      dots.setAttribute('aria-label', `Manage shelves for ${b.title}`);
      dots.innerHTML = '<svg width="22" height="6" viewBox="0 0 22 6" fill="currentColor" aria-hidden="true"><circle cx="3" cy="3" r="2"/><circle cx="11" cy="3" r="2"/><circle cx="19" cy="3" r="2"/></svg>';
      dots.onclick = e => { e.stopPropagation(); openShelfSheet(b); };
      meta.append(prog, dots);

      item.append(card, meta);
      run.append(item);
    });
    block.append(run);
    root.append(block);
    paintCoversIn(run);
    if (prevScroll.has(sh.key)) run.scrollLeft = prevScroll.get(sh.key);
  }
}

let customAllSubset = null;
function renderAllBooks(subset = null) {
  customAllSubset = subset;
  const list = getFilteredBooks(subset || books);
  const grid = $('bookGrid');
  grid.replaceChildren();
  const shown = list.slice(0, allLimit);
  if (!shown.length) {
    grid.innerHTML = '<div class="emptyQuiet" style="grid-column:1/-1">No matching books. Adjust or reset filters.</div>';
    $('loadMore').hidden = true;
    return;
  }
  shown.forEach((b, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bookCard gridCard';
    btn.append(makeCover(b, i < 6));
    const t = document.createElement('span');
    t.className = 'cardTitle';
    t.textContent = b.title;
    const a = document.createElement('span');
    a.className = 'cardAuthor';
    a.textContent = b.year ? `${b.author} · ${b.year}` : b.author;
    btn.append(t, a);
    btn.onclick = () => openBookSheet(b);
    grid.append(btn);
  });
  paintCoversIn(grid);
  const rem = list.length - shown.length;
  $('loadMore').hidden = rem <= 0;
  if (rem > 0) {
    $('loadMore').textContent = `Show more (${rem.toLocaleString()} remaining)`;
    $('loadMore').onclick = () => { allLimit += 40; renderAllBooks(customAllSubset); };
  }
}

function renderDesk(){
 const pane=$('deskPane'),recent=state.recentReads.map(i=>byId.get(i)).filter(Boolean),hero=recent[0]||byId.get(DATA.lazi[0])
 const pct=state.progress[hero.id]||0
 pane.innerHTML='<section class="readingHero"><div class="deskKicker">'+(recent.length?'Currently reading':'From Lazi’s List')+'</div><button class="frontBook" aria-label="Book details"></button><h2>'+esc(hero.title)+'</h2><div class="signature">'+esc(hero.author)+'</div><div class="deskButtons"><button id="deskRead">'+(recent.length?'Continue reading':'Read now')+'　→</button><button id="deskAudio" aria-label="Listen to book"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 17v-5a9 9 0 0 1 18 0v5M3 13h4v7H5a2 2 0 0 1-2-2zM21 13h-4v7h2a2 2 0 0 0 2-2z"/></svg></button></div></section>'
 const front=pane.querySelector('.frontBook')
 front.append(makeCover(hero,true));front.onclick=()=>openBookSheet(hero)
 $('deskRead').onclick=()=>markRead(hero)
 if(hero.imported?.visual&&!hero.imported.pdf)$('deskAudio').remove()
 else $('deskAudio').onclick=()=>markRead(hero,true)
 const heroPane=front.parentElement
 if(pct>0)heroPane.querySelector('.signature').append('  ·  '+progressLabel(pct))
 function rail(label,items){
 if(!items.length)return
 const section=document.createElement('section')
 section.className='deskStrip'
 section.innerHTML='<h3>'+label+'</h3><div></div>'
 for(const b of items){
 const btn=document.createElement('button');btn.setAttribute('aria-label',b.title+' by '+b.author)
 btn.append(makeCover(b));btn.onclick=()=>openBookSheet(b);section.lastChild.append(btn)
 }
 pane.append(section)
 }
 rail('Recently read',recent.slice(1))
 rail('Favourites',state.fav.map(i=>byId.get(i)).filter(Boolean))
 if(!state.fav.length&&recent.length<2)rail('From the same shelf',DATA.lazi.map(i=>byId.get(i)).filter(b=>b&&b!==hero))
 paintCoversIn(pane)
 const img=front.querySelector('img')
 function glow(){if(img.naturalWidth)heroPane.style.setProperty('--art','url("'+img.src+'")')}
 img.addEventListener('load',glow);glow()
}

function renderArchive() {
  if (state.view === 'collections') renderCollections();
  else renderAllBooks(customAllSubset);
}

function markRead(b,listen=false,textOnly=false){
 if(!b.local){window.open('https://www.gutenberg.org/ebooks/'+b.id,'_blank','noopener');return}
 closeSheets()
 if(b.imported?.visual&&!b.imported.pdf){
  pageReader(b.imported).then(dialog=>{
   state.recentReads=[b.id,...state.recentReads.filter(i=>i!==b.id)].slice(0,10);persist()
   dialog.addEventListener('pagechange',()=>{state.progress[b.id]=dialog.progress;persist()})
   dialog.addEventListener('close',()=>{
    if(dialog.progress)state.progress[b.id]=dialog.progress
    persist()
    if(state.section==='desk')renderDesk()
   },{once:true})
  }).catch(e=>toast(e.message))
  return
 }
 const frame=document.createElement('iframe')
 frame.allowFullscreen=true;frame.id='readerLayer';frame.title=b.title;frame.src='/study-reader.html?book='+b.id+(listen||textOnly?'&textOnly=1':'')
 const old=document.body.style.overflow
 document.body.style.overflow='hidden'
 frame.onload=()=>{
 const doc=frame.contentDocument
 const css=doc.createElement('link');css.rel='stylesheet';css.href='/mobile-reader.css';doc.head.append(css)
 const script=doc.createElement('script');script.src='/mobile-reader.js';script.dataset.listen=String(listen);doc.body.append(script)
 function leave(){
 const pos=JSON.parse(localStorage.getItem('open-lib-v1')||'{}').pos?.[b.id]
 if(pos!=null){
 state.progress[b.id]=wholeProgress(pos)
 state.recentReads=[b.id,...state.recentReads.filter(i=>i!==b.id)].slice(0,10);persist()
 }
 frame.remove();document.body.style.overflow=old
 if(state.section==='desk')renderDesk()
 else if(state.section==='archive')renderArchive()
 }
 doc.querySelector('#folio').addEventListener('close',leave,{once:true})
 }
 document.body.append(frame)
}

// Sheets & swipe-down dismiss
function openSheet(id) {
  closeSheets(false);
  activeSheet = $(id);
  $('sheetScrim').hidden = false;
  activeSheet.hidden = false;
  activeSheet.style.transform = '';
  document.body.style.overflow = 'hidden';
}
function closeSheets(restore = true) {
  ['bookSheet', 'filterSheet', 'shelfSheet', 'infoSheet'].forEach(id => {
    const el = $(id); el.hidden = true; el.style.transform = '';
  });
  $('sheetScrim').hidden = true;
  activeSheet = null;
  if (restore && $('passageOverlay').hidden) document.body.style.overflow = '';
}
$('sheetScrim').onclick = () => closeSheets();

document.querySelectorAll('.grabber').forEach(g => {
  let startY = 0, dy = 0, tracking = false;
  const sheet = () => $(g.dataset.dismiss);
  g.addEventListener('pointerdown', e => {
    startY = e.clientY; dy = 0; tracking = true;
    g.setPointerCapture(e.pointerId);
    sheet().style.transition = 'none';
  });
  g.addEventListener('pointermove', e => {
    if (!tracking) return;
    dy = Math.max(0, e.clientY - startY);
    sheet().style.transform = `translateY(${dy}px)`;
  });
  const end = () => {
    if (!tracking) return; tracking = false;
    const s = sheet();
    s.style.transition = '';
    if (dy > 85) closeSheets();
    else s.style.transform = '';
  };
  g.addEventListener('pointerup', end);
  g.addEventListener('pointercancel', end);
});

function openBookSheet(b) {
  const isFav = state.fav.includes(b.id);
  const pct = state.progress[b.id] || 0;
  const hasAudio = audioSet.has(b.id);
  const related = books.filter(x => x.id !== b.id && (x.genre === b.genre || x.tags.some(t => b.tags.includes(t)))).slice(0, 3);
  const body = $('bookSheetBody');body.scrollTop=0;
  body.innerHTML = `
    <div class="bdTop" id="bdTop">
      <div>
        <div class="bdMeta">${esc(b.genre || 'Archive')}${b.year ? ' · ' + b.year : ''}${b.places[0] ? ' · ' + esc(b.places[0]) : ''}</div>
        <h2>${esc(b.title)}</h2>
        <div class="bdAuthor">${esc(b.author)}</div>
        ${hasAudio && b.duration ? `<div class="bdMeta">Full audiobook · ${esc(b.duration)}</div>` : ''}
        ${b.tags.length ? `<div class="bdTags">${b.tags.slice(0, 4).map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
      </div>
    </div>
    <button type="button" class="primaryBtn" id="bsRead">${state.recentReads.includes(b.id)||pct ? `Continue reading · ${esc(progressLabel(pct))}` : 'Read now'}</button>
    <div class="secondaryLinks">
      <button type="button" id="bsFav">${isFav ? 'Saved' : 'Save'}<span>${isFav ? 'Remove' : 'Add'}</span></button>
      <button type="button" id="bsListen">${hasAudio ? 'Listen' : 'Read aloud'}<span>${hasAudio ? 'LibriVox' : 'Device'}</span></button>
      <button type="button" id="bsCover">Change cover</button>
      <button type="button" id="bsShelves">Manage shelves<span>⋯</span></button>
      <button type="button" id="bsDownload">Download from Project Gutenberg<span>→</span></button>
      <button type="button" id="bsClose">Close<span>×</span></button>
    </div>
    ${related.length ? `<div class="bdConnected"><h3>Connected works</h3>${related.map(r => `<button type="button" class="connRow" data-rid="${r.id}"><div><strong>${esc(r.title)}</strong><small>${esc(r.author)}</small></div><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg></button>`).join('')}</div>` : ''}
  `;
  $('bdTop').prepend(makeCover(b, true));
  paintCoversIn(body);
  $('bsRead').onclick = () => markRead(b);
  $('bsFav').onclick = () => {
    state.fav = isFav ? state.fav.filter(x => x !== b.id) : [b.id, ...state.fav];
    persist(); openBookSheet(b); renderArchive();
    toast(isFav ? 'Removed from Favourites' : 'Saved to Favourites');
  };
  $('bsListen').onclick = () => markRead(b,true);
  $('bsCover').onclick = () => bookJackets.choose(b.id,b.title,false,()=>{
    renderArchive(); if(state.section==='desk')renderDesk();openBookSheet(b)
  },b.local?'':b.author,b.genre);
  $('bsShelves').onclick = () => openShelfSheet(b);
  $('bsDownload').onclick = () => location.assign('https://www.gutenberg.org/ebooks/'+b.id);
  if(b.imported){
   if(b.imported.visual){
    $('bsListen').remove()
   }
   const down=$('bsDownload')
   if(b.imported.pdf){down.textContent='Text view';down.onclick=()=>markRead(b,false,true)}
   else down.remove()
  }
  $('bsClose').onclick = () => closeSheets();
  body.querySelectorAll('[data-rid]').forEach(btn => {
    btn.onclick = () => openBookSheet(byId.get(Number(btn.dataset.rid)));
  });
  openSheet('bookSheet');
}

function openShelfSheet(b) {
  const body = $('shelfSheetBody');
  const rows = state.shelves.map(sh => {
    const has = sh.ids.includes(b.id);
    return `<button type="button" class="toggleItem" data-sid="${sh.id}" aria-pressed="${has}"><span>${esc(sh.name)}</span><i></i></button>`;
  }).join('') || '<div class="emptyQuiet" style="padding:8px 0 14px">No personal shelves yet.</div>';
  body.innerHTML = `<div class="sheetTitle">Shelves</div><div class="bdMeta" style="margin:-10px 0 12px">${esc(b.title)}</div><div class="toggleRow">${rows}</div><div class="sheetActions"><button type="button" class="actionRow" id="ssCreate"><span>Create new shelf</span><span>＋</span></button></div>`;
  body.querySelectorAll('[data-sid]').forEach(btn => {
    btn.onclick = () => {
      const sh = state.shelves.find(s => s.id === btn.dataset.sid);
      const has = sh.ids.includes(b.id);
      sh.ids = has ? sh.ids.filter(x => x !== b.id) : [b.id, ...sh.ids];
      persist(); openShelfSheet(b); renderCollections();
    };
  });
  $('ssCreate').onclick = () => {
    const name = prompt('Shelf name');
    if (name && name.trim()) {
      state.shelves.push({ id: 's' + Date.now(), name: name.trim(), ids: [b.id] });
      persist(); openShelfSheet(b); renderCollections();
      toast(`Added to “${name.trim()}”`);
    }
  };
  openSheet('shelfSheet');
}

// Filters sheet population
function populateFilters() {
  const genres = [...new Set(books.map(b => b.genre).filter(Boolean))].sort();
  const tags = [...new Set(books.flatMap(b => b.tags))].sort();
  $('selGenre').innerHTML = '<option value="">All genres</option>' + genres.map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join('');
  $('selTag').innerHTML = '<option value="">All tags</option>' + tags.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
}
function syncFiltersUI() {
  const f = state.filters;
  $('togFav').setAttribute('aria-pressed', String(f.fav));
  $('togAudio').setAttribute('aria-pressed', String(f.audio));
  $('selGenre').value = f.genre;
  $('selTag').value = f.tag;
  $('selDate').value = f.date;
  $('selSort').value = f.sort;
}
$('filterOpen').onclick = () => { syncFiltersUI(); openSheet('filterSheet'); };
$('togFav').onclick = () => { state.filters.fav = !state.filters.fav; persist(); syncFiltersUI(); syncHeader(); renderArchive(); };
$('togAudio').onclick = () => { state.filters.audio = !state.filters.audio; persist(); syncFiltersUI(); syncHeader(); renderArchive(); };
['selGenre', 'selTag', 'selDate', 'selSort'].forEach((id, idx) => {
  const key = ['genre', 'tag', 'date', 'sort'][idx];
  $(id).onchange = e => { state.filters[key] = e.target.value; allLimit = 40; persist(); syncHeader(); renderArchive(); };
});
$('resetFilters').onclick = () => {
  state.filters = { fav: false, audio: false, genre: '', tag: '', date: '', sort: '' };
  persist(); syncFiltersUI(); syncHeader(); renderArchive();
};
$('newShelfBtn').onclick = () => {
  const name = prompt('Shelf name');
  if (name && name.trim()) {
    state.shelves.push({ id: 's' + Date.now(), name: name.trim(), ids: [] });
    persist(); closeSheets(); state.view = 'collections'; syncHeader(); renderCollections();
    toast(`Created “${name.trim()}”`);
  }
};
function addBooks(){
 const button=$('addBookBtn')
 pickBooks(button,items=>{
 const lib=readLib()
 lib.files.push(...items);localStorage.setItem(libraryKey,JSON.stringify(lib))
 state.view='all';state.section='archive';state.filters={fav:false,audio:false,genre:'',tag:'',date:'',sort:''};persist();location.reload()
 })
}
$('quickImport').onclick=$('addBookBtn').onclick=addBooks
new MutationObserver(()=>{
 $('quickImport').disabled=$('addBookBtn').disabled
 $('quickImport').textContent=$('addBookBtn').disabled?'Adding…':'+ Add'
}).observe($('addBookBtn'),{attributes:true,attributeFilter:['disabled']})
$('applyFilters').onclick = () => closeSheets();
function openHelp() {
  $('infoSheetBody').innerHTML = `<div class="sheetTitle">Library</div><p style="color:#c9bba3;font-size:15px;line-height:1.55">Open the menu at the top right to switch between Gallery, Library and Study. Search for books by title, author, topic, year or place. To add your own books or change covers, open the full Library from Filters.</p><div class="sheetFoot"><button type="button" class="primaryBtn" id="helpDone">Close</button></div>`;
  if(state.space==='gallery'){
    const help=$('infoSheetBody')
    help.querySelector('.sheetTitle').textContent='Gallery'
    help.querySelector('p').textContent='Tap an artwork to open it. Pinch to zoom or swipe to see the next piece. To save a detail, tap Study, choose Circle or Rectangle, then drag over the artwork. Add your selection to Journal or Board.'
  }
  $('helpDone').onclick = () => closeSheets();
  openSheet('infoSheet');
}
$('sheetHelpBtn').onclick = openHelp;
function refreshTone(){
 const tone=localStorage.getItem('cntknw.workspace.theme')||'dark'
 document.documentElement.dataset.ui=tone
 document.querySelectorAll('.tones button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tone===tone)))
}
document.querySelector('.tones').onclick=e=>{
 if(!e.target.dataset.tone)return
 localStorage.setItem('cntknw.workspace.theme',e.target.dataset.tone)
 refreshTone()
}
refreshTone()
window.addEventListener('storage',e=>{if(e.key==='cntknw.workspace.theme')refreshTone()})
$('pHelp').onclick = () => { closePassage(); openHelp(); };

// Passage Full-Screen Navigation Overlay
function openPassage() {
  savedScrollY = window.scrollY;
  const ov = $('passageOverlay');
  ov.hidden = false;
  $('passageBtn').setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
  ov.querySelectorAll('.pCard').forEach(c => {
    const active = c.dataset.space === state.space;
    c.classList.toggle('current', active);
    c.setAttribute('aria-current', active ? 'page' : 'false');
    const v = c.querySelector('video');
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) v.play().catch(() => {});
  });
}
function closePassage() {
  const ov = $('passageOverlay');
  if (ov.hidden) return;
  ov.hidden = true;
  $('passageBtn').setAttribute('aria-expanded', 'false');
  ov.querySelectorAll('video').forEach(v => v.pause());
  if (!activeSheet && $('searchPanel').hidden) document.body.style.overflow = '';
  requestAnimationFrame(() => window.scrollTo(0, savedScrollY));
}
$('passageBtn').onclick = openPassage;
$('pClose').onclick = closePassage;
$('pBackdrop').onclick = closePassage;
$('passageOverlay').querySelectorAll('.pCard').forEach(c => {
  c.onclick = () => {
    if(c.dataset.space==='study'){closePassage();location.assign(matchMedia('(max-width:760px),(hover:none) and (pointer:coarse)').matches?'/Study.html':'/Navigate.html#study');return}
    state.space = c.dataset.space;
    persist();
    syncHeader();
    closePassage();
    window.scrollTo(0, 0);
  };
});

document.querySelectorAll('[data-jump]').forEach(b => {
  b.onclick = () => { state.space = b.dataset.jump; persist(); syncHeader(); window.scrollTo(0, 0); };
});

// Header nav & tabs
document.querySelectorAll('.libNav > button[data-sec]').forEach(b => {
  b.onclick = () => {
    state.section = b.dataset.sec;
    persist(); syncHeader();
    if (state.section === 'desk') renderDesk();if(state.section==='dictionary')savedIndex();
    if (state.section === 'archive') renderArchive();
    window.scrollTo(0, 0);
  };
});
document.querySelectorAll('.viewTabs button').forEach(b => {
  b.onclick = () => {
    state.view = b.dataset.view;
    customAllSubset = null;
    allLimit = 40;
    persist(); syncHeader(); renderArchive();
    window.scrollTo(0, 0);
  };
});
$('homeBrand').onclick = () => {
  state.space = 'library'; state.section = 'archive'; state.view = 'collections';
  persist(); syncHeader(); renderCollections(); window.scrollTo(0, 0);
};
let lastLetter,dict
async function lookup(w){
 if(!/^[a-z]/.test(w))return
 if(lastLetter!==w[0]){
 let r=await fetch('lex/'+w[0]+'.bin');if(!r.ok)throw Error()
 const o=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
 lastLetter=w[0];dict=o
 }
 for(let k of [w,w.replace(/['’]s$/,''),w.replace(/ies$/,'y'),w.replace(/s$/,''),w.replace(/es$/,''),w.replace(/(ing|ed)$/,''),w.replace(/(ing|ed)$/,'e'),w.replace(/(.)\1(ing|ed)$/,'$1')])if(Object.hasOwn(dict,k))return {...dict[k],lemma:k}
}
const wordRows=()=>JSON.parse(localStorage.getItem('cntknw.words.1')||'[]')
let turnWord=0
const dp=$('dictPane')
dp.innerHTML='<form id="wordSearch"><input id="dictInput" autocapitalize="none" type="search" aria-label="Look up a word" placeholder="Look up a word" required><button aria-label="Look up" type="submit">→</button></form><div id="dictOut"></div><section id="wordShelf"></section>'
function savedIndex(){
 const s=$('wordShelf'),rows=wordRows()
 s.innerHTML='<header><h3>Saved words</h3><span>'+rows.length+'</span></header>'
 if(!rows.length){s.insertAdjacentHTML('beforeend','<p>Save a word while reading to keep the sentence you found it in.</p>');return}
 for(const x of rows){
 const b=document.createElement('button')
 b.innerHTML='<i>'+esc(x.word)+'</i><span>'+esc(x.a?.title||x.data?.p||'')+'</span><small>'+esc(x.a?.text||x.note||x.data?.d?.[0]||'')+'</small>'
 b.onclick=()=>{defineWord(x.word,x);window.scrollTo(0,0)}
 s.append(b)
 }
}
async function defineWord(word,row){
 const out=$('dictOut'),token=++turnWord
 out.textContent='Looking up…'
 const id=row?.id||JSON.stringify([word,null,null,null,null])
 let data=row?.data
 try{data??=await lookup(word)}catch{if(token===turnWord)out.textContent='Dictionary unavailable. Try again.';return}
 if(token!==turnWord)return
 if(!data&&!row){out.textContent='No entry found. Try another spelling.';return}
 const historical=/\[\s*(?:obs\.?|obsolete|archaic)\s*\]/i
 const defs=[...(data?.d||[])].sort((a,b)=>Number(historical.test(a))-Number(historical.test(b))).map(x=>x.replace(/\[obs\.?\]/gi,'[Obsolete]'))
 out.innerHTML='<div class="entryLine"><h2>'+esc(word)+'</h2><button id="saveEntry"></button></div><em>'+esc(data?.p||'')+'</em>'+(data?'<div class="bdMeta">'+(data.w?'Wiktionary via Kaikki':'Webster’s Unabridged · historical')+'</div>':'')+'<p>'+esc(defs[0]||row?.note||'')+'</p>'+
 (defs.length>1?'<details><summary>More meanings</summary>'+defs.slice(1).map(d=>'<p>'+esc(d)+'</p>').join('')+'</details>':'')+
 (data?.e?'<details><summary>Word origin</summary><p>'+esc(data.e)+'</p></details>':'')+
 (row?.a?'<blockquote>'+esc(row.a.text)+'<br><i>— '+esc(row.a.title)+'</i></blockquote>':'')+
 (data?.w?'<small><a href="https://en.wiktionary.org/wiki/'+encodeURIComponent(data.lemma)+'#English" target="_blank" rel="noopener">Wiktionary</a> via Kaikki · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a></small>':'')
 const btn=$('saveEntry')
 const update=()=>{btn.disabled=wordRows().some(x=>x.id===id);btn.textContent=btn.disabled?'Saved':'＋ Save'}
 update()
 btn.onclick=()=>{if(!btn.disabled){localStorage.setItem('cntknw.words.1',JSON.stringify([{word,data,id,note:''},...wordRows()]));update();savedIndex()}}
}
$('wordSearch').onsubmit=e=>{e.preventDefault();const f=$('dictInput');if(f.value.trim()){defineWord(f.value.trim().toLowerCase());f.blur()}}
savedIndex();defineWord('passage')

// Expanded Unified Search + Timeline + World Map
let searchMode = 'query';
function openSearch() {
  savedScrollY = window.scrollY;
  $('navRow').hidden = true;
  $('subBar').hidden = true;
  $('searchRow').hidden = false;
  $('searchPanel').hidden = false;
  $('searchOpen').setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
  renderSearchMode();
  renderSearchResults();
  setTimeout(() => $('searchInput').focus(), 20);
}
function closeSearch() {
  $('searchRow').hidden = true;
  $('searchPanel').hidden = true;
  $('navRow').hidden = false;
  $('subBar').hidden = false; // Section visibility belongs to the existing data-section rules.
  $('searchOpen').setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
  requestAnimationFrame(() => window.scrollTo(0, savedScrollY));
}
function renderSearchMode() {
  document.querySelectorAll('.searchModes button').forEach(b => {
    const on=b.dataset.smode===searchMode
    b.classList.toggle('on',on)
    b.setAttribute('aria-pressed',String(on))
  });
  $('searchQueryView').hidden = searchMode !== 'query';
  $('searchTimelineView').hidden = searchMode !== 'timeline';
  $('searchAtlasView').hidden = searchMode !== 'atlas';
  if (searchMode === 'timeline') renderTimeline();
  if (searchMode === 'atlas') renderAtlas();
}
function saveRecentSearch(q) {
  q = q.trim();
  if (q.length < 2) return;
  state.recentSearches = [q, ...state.recentSearches.filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 6);
  persist();
}
function matchingBooks(){
  const q=$('searchInput').value.trim().toLowerCase()
  const words = q ? q.split(/\s+/) : [];
  return words.length
    ? books.filter(b => {
        const hay = [b.title, b.author, b.genre, b.year || '', b.tags.join(' '), b.places.join(' ')].join(' ').toLowerCase();
        return words.every(w => hay.includes(w));
      })
    : books;

}
function renderSearchResults() {
  const q = $('searchInput').value.trim().toLowerCase();
  $('searchClear').hidden = !q;
  $('recentWrap').hidden = !!q || !state.recentSearches.length;
  if (!$('recentWrap').hidden) {
    $('recentList').innerHTML = state.recentSearches.map(t => `<button type="button" data-q="${esc(t)}">${esc(t)}</button>`).join('');
    $('recentList').querySelectorAll('button').forEach(b => {
      b.onclick = () => { $('searchInput').value = b.dataset.q; renderSearchResults(); };
    });
  }
  const matches=matchingBooks();
  $('searchCount').textContent = q ? `${matches.length.toLocaleString()} match${matches.length === 1 ? '' : 'es'}` : 'Search all books';
  const box = $('searchResults');
  box.replaceChildren();
  matches.slice(0, q ? 30 : 12).forEach(b => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'srRow';
    row.append(makeCover(b, true));
    const meta = [b.genre, b.year, b.places[0]].filter(Boolean).join(' · ');
    row.insertAdjacentHTML('beforeend', `<div><strong>${esc(b.title)}</strong><em>${esc(b.author)}</em>${meta ? `<small>${esc(meta)}</small>` : ''}</div>`);
    row.onclick = () => { if (q) saveRecentSearch($('searchInput').value); openBookSheet(b); };
    box.append(row);
  });
  paintCoversIn(box);
  if (!matches.length) box.innerHTML = '<div class="emptyQuiet">No matching works. Try another title, author or place.</div>';
}

const ERAS = [
  { id: 'ancient', label: 'Before 1500', test: y => y != null && y < 1500 },
  { id: '1500', label: '1500–1799', test: y => y >= 1500 && y < 1800 },
  { id: '1800', label: '1800–1859', test: y => y >= 1800 && y < 1860 },
  { id: '1860', label: '1860–1899', test: y => y >= 1860 && y < 1900 },
  { id: '1900', label: '1900+', test: y => y >= 1900 },
  { id: 'undated', label: 'Undated', test: y => y == null }
];
function renderTimeline() {
  const results=matchingBooks()
  const rail = $('eraRail');
  rail.replaceChildren();
  ERAS.forEach(era => {
    const count = results.filter(b => era.test(b.year)).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = state.era === era.id ? 'on' : '';btn.setAttribute('aria-pressed',String(state.era===era.id));
    btn.innerHTML = `${era.label}<small>${count.toLocaleString()}</small>`;
    btn.onclick = () => { state.era = state.era === era.id ? null : era.id; renderTimeline(); };
    rail.append(btn);
  });
  $('clearEra').hidden = !state.era;
  $('clearEra').onclick = () => { state.era = null; renderTimeline(); };
  const activeEra = ERAS.find(e => e.id === state.era);
  const list = results.filter(b => !activeEra || activeEra.test(b.year)).sort((a, b) => (a.year ?? 99999) - (b.year ?? 99999)).slice(0, 24);
  const grid = $('eraResults');
  grid.replaceChildren();
  if(!list.length)grid.textContent=results.length?'No matches in this era.':'No matches.';
  list.forEach(b => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bookCard gridCard';
    btn.append(makeCover(b, true));
    btn.insertAdjacentHTML('beforeend', `<span class="cardTitle">${esc(b.title)}</span><span class="cardAuthor">${esc(b.author)}${b.year ? ' · ' + b.year : ''}</span>`);
    btn.onclick = () => openBookSheet(b);
    grid.append(btn);
  });
  paintCoversIn(grid);
}

function renderAtlas() {
  const counts = new Map();
  const results=matchingBooks();results.forEach(b => b.places.forEach(p => counts.set(p, (counts.get(p) || 0) + 1)));
  const topPlaces = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const mapEl = $('atlasMap');
  if(!counts.has(state.place))state.place=''
  mapEl.hidden=!counts.size
  {
    const dots = topPlaces.filter(([name]) => DATA.places[name]).map(([name, c]) => {
      const [lon, lat] = DATA.places[name];
      const x = lon + 180, y = 90 - lat;
      const r = Math.max(2.2, Math.min(6.2, 1.4 + Math.sqrt(c) * 0.28));
      return `<circle data-place="${esc(name)}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"><title>${esc(name)} (${c})</title></circle>`;
    }).join('');
    mapEl.innerHTML = `<svg viewBox="0 0 360 180" aria-label="World literary map"><path d="${DATA.path}"/>${dots}</svg>`;
    mapEl.querySelectorAll('circle').forEach(ci => {
      ci.onclick = () => { state.place = state.place === ci.dataset.place ? '' : ci.dataset.place; renderAtlas(); };
    });
  }
  mapEl.querySelectorAll('circle').forEach(ci => ci.classList.toggle('on', ci.dataset.place === state.place));
  const pl = $('placeList');
  pl.replaceChildren();
  topPlaces.forEach(([name, c]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = state.place === name ? 'on' : '';
    btn.setAttribute('aria-pressed',String(state.place===name))
    btn.textContent = name+' ('+c+')';
    btn.onclick = () => { state.place = state.place === name ? '' : name; renderAtlas(); document.querySelectorAll('.placeList button')[topPlaces.findIndex(p=>p[0]===name)]?.focus({preventScroll:true}); };
    pl.append(btn);
  });
  $('clearPlace').hidden = !state.place;
  $('clearPlace').onclick = () => { state.place = ''; renderAtlas(); };
  const list = (state.place ? results.filter(b => b.places.includes(state.place)) : results).slice(0, 24);
  const grid = $('atlasResults');
  grid.replaceChildren();
  pl.hidden=!counts.size
  $('searchAtlasView').querySelector('.secMicro span').textContent=counts.size?'Select a place':results.length?'No places recorded':'No matches';
  list.forEach(b => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bookCard gridCard';
    btn.append(makeCover(b, true));
    btn.insertAdjacentHTML('beforeend', `<span class="cardTitle">${esc(b.title)}</span><span class="cardAuthor">${esc(b.author)}${b.places[0] ? ' · ' + esc(b.places[0]) : ''}</span>`);
    btn.onclick = () => openBookSheet(b);
    grid.append(btn);
  });
  paintCoversIn(grid);
}

$('searchOpen').onclick = openSearch;
$('searchClose').onclick = closeSearch;
$('searchClear').onclick = () => { $('searchInput').value = ''; $('searchInput').oninput(); $('searchInput').focus(); };
$('searchInput').oninput = () => { state.era=null;state.place='';renderSearchMode();renderSearchResults(); };
$('searchInput').onkeydown = e => { if (e.key === 'Enter') saveRecentSearch($('searchInput').value); };
$('clearRecent').onclick = () => { state.recentSearches = []; persist(); renderSearchResults(); };
document.querySelectorAll('.searchModes button').forEach(b => {
  b.onclick = () => { searchMode = b.dataset.smode; renderSearchMode(); };
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (activeSheet) closeSheets();
  else if (!$('passageOverlay').hidden) closePassage();
  else if (!$('searchPanel').hidden) closeSearch();
});

$('workspace').prepend($('subBar'))
if(state.section==='desk')renderDesk()
// Boot
populateFilters();
syncFiltersUI();
syncHeader();
renderCollections();
renderAllBooks();
})();

function positionSearchTrigger(){const $=id=>document.getElementById(id);
 const trigger=$('searchOpen')
 if(document.body.dataset.trigger==='menu') $('passageBtn').before(trigger)
 else document.querySelector('#navRow .libNav').append(trigger)
}
positionSearchTrigger()
new MutationObserver(positionSearchTrigger).observe(document.body,{attributes:true,attributeFilter:['data-trigger']})

