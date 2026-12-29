"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const icons={note:'<path d="M4 3h16v13l-5 5H4z"/><path d="M15 21v-5h5M8 8h8M8 12h6"/>',select:'<path d="M4 3l16 9-8 1-3 8z"/><path d="m12 13 5 7"/>',shelf:'<rect x="3" y="4" width="4" height="16" rx="1"/><rect x="9" y="4" width="4" height="16" rx="1"/><path d="m16 5 4-1 4 15-4 1z"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',storage:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.1M7 16.5h.1M11 7.5h6M11 16.5h6"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',book:'<path d="M12 6C8 3 4 3 2 5v15c3-2 6-2 10 0 4-2 7-2 10 0V5c-2-2-6-2-10 1v14"/>',back:'<path d="m12 5-7 7 7 7M5 12h15"/>',bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',hand:'<path d="M8 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-3a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7h-1c-3 0-5-2-7-5l-2-3a1.6 1.6 0 0 1 2-2l3 3"/>',pen:'<path d="m4 17-1 4 4-1L20 7l-4-4L4 17zm10-12 5 5"/>',line:'<path d="m4 20 16-16"/><circle cx="4" cy="20" r="1.5"/><circle cx="20" cy="4" r="1.5"/>',highlight:'<path d="m3 20 6-2-4-4-2 6zm2-6 10-10 5 5-11 9M3 22h18"/>',circle:'<circle cx="12" cy="12" r="9"/>',square:'<rect x="4" y="4" width="16" height="16" rx="1"/>',eraser:'<path d="m3 12 9-9 9 9-9 9H9l-6-6a2 2 0 0 1 0-3zm4-4 9 9M12 21h9"/>',undo:'<path d="M4 10h12a5 5 0 0 1 0 10h-3M9 5l-5 5 5 5"/>',redo:'<path d="M20 10H8a5 5 0 0 0 0 10h3m4-15 5 5-5 5"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/>',spread:'<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M12 4v16"/>',single:'<rect x="6" y="3" width="12" height="18" rx="1"/>',chevronLeft:'<path d="m15 5-7 7 7 7"/>',chevronRight:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',edit:'<path d="m4 16-1 5 5-1L20 8l-4-4ZM14 6l4 4"/>',check:'<path d="m5 12 4 4L19 6"/>'};
function glyph(name){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(icons[name]||icons.book)+'</svg>'}
function installIcons(root=document){root.querySelectorAll('[data-icon]').forEach(n=>{if(!n.querySelector(':scope > svg'))n.insertAdjacentHTML('afterbegin',glyph(n.dataset.icon))})}
function setIcon(n,name){n.dataset.icon=name;n.querySelector(':scope > svg')?.remove();n.insertAdjacentHTML('afterbegin',glyph(name))}
function button(label,cls,icon,action){const b=el('button',cls,label);b.type='button';if(icon){b.dataset.icon=icon;b.insertAdjacentHTML('afterbegin',glyph(icon))}if(action)b.addEventListener('click',action);return b}
installIcons();
let db,books=[],current=null,pdf=null,loadTask=null,page=1,zoom=1,layout='auto',tool='read',ink='#c44435',size=3,history=[],future=[],busy=false,opening=false,exporting=false,importing=false,renderVersion=0,drag=null,selection=null,noteEditing=null,resizeTimer=null,lastStageSize='',filter='all',toastTimer;
let prevStrokeColor='#c44435',prevStrokeSize=3,highlightColor='#f5d642',highlightSize=8,stickyColor='#f9e39a',stickySize=13;
const clone=x=>JSON.parse(JSON.stringify(x)), uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
function toast(msg,ms=3300){$('#toast').textContent=msg;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,ms)}
function formatBytes(bytes){if(bytes<1024)return bytes+' B';if(bytes<1048576)return (bytes/1024).toFixed(1)+' KB';if(bytes<1073741824)return (bytes/1048576).toFixed(1)+' MB';return (bytes/1073741824).toFixed(2)+' GB'}
function request(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function transaction(stores,work){return new Promise((resolve,reject)=>{let t=db.transaction(stores,'readwrite');try{work(t)}catch(e){t.abort();reject(e);return}t.oncomplete=resolve;t.onabort=t.onerror=()=>reject(t.error||new Error('Storage operation failed'))})}
async function initDB(){const r=indexedDB.open('LeafPDFLibrary-v1',1);r.onupgradeneeded=()=>{r.result.createObjectStore('books',{keyPath:'id'});r.result.createObjectStore('files')};db=await request(r);db.onversionchange=()=>db.close();books=await request(db.transaction('books').objectStore('books').getAll())}
function getFile(id){return request(db.transaction('files').objectStore('files').get(id))}
function saveBook(b){const value=clone(b);return transaction(['books'],t=>t.objectStore('books').put(value))}
async function addRecord(b,file){await transaction(['books','files'],t=>{t.objectStore('books').put(b);t.objectStore('files').put(file,b.id)});books.push(b)}
function updateStored(b=current){if(!b)return Promise.resolve();$('#readerStatus').textContent='Saving…';return saveBook(b).then(()=>{$('#readerStatus').textContent='Saved on this device.'}).catch(e=>{console.error(e);$('#readerStatus').textContent='Could not save changes — storage may be full.';toast('Unable to save. Please export a copy or free browser storage.',6000)})}
function dl(blob,name){const u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
function decode64(s){const str=atob(s),out=new Uint8Array(str.length);for(let i=0;i<str.length;i++)out[i]=str.charCodeAt(i);return out}
function b64(blob){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.onerror=rej;r.readAsDataURL(blob)})}
class LocalBinaryFactory{async fetch({kind,filename}){const folder={cMapUrl:'cmaps',standardFontDataUrl:'standard_fonts',wasmUrl:'wasm'}[kind];const contents=window.SpiralPDFAssets?.[folder+'/'+filename];if(!contents)throw Error('Missing PDF resource: '+filename);return decode64(contents)}}
function pdfOptions(data){return {data,cMapUrl:'cmaps/',cMapPacked:true,standardFontDataUrl:'standard_fonts/',wasmUrl:'wasm/',useWorkerFetch:false,BinaryDataFactory:LocalBinaryFactory,isEvalSupported:false,useWasm:true,enableXfa:false,verbosity:0}}
function openPDF(data){return pdfjsLib.getDocument(pdfOptions(data))}
let dialogDismiss=null;
function dialog(title,content,actions=[],onDismiss=null){const d=$('#dialog');if(d.open)d.close();dialogDismiss=onDismiss;$('#dialogTitle').textContent=title;$('#dialogBody').replaceChildren(...(Array.isArray(content)?content:[content]));$('#dialogActions').replaceChildren(...actions);d.showModal()}
function closeDialog(){dialogDismiss=null;if($('#dialog').open)$('#dialog').close()}
function dismissDialog(){const fn=dialogDismiss;dialogDismiss=null;if(fn)fn();else closeDialog()}
function confirmAction(title,msg,label){return new Promise(resolve=>{let settled=false;const finish=v=>{if(settled)return;settled=true;closeDialog();resolve(v)};dialog(title,el('p','',msg),[button('Cancel','btn secondary',null,()=>finish(false)),button(label,'btn primary',null,()=>finish(true))],()=>finish(false))})}
function askText(title,msg,value='',password=false){return new Promise(resolve=>{let settled=false;const input=el('input');input.type=password?'password':'text';input.value=value;input.setAttribute('aria-label',title);const finish=v=>{if(settled)return;settled=true;closeDialog();resolve(v)};const submit=()=>{if(input.value.trim())finish(input.value)};dialog(title,[el('p','',msg),input],[button('Cancel','btn secondary',null,()=>finish(null)),button(password?'Open':'Save','btn primary',null,submit)],()=>finish(null));input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submit()}});input.focus();if(!password)input.select()})}
$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog'))dismissDialog()});
$('#dialog').addEventListener('cancel',e=>{e.preventDefault();dismissDialog()});
$('#dialog form').addEventListener('submit',e=>{e.preventDefault();dismissDialog()});
function updateStorage(){const total=books.reduce((s,b)=>s+(b.size||0)+new Blob([JSON.stringify(b)]).size,0);$('#storageAmount').textContent=formatBytes(total);$('#bookCount').textContent=books.length;$('#storageDetail').textContent=books.length+' '+(books.length===1?'book':'books')+' · PDFs & annotations';$('#storageFill').style.width=total?'12%':'0%';navigator.storage?.estimate?.().then(q=>{if(q.quota){$('#storageFill').style.width=Math.max(total?1:0,Math.min(100,100*total/q.quota))+'%';$('#quotaInfo').textContent='Browser quota: '+formatBytes(q.quota)+' (estimated)'}}).catch(()=>{})}
function bookProgress(b){return b.lastRead?Math.min(100,Math.round(100*(b.page||1)/Math.max(1,b.pages||1))):0}
function renderLibrary(){updateStorage();let visible=books.filter(b=>(filter!=='recent'||b.lastRead)&&b.title.toLowerCase().includes($('#searchInput').value.toLowerCase().trim()));const sort=$('#sortSelect').value;visible.sort((a,b)=>sort==='name'?a.title.localeCompare(b.title):sort==='read'||filter==='recent'?(b.lastRead||0)-(a.lastRead||0):sort==='size'?b.size-a.size:b.added-a.added);$('#shelfTitle').textContent=filter==='recent'?'Recently read':'All books';$('#shelfSubtitle').textContent=filter==='recent'?'Pick up where you left off':'Your personal PDF collection';$('#allBooks').classList.toggle('active',filter==='all');$('#recentBooks').classList.toggle('active',filter==='recent');const grid=$('#bookGrid');grid.replaceChildren();for(const b of visible){const card=el('article','book-card'),op=button('','book-open',null,()=>openBook(b.id));op.setAttribute('aria-label','Open '+b.title);const wrap=el('div','cover-wrap');if(b.cover){const image=el('img','cover');image.src=b.cover;image.alt='First page of '+b.title;wrap.append(image)}else{const ph=el('div','cover-placeholder');ph.innerHTML=glyph('book');ph.append(el('span','','PDF'));wrap.append(ph)}wrap.append(el('span','pdf-tag','PDF'));const details=el('div','book-details');const h=el('h3','',b.title);h.title=b.title;details.append(h,el('p','', (b.pages?b.pages+' pages · ':'')+formatBytes(b.size)));const progress=el('div','card-progress'),fill=el('span');fill.style.width=bookProgress(b)+'%';progress.append(fill);details.append(progress);op.append(wrap,details);const actions=el('div','card-actions');actions.append(button(b.lastRead?'Continue reading':'Open book','',null,()=>openBook(b.id)));const more=button('','more-button','more',()=>bookMenu(b));more.title=more.ariaLabel='Manage '+b.title;actions.append(more);card.append(op,actions);grid.append(card)}
$('#emptyState').hidden=visible.length!==0;$('#emptyTitle').textContent=books.length?'No matching books':'Your bookshelf is ready';$('#emptyText').textContent=books.length?'Try another search or add a new PDF.':'Add a PDF to start reading and annotating.';$('#sampleBtn').hidden=books.length>0;$('#emptyUpload').hidden=filter==='recent'&&books.length>0}
async function bookMenu(b){const list=el('div','menu-list');list.append(button('Open book','','book',()=>{closeDialog();openBook(b.id)}),button('Rename book','','edit',async()=>{closeDialog();const name=await askText('Rename book','Enter a new title.',b.title);if(name!==null){b.title=name.trim().slice(0,250);await saveBook(b);renderLibrary();toast('Book renamed')}}),button('Download original PDF','','download',async()=>{closeDialog();const file=await getFile(b.id);if(file)dl(file,b.filename||b.title+'.pdf');else toast('Original PDF is missing.')}),button('Delete book','danger-text','trash',async()=>{closeDialog();if(await confirmAction('Delete book?',b.title+' and all of its annotations will be removed from this device.','Delete')){await transaction(['books','files'],t=>{t.objectStore('books').delete(b.id);t.objectStore('files').delete(b.id)});books=books.filter(x=>x.id!==b.id);renderLibrary();toast('Book deleted')}}));dialog(b.title,list)}
async function metadata(file){let task;try{task=openPDF(new Uint8Array(await file.arrayBuffer()));const doc=await task.promise;const p=await doc.getPage(1),v=p.getViewport({scale:1});const scale=Math.min(1,200/v.width,280/v.height),view=p.getViewport({scale});const c=el('canvas');c.width=Math.ceil(view.width);c.height=Math.ceil(view.height);await p.render({canvasContext:c.getContext('2d'),canvas:c,viewport:view}).promise;return {pages:doc.numPages,cover:c.toDataURL('image/jpeg',.75)}}catch(e){if(e.name==='PasswordException')return {pages:0,cover:null};throw e}finally{if(task)await task.destroy().catch(()=>{})}}
async function importFiles(files){if(importing||!db)return;importing=true;let count=0,errors=[];$('#uploadBtn').disabled=true;try{for(const file of files){if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf'){errors.push(file.name+': not a PDF');continue}toast('Adding '+file.name+'…',12000);try{const m=await metadata(file);const b={id:uid(),title:file.name.replace(/\.pdf$/i,''),filename:file.name,size:file.size,added:Date.now(),lastRead:0,page:1,annotations:{},bookmarks:[],...m};await addRecord(b,file);count++;renderLibrary()}catch(e){console.error(e);errors.push(file.name+': '+(e.name==='QuotaExceededError'?'browser storage is full':'could not open or save PDF'))}}if(errors.length)toast((count?count+' added. ':'')+errors.join('; '),7500);else if(count)toast(count===1?'PDF added to your library.':count+' PDFs added to your library.');navigator.storage?.persist?.().catch(()=>{})}finally{importing=false;$('#uploadBtn').disabled=false;$('#pdfInput').value=''}}
const choosePDF=()=>$('#pdfInput').click();['uploadBtn','heroUpload','emptyUpload'].forEach(id=>$('#'+id).onclick=choosePDF);$('#pdfInput').onchange=e=>importFiles([...e.target.files]);
$('#sampleBtn').onclick=async()=>{const f=new File([decode64(LEAF_SAMPLE_PDF)],'The quiet art of noticing.pdf',{type:'application/pdf'});await importFiles([f]);const b=books.find(b=>b.filename===f.name);if(b)openBook(b.id)};
$('#searchInput').oninput=$('#sortSelect').onchange=renderLibrary;$('#allBooks').onclick=()=>{filter='all';renderLibrary()};$('#recentBooks').onclick=()=>{filter='recent';renderLibrary()};
let dragDepth=0;const library=$('#libraryView');library.addEventListener('dragenter',e=>{if(e.dataTransfer?.types.includes('Files')){e.preventDefault();dragDepth++;$('#dropZone').hidden=false}});library.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault()});library.addEventListener('dragleave',()=>{if(--dragDepth<=0){dragDepth=0;$('#dropZone').hidden=true}});library.addEventListener('drop',e=>{e.preventDefault();dragDepth=0;$('#dropZone').hidden=true;importFiles([...e.dataTransfer.files])});
$('#backupBtn').onclick=async()=>{if(!books.length){toast('Add a book first.');return}if(importing)return;const b=$('#backupBtn');b.disabled=true;toast('Preparing library backup…',20000);try{const data=[];for(const record of books){const file=await getFile(record.id);if(!file)throw Error('Missing PDF');data.push({record:clone(record),pdf:await b64(file)})}dl(new Blob([JSON.stringify({format:'leaf-library',version:1,books:data})],{type:'application/json'}),'Leaf-Library-Backup.json');toast('Backup downloaded.')}catch(e){toast('Could not export backup.')}finally{b.disabled=false}};
$('#restoreBtn').onclick=()=>$('#backupInput').click();
function validPoint(p){return Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1)}
function cleanAnnotations(a){
  const result={};if(!a||typeof a!=='object')return result;
  for(const [k,marks] of Object.entries(a)){
    if(!/^\d+$/.test(k)||!Array.isArray(marks))continue;
    result[k]=marks.flatMap(m=>{
      if(m?.type==='note'){const note=LeafStickyNotes.clean(m);return note?[note]:[]}
      if(m&&['pen','line','highlight','circle','rect'].includes(m.type)&&/^#[a-f\d]{6}$/i.test(m.color)&&Number.isFinite(m.width)&&m.width>0&&m.width<=.1&&Array.isArray(m.points)&&m.points.length&&m.points.every(validPoint))return [{type:m.type,color:m.color,width:m.width,points:m.points}];
      return [];
    })
  }
  return result
}
$('#backupInput').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||importing)return;importing=true;try{const data=JSON.parse(await f.text());if(data.format!=='leaf-library'||data.version!==1||!Array.isArray(data.books))throw Error('Invalid backup');if(!await confirmAction('Restore library backup?','Add '+data.books.length+' book(s) from this backup. Existing books will be kept.','Restore'))return;let count=0;for(const item of data.books){const r=item.record;const bytes=decode64(item.pdf);const file=new File([bytes],typeof r.filename==='string'?r.filename:'Restored book.pdf',{type:'application/pdf'});const meta=await metadata(file);const pages=meta.pages||Math.max(0,Number(r.pages)||0);const b={...meta,id:uid(),filename:file.name,title:String(r.title||file.name).slice(0,250),size:file.size,added:Date.now(),lastRead:Number(r.lastRead)||0,page:Math.max(1,Math.min(pages||1,Math.floor(Number(r.page)||1))),pages,bookmarks:Array.isArray(r.bookmarks)?r.bookmarks.filter(n=>Number.isInteger(n)&&n>0&&n<=pages):[],annotations:cleanAnnotations(r.annotations),layout:storedLayout(r.layout),sheetRatio:validSheetRatio(r.sheetRatio)?r.sheetRatio:undefined};await addRecord(b,file);count++;renderLibrary()}toast(count+' book(s) restored.')}catch(e){console.error(e);toast('Restore stopped: invalid backup or storage is full. Books already restored are kept.',6500)}finally{importing=false}};
function effectiveLayout(){return layout==='auto'?(innerWidth>700?'double':'single'):layout}
function isCoverPage(n=page){return effectiveLayout()==='cover'&&(n===1||n===(pdf?.numPages||1))}
function isSpread(n=page){const mode=effectiveLayout();return mode==='double'||(mode==='cover'&&!isCoverPage(n))}
function startPage(n){
  const total=pdf?.numPages||1;
  n=Math.max(1,Math.min(total,Math.floor(n)||1));
  const mode=effectiveLayout();
  if(mode==='cover')return n===1||n===total?n:n-n%2;
  return mode==='double'?n-(n-1)%2:n;
}
function visiblePages(n=page){
  const total=pdf?.numPages||1,limit=effectiveLayout()==='cover'?total-1:total;
  return isSpread(n)&&n+1<=limit?[n,n+1]:[n];
}
function nextPage(n=page){const dest=n+visiblePages(n).length;return dest<=(pdf?.numPages||0)?dest:null}
function previousPage(n=page){return n>1?startPage(n-1):null}
function storedLayout(mode){return ['single','double','cover'].includes(mode)?mode:'auto'}
function setReaderLoading(show,txt='Opening book…'){$('#readerLoading').hidden=!show;$('#readerLoading').querySelector('span').textContent=txt}
async function openBook(id){if(opening||exporting||importing)return;const b=books.find(x=>x.id===id);if(!b)return;opening=true;current=b;selection=null;noteEditing=null;history=[];future=[];layout=storedLayout(b.layout);zoom=1;page=b.page||1;setTool('read');$('#libraryView').hidden=true;$('#readerView').hidden=false;$('#readerTitle').textContent=b.title;$('#readerMeta').textContent=formatBytes(b.size);$('#book').replaceChildren();setReaderLoading(true);refreshControls();try{const blob=await getFile(id);if(!blob)throw Error('The PDF is missing from storage.');loadTask=openPDF(new Uint8Array(await blob.arrayBuffer()));loadTask.onPassword=(update,reason)=>{askText('PDF password',reason===2?'Incorrect password. Try again.':'This PDF is password protected. Enter its password.','',true).then(p=>{if(p===null)loadTask.destroy();else update(p)})};pdf=await loadTask.promise;b.pages=pdf.numPages;if(!validSheetRatio(b.sheetRatio))b.sheetRatio=await chooseBookSheetRatio(pdf);b.annotations=cleanAnnotations(b.annotations);b.bookmarks=Array.isArray(b.bookmarks)?b.bookmarks:[];b.lastRead=Date.now();page=startPage(page);b.page=page;$('#readerMeta').textContent=pdf.numPages+' pages · '+formatBytes(b.size);await renderSpread(page,false);await updateStored();requestAnimationFrame(()=>{let stage=$('#stage');lastStageSize=stage.clientWidth+'x'+stage.clientHeight})}catch(e){console.error(e);toast('Unable to open this PDF. '+(e.name==='PasswordException'?'Check the password.':''),5000);await goLibrary(true)}finally{opening=false;setReaderLoading(false);refreshControls()}}
async function goLibrary(force=false){if((busy||opening||exporting||drag)&&!force){toast('Please wait for the current operation.');return}finishInlineNote();++renderVersion;drag=null;selection=null;if(current&&pdf)await updateStored();if(loadTask)await loadTask.destroy().catch(()=>{});pdf=null;loadTask=null;current=null;$('#book').replaceChildren();$('#readerView').hidden=true;$('#libraryView').hidden=false;setReaderLoading(false);renderLibrary()}
$('#backBtn').onclick=()=>goLibrary();$('#libraryBtn').onclick=()=>{if(current)goLibrary()};$('#homeLink').onclick=e=>{e.preventDefault();if(current)goLibrary()};
// Physical book sheets have a stable ratio, even when the source PDF mixes
// landscape, portrait, unusually tall pages, and differently sized covers.
function validSheetRatio(r){return Number.isFinite(r)&&r>=.60&&r<=1.80}
function typicalSheetRatio(ratios){
  const ordinary=ratios.filter(validSheetRatio).sort((a,b)=>a-b);
  const center=xs=>xs.length?(xs[Math.floor((xs.length-1)/2)]+xs[Math.floor(xs.length/2)])/2:0;
  if(ordinary.length)return center(ordinary);
  const actual=ratios.filter(r=>Number.isFinite(r)&&r>0).sort((a,b)=>a-b);
  return center(actual)>1?792/612:612/792;
}
async function chooseBookSheetRatio(doc){
  // Sample interior pages (rather than atypical covers), bounded for large PDFs.
  const total=doc.numPages,first=total>2?2:1,last=total>2?total-1:total;
  const span=Math.max(0,last-first),count=Math.min(11,span+1);
  const nums=[...new Set(Array.from({length:count},(_,i)=>first+Math.round(span*i/Math.max(1,count-1))))];
  const results=await Promise.allSettled(nums.map(async num=>{
    const p=await doc.getPage(num),v=p.getViewport({scale:1});return v.width/v.height;
  }));
  return typicalSheetRatio(results.filter(r=>r.status==='fulfilled').map(r=>r.value));
}
function bookSheetRatio(){return validSheetRatio(current?.sheetRatio)?current.sheetRatio:612/792}
function pageHeightFit(pages,n=page){
  const stage=$('#stage'),compact=innerWidth<=700,paddingX=compact?18:44,paddingY=compact?28:54;
  const availWidth=Math.max(90,stage.clientWidth-paddingX-8),availHeight=Math.max(110,stage.clientHeight-paddingY-8);
  const columns=(pages.length===2||isCoverPage(n)&&pdf.numPages>2)?2:1;
  return Math.max(1,Math.floor(Math.min(availHeight,availWidth/(bookSheetRatio()*columns))*zoom));
}
async function getPageSpecs(n){
  const visible=visiblePages(n),nums=isSpread(n)?[n,visible[1]??null]:visible;
  return Promise.all(nums.map(async number=>{
    if(!number)return {number:null,ratio:bookSheetRatio(),height:1,width:bookSheetRatio()};
    const p=await pdf.getPage(number),v=p.getViewport({scale:1});
    return {number,p,ratio:v.width/v.height,height:v.height,width:v.width};
  }));
}
function fitPdfContent(sourceWidth,sourceHeight,sheetWidth,sheetHeight){
  const scale=Math.min(sheetWidth/sourceWidth,sheetHeight/sourceHeight);
  const width=sourceWidth*scale,height=sourceHeight*scale;
  return {left:(sheetWidth-width)/2,top:(sheetHeight-height)/2,width,height,scale};
}
function pageContent(slot){return slot?.querySelector?.('.page-content')||slot}
async function makePage(spec,height,index,count){
  const w=Math.max(1,Math.round(height*bookSheetRatio())),h=Math.max(1,Math.round(height));
  const slot=el('div','page '+(count===1?'page-single':index===0?'left':'right'));
  slot.style.width=w+'px';slot.style.height=h+'px';
  const dpr=Math.min(2.5,Math.max(1,devicePixelRatio||1),Math.sqrt(4500000/(w*h)));
  slot.dataset.sheetDpr=dpr;
  if(!spec.number){slot.classList.add('blank');return slot}
  slot.dataset.page=spec.number;slot.setAttribute('aria-label','PDF page '+spec.number);
  const fit=fitPdfContent(spec.width??spec.height*spec.ratio,spec.height,w,h);
  const content=el('div','page-content');
  Object.assign(content.style,{left:fit.left+'px',top:fit.top+'px',width:fit.width+'px',height:fit.height+'px'});
  const base=el('canvas','pdf-canvas'),overlay=el('canvas','ink-canvas');
  const view=spec.p.getViewport({scale:fit.scale*dpr});
  base.width=Math.ceil(view.width);base.height=Math.ceil(view.height);
  overlay.width=base.width;overlay.height=base.height;
  content.append(base,overlay);slot.append(content);
  // Ink, selection handles and inline notes live in PDF-content coordinates,
  // not the new surrounding display-only margin, so saved marks stay aligned.
  installSelectionFrame(content,overlay,spec.number);
  await spec.p.render({canvas:base,canvasContext:base.getContext('2d',{alpha:false}),viewport:view}).promise;
  drawOverlay(overlay,current.annotations[spec.number]||[]);installDrawing(overlay,spec.number);
  return slot;
}
function mergeCanvas(slot){
  // Build a whole-sheet texture, including the neutral margins. Detached
  // destination slots have no clientWidth yet, so use their explicit sizes.
  const out=el('canvas'),w=parseFloat(slot?.style.width)||slot?.clientWidth||10,h=parseFloat(slot?.style.height)||slot?.clientHeight||10;
  const dpr=Number(slot?.dataset.sheetDpr)||1;
  out.width=Math.max(1,Math.round(w*dpr));out.height=Math.max(1,Math.round(h*dpr));
  const ctx=out.getContext('2d'),pdfCan=slot?.querySelector('.pdf-canvas');
  ctx.fillStyle=pdfCan?'#ffffff':'#fffefa';ctx.fillRect(0,0,out.width,out.height);
  if(pdfCan){
    const content=pageContent(slot),sx=out.width/w,sy=out.height/h;
    const x=(parseFloat(content.style.left)||0)*sx,y=(parseFloat(content.style.top)||0)*sy;
    const cw=(parseFloat(content.style.width)||w)*sx,ch=(parseFloat(content.style.height)||h)*sy;
    ctx.drawImage(pdfCan,x,y,cw,ch);ctx.drawImage(slot.querySelector('.ink-canvas'),x,y,cw,ch);
  }
  return out;
}

function decoratePageCorners(slots,target){
  const double=slots.length===2,canPrev=previousPage(target)!==null,canNext=nextPage(target)!==null;
  function corner(slot,direction){
    if(!slot||(slot.classList.contains('blank')&&effectiveLayout()!=='cover'))return;
    const forward=direction==='next',b=el('button','page-corner '+(forward?'corner-next':'corner-prev'));
    b.type='button';b.title=forward?'Turn to next page':'Turn to previous page';
    b.setAttribute('aria-label',b.title);b.addEventListener('click',e=>{e.stopPropagation();forward?next(.9):prev(.9)});
    slot.append(b)
  }
  if(canPrev)corner(slots[0],'prev');
  if(canNext)corner(slots[double?1:0],'next');
}
async function renderSpread(target,animate,corner=.65){
  if(!pdf||busy)return false;finishInlineNote();busy=true;refreshControls();
  const version=++renderVersion,oldPage=page,book=$('#book'),loadingTimer=setTimeout(()=>{if(!opening)setReaderLoading(true,'Preparing page…')},350),oldSlots=[...book.querySelectorAll(':scope > .page')];
  try{
    const specs=await getPageSpecs(target),height=pageHeightFit(specs,target),slots=await Promise.all(specs.map((spec,i)=>makePage(spec,height,i,specs.length)));
    if(version!==renderVersion||!current)return false;
    clearTimeout(loadingTimer);setReaderLoading(false);
    if(target!==oldPage || selection&&!slots.some(s=>Number(s.dataset.page)===selection.num))selection=null;
    const forward=target>oldPage;
    const total=pdf.numPages,coverMode=effectiveLayout()==='cover';
    const frontEdge=coverMode&&((oldPage===1&&target===2)||(oldPage===2&&target===1));
    const lastSpread=previousPage(total);
    const backEdge=coverMode&&((oldPage===total&&target===lastSpread)||(oldPage===lastSpread&&target===total));
    const coverBoundary=(frontEdge||backEdge)&&((oldSlots.length===1&&slots.length===2)||(oldSlots.length===2&&slots.length===1));
    const canAnimate=animate&&oldSlots.length&&(oldSlots.length===slots.length||coverBoundary)&&oldPage!==target&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&window.LeafPageTurn;
    decoratePageCorners(slots,target);
    if(canAnimate&&coverBoundary){
      // Both covers turn about the spine. The rear transition mirrors the
      // front; a missing inside-back page is a virtual blank, not a PDF page.
      const coverOpening=oldSlots.length===1;
      const spread=coverOpening?slots:oldSlots;
      const left=spread[0],right=spread[1];
      const hiddenSide=frontEdge?left:right;
      const flipSlot=coverOpening?(frontEdge?right:left):hiddenSide;
      const oldFront=mergeCanvas(coverOpening?oldSlots[0]:flipSlot);
      const back=mergeCanvas(coverOpening?hiddenSide:slots[0]);
      if(coverOpening)book.replaceChildren(...spread);
      hiddenSide.style.visibility='hidden';
      book.classList.add('cover-turning');
      let recenter=null;
      try{
        // Center the closed front or back cover, then move the spine into
        // the open book's center (or the reverse when closing).
        const shift=frontEdge?-left.clientWidth/2:right.clientWidth/2;
        if(book.animate&&book.clientWidth<=$('#stage').clientWidth){
          const frames=coverOpening?[{transform:'translateX('+shift+'px)'},{transform:'translateX(0px)'}]:[{transform:'translateX(0px)'},{transform:'translateX('+shift+'px)'}];
          try{recenter=book.animate(frames,{duration:1080,easing:'ease-in-out',fill:'forwards'})}catch{}
        }
        await LeafPageTurn.play(book,{slot:flipSlot,front:oldFront,back,direction:forward?1:-1,corner,material:'cover',duration:1080});
      }finally{
        recenter?.cancel();
        hiddenSide.style.visibility='';
        book.classList.remove('cover-turning');
        if(!coverOpening)book.replaceChildren(...slots);
        oldFront.width=oldFront.height=back.width=back.height=0;
      }
    }else if(canAnimate){
      const double=slots.length===2,oldIndex=double?(forward?1:0):0,backIndex=double?(forward?0:1):0;
      const oldFront=mergeCanvas(oldSlots[oldIndex]),back=mergeCanvas(slots[backIndex]);
      book.replaceChildren(...slots);
      const under=double?(forward?0:1):0;
      let coverOld=null;
      if(double){
        coverOld=mergeCanvas(oldSlots[under]);coverOld.className='paper-turn-stationary';
        slots[under].append(coverOld);
      }
      try{
        await LeafPageTurn.play(book,{slot:slots[oldIndex],front:oldFront,back,direction:forward?1:-1,corner,material:coverMode&&isCoverPage(oldPage)&&isCoverPage(target)?'cover':'paper'});
      }finally{
        coverOld?.remove();oldFront.width=oldFront.height=back.width=back.height=0;
        if(coverOld)coverOld.width=coverOld.height=0;
      }
    }else book.replaceChildren(...slots);
    oldSlots.forEach(slot=>slot.querySelectorAll('canvas').forEach(c=>{c.width=c.height=0}));
    book.classList.toggle('hard-cover',isCoverPage(target));
    page=target;current.page=page;current.lastRead=Date.now();$('#pageInput').value=page;refreshControls();return true
  }catch(e){console.error(e);toast('Could not render the selected page.',4500);return false}
  finally{clearTimeout(loadingTimer);busy=false;setReaderLoading(false);refreshControls()}
}
async function navigate(n,animate=true,corner=.65){
  if(!current||!pdf||busy||opening||exporting||drag)return;
  const dest=startPage(n);if(dest===page){refreshControls();return}
  const ok=await renderSpread(dest,animate,corner);
  if(ok){$('#stage').scrollTop=0;$('#stage').scrollLeft=0;updateStored()}
}
function next(corner=.65){if(typeof corner!=='number')corner=.65;const dest=nextPage();if(pdf&&dest!==null)navigate(dest,true,corner)}
function prev(corner=.65){if(typeof corner!=='number')corner=.65;const dest=previousPage();if(pdf&&dest!==null)navigate(dest,true,corner)}
function refreshControls(){const ready=!!pdf&&!opening&&!busy&&!exporting;refreshSelection();$('#stage').classList.toggle('gesture-ready',tool==='read'&&zoom<=1.05);$('#book').querySelectorAll('.page-corner').forEach(b=>b.disabled=!ready);$('#prevBtn').disabled=!ready||previousPage()===null;$('#nextBtn').disabled=!ready||nextPage()===null;$('#pageInput').disabled=$('#pageSlider').disabled=!ready;$('#pageInput').max=$('#pageSlider').max=pdf?.numPages||1;$('#pageInput').value=$('#pageSlider').value=page;$('#pageTotal').textContent='/ '+(pdf?.numPages||1);$('#visibleRange').textContent=pdf&&visiblePages().length===2?'('+page+'–'+(page+1)+')':isCoverPage()?(page===1?'Front cover':'Back cover'):'';$('#coverJumps').hidden=effectiveLayout()!=='cover';$('#frontCoverBtn').disabled=!ready||!!drag||page===1;$('#backCoverBtn').disabled=!ready||!!drag||page===(pdf?.numPages||1);$('#zoomReset').textContent=Math.round(zoom*100)+'%';$('#zoomOut').disabled=!ready||zoom<=.85;$('#zoomIn').disabled=!ready||zoom>=3;$$('.layout-choice').forEach(b=>{const active=b.dataset.layout===effectiveLayout();b.disabled=!ready||!!drag;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});$('#bookmarkBtn').disabled=$('#bookmarksBtn').disabled=$('#exportBtn').disabled=!ready;$('#bookmarkBtn').classList.toggle('active',!!current?.bookmarks?.includes(page));$('#undoBtn').disabled=!ready||!history.length;$('#redoBtn').disabled=!ready||!future.length;$('#clearBtn').disabled=!ready;$('#backBtn').disabled=busy||exporting||opening}
$('#prevBtn').onclick=prev;$('#nextBtn').onclick=next;$('#frontCoverBtn').onclick=()=>navigate(1,previousPage()===1);$('#backCoverBtn').onclick=()=>{if(pdf)navigate(pdf.numPages,nextPage()===pdf.numPages)};$('#pageInput').onchange=e=>navigate(+e.target.value,false);$('#pageInput').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();navigate(+e.target.value,false);e.target.blur()}};$('#pageSlider').oninput=e=>{$('#pageInput').value=e.target.value};$('#pageSlider').onchange=e=>navigate(+e.target.value,false);
async function changeZoom(value){if(!pdf||busy||drag)return;zoom=Math.max(.8,Math.min(3,value));await renderSpread(page,false)}
$('#zoomIn').onclick=()=>changeZoom(zoom+.25);$('#zoomOut').onclick=()=>changeZoom(zoom-.25);$('#zoomReset').onclick=()=>changeZoom(1);
async function changeLayout(mode){
  if(!pdf||busy||opening||exporting||drag||!['single','double','cover'].includes(mode))return;
  const previous=layout;layout=mode;
  // Keep the current reading location in the newly chosen layout.
  const target=startPage(page);
  const rendered=await renderSpread(target,false);
  if(!rendered){layout=previous;refreshControls();return}
  current.layout=mode;$('#stage').scrollLeft=0;$('#stage').scrollTop=0;await updateStored();
}
$$('.layout-choice').forEach(b=>b.onclick=()=>changeLayout(b.dataset.layout));
function resizeReader(){clearTimeout(resizeTimer);resizeTimer=setTimeout(async()=>{if(!pdf||opening||exporting||noteEditing||$('#readerView').hidden)return;if(busy||drag){resizeReader();return}const stage=$('#stage'),key=stage.clientWidth+'x'+stage.clientHeight;if(key===lastStageSize)return;lastStageSize=key;await renderSpread(startPage(page),false)},180)}
window.addEventListener('pagehide',()=>finishInlineNote());window.addEventListener('resize',resizeReader);if(window.ResizeObserver)new ResizeObserver(resizeReader).observe($('#stage'));
$('#bookmarkBtn').onclick=()=>{if(!current)return;const list=current.bookmarks;const i=list.indexOf(page);if(i>=0){list.splice(i,1);toast('Bookmark removed.')}else{list.push(page);list.sort((a,b)=>a-b);toast('Page '+page+' bookmarked.')}updateStored();refreshControls()};
$('#bookmarksBtn').onclick=()=>{if(!current)return;const list=el('div','menu-list');if(!current.bookmarks.length)list.append(el('p','','No bookmarks yet. Use the ribbon button to bookmark a page.'));for(const n of current.bookmarks){const row=el('div','bookmark-row'),remove=button('','danger-text','trash',()=>{current.bookmarks=current.bookmarks.filter(v=>v!==n);updateStored();refreshControls();row.remove();if(!list.children.length)list.append(el('p','','No bookmarks yet.'))});remove.ariaLabel='Remove bookmark at page '+n;row.append(button('Page '+n,'','bookmark',()=>{closeDialog();navigate(n,false)}),remove);list.append(row)}dialog('Bookmarks',list,[button('Close','btn secondary',null,closeDialog)])};
const hints={read:'Swipe, drag a page, or tap a corner to turn.',select:'Tap a mark to select it. Drag to move, resize with handles, or tap X to delete.',pen:'Draw freely on a page.',line:'Drag to draw a straight underline or line.',highlight:'Drag over text to highlight it.',circle:'Drag to draw a circle or ellipse.',rect:'Drag to draw a rectangle or square.',note:'Tap a page to add and type a sticky note.',eraser:'Tap or drag over a mark to erase it.'};
function setTool(nextTool){if(drag)return;if(nextTool!==tool)finishInlineNote();if(tool==='highlight'&&nextTool!=='highlight'){highlightColor=ink;highlightSize=size;ink=prevStrokeColor;size=prevStrokeSize}else if(tool!=='highlight'&&nextTool==='highlight'){prevStrokeColor=ink;prevStrokeSize=size;ink=highlightColor;size=highlightSize}tool=nextTool;if(tool!=='select')selection=null;$('#inkColor').value=ink;$('#inkSize').value=size;$('#inkSizeValue').value=size;$('#bookArea').dataset.tool=tool;$('#stage').classList.toggle('gesture-ready',tool==='read'&&zoom<=1.05);$('#toolHint').textContent=hints[tool];$$('.tool').forEach(b=>{b.classList.toggle('active',b.dataset.tool===tool);b.setAttribute('aria-pressed',b.dataset.tool===tool?'true':'false')});refreshSelection()}
$$('.tool').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));$('#inkColor').oninput=e=>{ink=e.target.value};$('#inkSize').oninput=e=>{size=+e.target.value;$('#inkSizeValue').value=size};
function drawMark(ctx,mark,w,h){if(mark.type==='note'){LeafStickyNotes.draw(ctx,mark,w,h);return}const points=mark.points;if(!points.length)return;const [x,y]=points[0],last=points[points.length-1],x1=x*w,y1=y*h,x2=last[0]*w,y2=last[1]*h;ctx.save();ctx.strokeStyle=ctx.fillStyle=mark.color;ctx.lineWidth=Math.max(1,mark.width*w);ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha=mark.type==='highlight'?.34:1;ctx.beginPath();if(mark.type==='rect'){ctx.rect(x1,y1,x2-x1,y2-y1)}else if(mark.type==='circle'){ctx.ellipse((x1+x2)/2,(y1+y2)/2,Math.max(.1,Math.abs(x2-x1)/2),Math.max(.1,Math.abs(y2-y1)/2),0,0,Math.PI*2)}else if(mark.type==='line'){ctx.moveTo(x1,y1);ctx.lineTo(x2,y2)}else{ctx.moveTo(x1,y1);for(const p of points.slice(1))ctx.lineTo(p[0]*w,p[1]*h);if(points.length===1){ctx.arc(x1,y1,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();ctx.restore();return}}ctx.stroke();ctx.restore()}
function drawOverlay(canvas,marks,preview=null,editingIndex=-1){
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
  marks.forEach((m,i)=>drawMark(ctx,i===editingIndex&&m.type==='note'?{...m,text:''}:m,canvas.width,canvas.height));
  if(preview)drawMark(ctx,preview,canvas.width,canvas.height)
}
function redraw(){
  if(!current)return;
  $$('#book .page[data-page]').forEach(sl=>{
    const num=Number(sl.dataset.page),editingIndex=noteEditing?.num===num?noteEditing.index:-1;
    drawOverlay(sl.querySelector('.ink-canvas'),current.annotations[num]||[],null,editingIndex)
  });
  refreshSelection();positionInlineNote()
}
function pointFrom(e,c){const r=c.getBoundingClientRect();return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))]}
function distanceSeg(px,py,x,y,a,b){const dx=a-x,dy=b-y;const t=Math.max(0,Math.min(1,((px-x)*dx+(py-y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-x-t*dx,py-y-t*dy)}
function hit(mark,p,w,h){if(mark.type==='note')return LeafStickyNotes.hit(mark,p);const x=p[0]*w,y=p[1]*h,tol=Math.max(9,mark.width*w/2+7),pts=mark.points.map(q=>[q[0]*w,q[1]*h]),[x1,y1]=pts[0],[x2,y2]=pts.at(-1);if(mark.type==='rect'){return [[x1,y1,x2,y1],[x2,y1,x2,y2],[x2,y2,x1,y2],[x1,y2,x1,y1]].some(seg=>distanceSeg(x,y,...seg)<=tol)}if(mark.type==='circle'){const rx=Math.abs(x2-x1)/2,ry=Math.abs(y2-y1)/2,cx=(x1+x2)/2,cy=(y1+y2)/2;if(!rx||!ry)return distanceSeg(x,y,x1,y1,x2,y2)<=tol;const angle=Math.atan2((y-cy)/ry,(x-cx)/rx);return Math.hypot(x-cx-rx*Math.cos(angle),y-cy-ry*Math.sin(angle))<=tol}if(pts.length===1)return Math.hypot(x-x1,y-y1)<=tol;return pts.slice(1).some(([a,b],i)=>distanceSeg(x,y,...pts[i],a,b)<=tol)}
// The selection frame is a separate DOM overlay, never painted into a PDF,
// annotation export, or page-turn texture. Each mark keeps the same saved format.
function selectedMark(){
  if(!current||tool!=='select'||!selection)return null;
  return current.annotations[selection.num]?.[selection.index]||null;
}
function refreshSelection(){
  const mark=selectedMark(),selecting=tool==='select';
  $('#selectionTools').hidden=!selecting;
  $('.color-setting').hidden=$('.width-setting').hidden=selecting||tool==='note';
  const isNote=selecting&&mark?.type==='note',noteTools=tool==='note'||isNote;
  $('#noteTools').hidden=!noteTools;
  if(noteTools){
    if(document.activeElement!==$('#noteColor'))$('#noteColor').value=isNote?mark.color:stickyColor;
    if(document.activeElement!==$('#noteFontSize'))$('#noteFontSize').value=isNote?mark.fontSize:stickySize;
    $('#noteFontValue').value=$('#noteFontSize').value;
  }
  if(selecting)$('#toolHint').textContent=isNote?'Tap note text to type; use the grip or handles to move/resize, or X to delete.':hints.select;
  $('#deselectBtn').disabled=$('#deleteMarkBtn').disabled=!mark||busy||opening||exporting||!!drag;
  for(const frame of $$('#book .annotation-selection')){
    const num=Number(frame.closest('.page').dataset.page),show=selecting&&!!mark&&num===selection?.num&&!busy&&!exporting;
    frame.hidden=!show;
    if(!show)continue;
    const slot=pageContent(frame.closest('.page')),w=slot.clientWidth,h=slot.clientHeight;
    if(!w||!h){frame.hidden=true;continue}
    const box=LeafAnnotationEdit.frameBounds(mark,w,h);
    Object.assign(frame.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
    const close=frame.querySelector('.selection-close');
    const position=LeafAnnotationEdit.closePosition(box,w,h);
    Object.assign(close.style,{left:position.left+'px',top:position.top+'px'});
    close.disabled=!!drag||opening||busy||exporting;
    frame.dataset.kind=mark.type==='line'?'line':mark.type==='note'?'note':'box';
    frame.dataset.editing=String(noteEditing?.num===num&&noteEditing.index===selection.index);
    frame.setAttribute('aria-label',mark.type==='note'?'Selected sticky note':'Selected annotation');
    frame.classList.toggle('small-width',box.width<48);
    frame.classList.toggle('small-height',box.height<48);
    if(mark.type==='line'){
      for(const [key,pt] of [['p0',mark.points[0]],['p1',mark.points.at(-1)]]){
        const b=frame.querySelector('[data-handle="'+key+'"]');
        b.style.left=(pt[0]*w-box.left)+'px';b.style.top=(pt[1]*h-box.top)+'px';
      }
    }
  }
}
function deselect(){if(drag)return;finishInlineNote();selection=null;refreshSelection()}
function removeSelected(){
  if(drag||busy||opening||exporting)return;
  finishInlineNote();const mark=selectedMark();if(!mark)return;
  const {num,index}=selection, before=clone(current.annotations[num]);
  current.annotations[num].splice(index,1);selection=null;
  commit([{num,before,after:clone(current.annotations[num])}]);
}
$('#deselectBtn').onclick=deselect;$('#deleteMarkBtn').onclick=removeSelected;
function startTransform(e,c,num,handle,capture){
  if(drag||busy||opening||exporting||e.button>0)return;
  finishInlineNote();const mark=selectedMark();
  if(!mark||selection.num!==num)return;
  e.preventDefault();e.stopPropagation();
  const rect=c.getBoundingClientRect();
  drag={type:'transform',canvas:c,num,index:selection.index,pointer:e.pointerId,capture,
    handle,startX:e.clientX,startY:e.clientY,w:rect.width,h:rect.height,
    before:clone(current.annotations[num]),original:clone(mark)};
  try{capture.setPointerCapture(e.pointerId)}catch{}
  refreshSelection();
}
function transformMove(e,capture){
  const d=drag;
  if(d?.type!=='transform'||d.capture!==capture||d.pointer!==e.pointerId)return;
  e.preventDefault();
  const distance=Math.hypot(e.clientX-d.startX,e.clientY-d.startY);
  if(d.handle==='move'&&d.original.type==='note'&&!d.moved&&distance<5)return;
  if(distance>=5)d.moved=true;
  const dx=(e.clientX-d.startX)/Math.max(1,d.w),dy=(e.clientY-d.startY)/Math.max(1,d.h);
  current.annotations[d.num][d.index]=LeafAnnotationEdit.resize(d.original,d.handle,dx,dy,d.w,d.h);
  redraw();
}
function transformFinish(e,capture,cancel=false){
  const d=drag;
  if(d?.type!=='transform'||d.capture!==capture||d.pointer!==e.pointerId)return;
  const tappedNote=!cancel&&d.original.type==='note'&&d.handle==='move'&&!d.moved&&
    Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<5&&capture.dataset?.moveGrip!=='true';
  if(!cancel&&!tappedNote)transformMove(e,capture);
  drag=null;
  if(capture.hasPointerCapture?.(e.pointerId))capture.releasePointerCapture(e.pointerId);
  if(cancel){current.annotations[d.num]=d.before;redraw();refreshControls();return}
  if(tappedNote){redraw();refreshControls();openInlineNote(d.num,d.index);return}
  const after=clone(current.annotations[d.num]);
  if(JSON.stringify(after)!==JSON.stringify(d.before))commit([{num:d.num,before:d.before,after}]);
  else {redraw();refreshControls()}
}
function wireTransformTarget(node,c,num,handle){
  node.addEventListener('pointerdown',e=>startTransform(e,c,num,handle,node));
  node.addEventListener('pointermove',e=>transformMove(e,node));
  node.addEventListener('pointerup',e=>transformFinish(e,node));
  node.addEventListener('pointercancel',e=>transformFinish(e,node,true));
  node.addEventListener('lostpointercapture',e=>transformFinish(e,node,true));
}
function installSelectionFrame(slot,c,num){
  const frame=el('div','annotation-selection');frame.hidden=true;frame.setAttribute('role','group');frame.setAttribute('aria-label','Selected annotation');
  const body=el('div','selection-body');body.title='Drag to move annotation';frame.append(body);wireTransformTarget(body,c,num,'move');
  const grip=el('div','note-move-grip');grip.dataset.moveGrip='true';grip.title='Drag to move sticky note';grip.setAttribute('aria-label','Move sticky note');frame.append(grip);wireTransformTarget(grip,c,num,'move');
  for(const handle of ['nw','n','ne','e','se','s','sw','w','p0','p1']){
    const b=el('div','selection-handle handle-'+handle);b.dataset.handle=handle;
    b.title=handle==='p0'||handle==='p1'?'Drag to adjust line endpoint':'Drag to resize annotation';
    frame.append(b);wireTransformTarget(b,c,num,handle);
  }
  const close=button('','selection-close','close',e=>{
    e.preventDefault();e.stopPropagation();
    if(!busy&&!opening&&!exporting&&!drag&&selection?.num===num)removeSelected();
  });
  close.setAttribute('aria-label','Delete selected annotation');
  close.title='Delete object (Undo to restore)';
  // Preserve native button activation for mouse, touch, and keyboard.
  // Stop pointer propagation so tapping X cannot begin a drag or page turn.
  close.addEventListener('pointerdown',e=>e.stopPropagation());
  close.addEventListener('pointerup',e=>e.stopPropagation());
  frame.append(close);
  slot.append(frame);
  slot.addEventListener('click',e=>{
    if(tool!=='read'||busy||opening||exporting||drag||e.target.closest('.page-corner'))return;
    const index=noteAt(num,pointFrom(e,c));
    if(index>=0){e.preventDefault();e.stopPropagation();openInlineNote(num,index)}
  });
}
function pickAnnotation(e,c,num){
  e.preventDefault();
  const r=c.getBoundingClientRect(), p=pointFrom(e,c), marks=current.annotations[num]||[];
  const index=LeafAnnotationEdit.pick(marks,p,r.width,r.height,hit);
  selection=index>=0?{num,index}:null;
  refreshSelection();
  if(index>=0)startTransform(e,c,num,'move',c);
}
function nudgeSelected(dx,dy){
  const mark=selectedMark();if(!mark||drag||busy||exporting)return false;
  const {num,index}=selection,slot=pageContent($(`#book .page[data-page="${num}"]`));
  if(!slot)return false;
  const before=clone(current.annotations[num]);
  current.annotations[num][index]=LeafAnnotationEdit.move(mark,dx/Math.max(1,slot.clientWidth),dy/Math.max(1,slot.clientHeight));
  const after=clone(current.annotations[num]);if(JSON.stringify(before)!==JSON.stringify(after))commit([{num,before,after}]);
  return true;
}
// Sticky notes are edited directly on the PDF page using a native textarea.
// The actual text, color and font size remain in the saved annotation record.
function noteAt(num,p){
  const marks=current?.annotations[num]||[];
  for(let i=marks.length-1;i>=0;i--)if(marks[i].type==='note'&&LeafStickyNotes.hit(marks[i],p))return i;
  return -1
}
function positionInlineNote(){
  const session=noteEditing;
  if(!session||!current||current.id!==session.bookId)return;
  const mark=current.annotations[session.num]?.[session.index];
  if(mark?.type!=='note')return;
  const box=LeafStickyNotes.contentBox(mark,session.slot.clientWidth,session.slot.clientHeight);
  // iOS is less likely to zoom the entire site when the native input font is
  // at least 16px. Scale its visual footprint to exactly fit the paper note.
  const base=Math.max(16,box.font),scale=box.font/base;
  Object.assign(session.area.style,{
    left:box.x+'px',top:box.y+'px',width:box.width/scale+'px',height:box.height/scale+'px',
    fontSize:base+'px',lineHeight:(box.lineHeight/scale)+'px',transform:'scale('+scale+')',
    color:LeafStickyNotes.textColor(mark.color)
  })
}
function openInlineNote(num,index){
  if(!current||busy||opening||exporting||drag)return;
  if(noteEditing?.num===num&&noteEditing.index===index){noteEditing.area.focus();return}
  finishInlineNote();
  const mark=current.annotations[num]?.[index],slot=pageContent($(`#book .page[data-page="${num}"]`));
  if(mark?.type!=='note'||!slot)return;
  setTool('select');selection={num,index};
  const area=el('textarea','inline-note-input');area.value=mark.text;area.maxLength=LeafStickyNotes.MAX_TEXT;
  area.placeholder='Type here…';area.spellcheck=true;area.setAttribute('aria-label','Sticky note text');area.setAttribute('wrap','soft');
  const session={num,index,bookId:current.id,slot,area,before:clone(current.annotations[num])};
  noteEditing=session;slot.append(area);
  area.addEventListener('input',()=>{
    if(noteEditing!==session||current?.id!==session.bookId)return;
    const note=current.annotations[num]?.[index];if(note?.type!=='note')return;
    note.text=area.value.slice(0,LeafStickyNotes.MAX_TEXT);
    // Save the latest text immediately, even before leaving the note.
    updateStored();$('#undoBtn').disabled=false
  });
  area.addEventListener('blur',()=>{if(noteEditing===session)finishInlineNote()});
  area.addEventListener('pointerdown',e=>e.stopPropagation());
  area.addEventListener('click',e=>e.stopPropagation());
  area.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();finishInlineNote()}});
  redraw();refreshControls();
  area.focus({preventScroll:innerWidth>700});area.setSelectionRange(area.value.length,area.value.length)
}
function finishInlineNote(){
  if(!noteEditing)return;
  const session=noteEditing;noteEditing=null;
  const sameBook=current&&current.id===session.bookId;
  if(sameBook){
    const mark=current.annotations[session.num]?.[session.index];
    if(mark?.type==='note')mark.text=session.area.value.slice(0,LeafStickyNotes.MAX_TEXT);
  }
  session.area.remove();
  if(sameBook){
    const after=clone(current.annotations[session.num]||[]);
    if(JSON.stringify(session.before)!==JSON.stringify(after))commit([{num:session.num,before:session.before,after}]);
    else{redraw();refreshControls()}
  }
  resizeReader()
}
function addInlineNote(num,draft){
  if(!current||busy||opening||exporting)return;
  const mark=LeafStickyNotes.clean(draft);if(!mark)return;
  const before=clone(current.annotations[num]||[]),marks=current.annotations[num]||(current.annotations[num]=[]);
  marks.push(mark);const index=marks.length-1;
  setTool('select');selection={num,index};commit([{num,before,after:clone(marks)}]);
  openInlineNote(num,index)
}
function changeNoteStyle(){
  // No separate settings popup: the note controls live in the reader toolbar.
  const color=$('#noteColor').value,fontSize=+$('#noteFontSize').value;
  stickyColor=color;stickySize=fontSize;$('#noteFontValue').value=fontSize;
  finishInlineNote();const mark=selectedMark();
  if(mark?.type!=='note'||busy||drag||exporting)return;
  const {num,index}=selection,before=clone(current.annotations[num]);
  current.annotations[num][index]=LeafStickyNotes.clean({...mark,color,fontSize});
  const after=clone(current.annotations[num]);
  if(JSON.stringify(before)!==JSON.stringify(after))commit([{num,before,after}]);
}
$('#noteColor').addEventListener('change',changeNoteStyle);
$('#noteFontSize').addEventListener('input',e=>{$('#noteFontValue').value=e.target.value});
$('#noteFontSize').addEventListener('change',changeNoteStyle);
function beginNotePlacement(e,c,num){
  finishInlineNote();e.preventDefault();
  const point=pointFrom(e,c),existing=noteAt(num,point);
  if(existing>=0){
    setTool('select');selection={num,index:existing};refreshSelection();startTransform(e,c,num,'move',c);return
  }
  const r=c.getBoundingClientRect(),draft=LeafStickyNotes.create(point,r.width,r.height);
  draft.color=stickyColor;draft.fontSize=stickySize;
  drag={type:'note-place',canvas:c,num,pointer:e.pointerId,point,w:r.width,h:r.height,draft};
  try{c.setPointerCapture(e.pointerId)}catch{}
  drawOverlay(c,current.annotations[num]||[],draft)
}
function moveNotePlacement(e,c){
  const d=drag;if(d?.type!=='note-place'||d.canvas!==c||d.pointer!==e.pointerId)return;
  e.preventDefault();const draft=LeafStickyNotes.create(d.point,d.w,d.h,pointFrom(e,c));
  draft.color=stickyColor;draft.fontSize=stickySize;d.draft=draft;
  drawOverlay(c,current.annotations[d.num]||[],draft)
}
function finishNotePlacement(e,c,cancel=false){
  const d=drag;if(d?.type!=='note-place'||d.canvas!==c||d.pointer!==e.pointerId)return;
  if(!cancel)moveNotePlacement(e,c);drag=null;
  if(c.hasPointerCapture?.(e.pointerId))c.releasePointerCapture(e.pointerId);
  if(cancel){redraw();return}
  addInlineNote(d.num,d.draft)
}
function eraseAt(d,p){const r=d.canvas.getBoundingClientRect(),marks=current.annotations[d.num]||[];current.annotations[d.num]=marks.filter(m=>!hit(m,p,r.width,r.height))}
function commit(changes){if(!changes.length)return;history.push(changes);if(history.length>70)history.shift();future=[];redraw();updateStored();refreshControls()}
function installDrawing(c,num){function down(e){if(tool==='read'||busy||opening||exporting||drag||e.button>0)return;finishInlineNote();if(tool==='note'){beginNotePlacement(e,c,num);return}if(tool==='select'){pickAnnotation(e,c,num);return}e.preventDefault();c.setPointerCapture(e.pointerId);const p=pointFrom(e,c);drag={canvas:c,num,pointer:e.pointerId,before:clone(current.annotations[num]||[]),type:tool,last:p,mark:tool==='eraser'?null:{type:tool,color:ink,width:size*(tool==='highlight'?1.85:1)/600,points:[p]}};if(tool==='eraser')eraseAt(drag,p);drawOverlay(c,current.annotations[num]||[],drag.mark)}
function move(e){if(!drag||drag.canvas!==c||drag.pointer!==e.pointerId)return;if(drag.type==='note-place'){moveNotePlacement(e,c);return}if(drag.type==='transform'){transformMove(e,c);return}e.preventDefault();const p=pointFrom(e,c);if(drag.type==='eraser'){const a=drag.last;for(let i=1;i<=4;i++)eraseAt(drag,[a[0]+(p[0]-a[0])*i/4,a[1]+(p[1]-a[1])*i/4])}else if(['line','circle','rect'].includes(drag.type))drag.mark.points=[drag.mark.points[0],p];else{const events=e.getCoalescedEvents?.()||[];for(const ev of events.length?events:[e])drag.mark.points.push(pointFrom(ev,c))}drag.last=p;drawOverlay(c,current.annotations[num]||[],drag.mark)}
function finish(e,cancel=false){if(!drag||drag.canvas!==c||drag.pointer!==e.pointerId)return;if(drag.type==='note-place'){finishNotePlacement(e,c,cancel);return}if(drag.type==='transform'){transformFinish(e,c,cancel);return}if(!cancel)move(e);const d=drag;drag=null;if(c.hasPointerCapture(e.pointerId))c.releasePointerCapture(e.pointerId);if(cancel){current.annotations[num]=d.before;redraw();return}if(d.mark){const points=d.mark.points;const distance=Math.hypot(points[0][0]-points.at(-1)[0],points[0][1]-points.at(-1)[1]);if(!['line','rect','circle'].includes(d.type)||distance>.003){if(points.length<2||d.type==='pen'&&distance<.0001)d.mark.points=[points[0], [Math.min(1,points[0][0]+.0005),points[0][1]]];current.annotations[num]=[...(current.annotations[num]||[]),d.mark]}}const after=clone(current.annotations[num]||[]);if(JSON.stringify(d.before)!==JSON.stringify(after))commit([{num,before:d.before,after}]);else redraw()}
c.addEventListener('pointerdown',down);c.addEventListener('pointermove',move);c.addEventListener('pointerup',e=>finish(e));c.addEventListener('pointercancel',e=>finish(e,true));c.addEventListener('lostpointercapture',e=>{if(drag?.canvas===c)finish(e,true)})}
function undo(){finishInlineNote();if(!history.length||busy||drag||exporting)return;const changes=history.pop();selection=null;for(const c of changes)current.annotations[c.num]=clone(c.before);future.push(changes);redraw();updateStored();refreshControls()}
function redo(){finishInlineNote();if(!future.length||busy||drag||exporting)return;const changes=future.pop();selection=null;for(const c of changes)current.annotations[c.num]=clone(c.after);history.push(changes);redraw();updateStored();refreshControls()}
$('#undoBtn').onclick=undo;$('#redoBtn').onclick=redo;$('#clearBtn').onclick=async()=>{if(!pdf||busy||drag)return;finishInlineNote();const changes=visiblePages().filter(n=>current.annotations[n]?.length).map(num=>({num,before:clone(current.annotations[num]),after:[]}));if(!changes.length){toast('No annotations on the visible pages.');return}if(await confirmAction('Clear annotations?','Erase all marks on the '+(changes.length===1?'selected page.':'visible pages.')+' You can undo this change while the book stays open.','Clear')){selection=null;for(const c of changes)current.annotations[c.num]=[];commit(changes)}};
// Horizontal swipes and mouse drags work only in Read mode. Annotations
// retain exclusive control of pointer gestures when a drawing tool is active.
let swipe=null;
const stage=$('#stage');
function gestureCorner(y){const r=$('#book').getBoundingClientRect();return Math.max(0,Math.min(1,(y-r.top)/Math.max(1,r.height)))}
function finishGesture(x,y){
  if(!swipe)return;
  const {x:startX,y:startY,t,corner}=swipe;swipe=null;
  const dx=x-startX,dy=y-startY;
  if(Date.now()-t<1400&&Math.abs(dx)>50&&Math.abs(dx)>1.35*Math.abs(dy)){if(dx<0)next(corner);else prev(corner)}
}
stage.addEventListener('touchstart',e=>{if(tool==='read'&&!busy&&zoom<=1.05&&e.touches.length===1&&!e.target.closest('.page-corner')){const t=e.touches[0];swipe={kind:'touch',x:t.clientX,y:t.clientY,t:Date.now(),corner:gestureCorner(t.clientY)}}else swipe=null},{passive:true});
stage.addEventListener('touchend',e=>{if(swipe?.kind!=='touch')return;const t=e.changedTouches[0];if(t)finishGesture(t.clientX,t.clientY)},{passive:true});
stage.addEventListener('touchcancel',()=>{if(swipe?.kind==='touch')swipe=null},{passive:true});
stage.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==0||tool!=='read'||busy||zoom>1.05||!e.target.closest('.page')||e.target.closest('.page-corner'))return;
  const slot=e.target.closest('.page[data-page]'),can=e.target.closest('.page')?.querySelector('.ink-canvas');
  const num=Number(slot?.dataset.page),index=slot&&can&&e.target.closest('.page-content')?noteAt(num,pointFrom(e,can)):-1;
  swipe={kind:'mouse',pointer:e.pointerId,x:e.clientX,y:e.clientY,t:Date.now(),corner:gestureCorner(e.clientY),num,index};
  stage.setPointerCapture(e.pointerId);stage.classList.add('dragging-page')
});
stage.addEventListener('pointerup',e=>{if(swipe?.kind!=='mouse'||swipe.pointer!==e.pointerId)return;const tap=swipe.index>=0&&Math.hypot(e.clientX-swipe.x,e.clientY-swipe.y)<5?{num:swipe.num,index:swipe.index}:null;finishGesture(e.clientX,e.clientY);stage.classList.remove('dragging-page');if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);if(tap&&!busy)openInlineNote(tap.num,tap.index)});
stage.addEventListener('pointercancel',e=>{if(swipe?.kind==='mouse'&&swipe.pointer===e.pointerId)swipe=null;stage.classList.remove('dragging-page')});
stage.addEventListener('lostpointercapture',()=>{if(swipe?.kind==='mouse')swipe=null;stage.classList.remove('dragging-page')});
document.addEventListener('keydown',e=>{
  if($('#readerView').hidden||$('#dialog').open||/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName))return;
  if(selectedMark()){
    if(e.key==='Escape'){e.preventDefault();deselect();return}
    if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeSelected();return}
    const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(arrows[e.key]){e.preventDefault();const k=e.shiftKey?10:1,[x,y]=arrows[e.key];nudgeSelected(x*k,y*k);return}
  }
  if(e.key==='ArrowRight'){e.preventDefault();next()}else if(e.key==='ArrowLeft'){e.preventDefault();prev()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}
});
function blobFromData(canvas,quality=.91){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Page export failed')),'image/jpeg',quality))}
function writeRasterPDF(images){const enc=new TextEncoder,parts=[],offset=[0],append=x=>{const a=typeof x==='string'?enc.encode(x):x;parts.push(a);length+=a.byteLength};let length=0;append('%PDF-1.4\n%Leaf PDF export\n');function obj(id,body){offset[id]=length;append(id+' 0 obj\n');if(Array.isArray(body))body.forEach(append);else append(body);append('\nendobj\n')}
obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
images.forEach((im,i)=>{const pg=3+i*3,img=pg+1,content=pg+2,w=im.w.toFixed(3),h=im.h.toFixed(3),code='q '+w+' 0 0 '+h+' 0 0 cm /Im0 Do Q\n';obj(pg,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /Im0 '+img+' 0 R >> >> /Contents '+content+' 0 R >>');obj(img,['<< /Type /XObject /Subtype /Image /Width '+im.pw+' /Height '+im.ph+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.bytes.byteLength+' >>\nstream\n',im.bytes,'\nendstream']);obj(content,'<< /Length '+enc.encode(code).length+' >>\nstream\n'+code+'endstream')});
const xref=length;append('xref\n0 '+offset.length+'\n0000000000 65535 f \n');for(let i=1;i<offset.length;i++)append(String(offset[i]).padStart(10,'0')+' 00000 n \n');append('trailer\n<< /Size '+offset.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');return new Blob(parts,{type:'application/pdf'})}
$('#exportBtn').onclick=async()=>{if(!pdf||busy||opening||exporting||drag)return;finishInlineNote();if(!await confirmAction('Export annotated PDF?','This creates a separate PDF with your drawings flattened into the pages. Text in the exported copy will be image-based, not selectable. Your original PDF is unchanged.','Export PDF'))return;exporting=true;refreshControls();setReaderLoading(true,'Exporting page 1…');const images=[];try{for(let n=1;n<=pdf.numPages;n++){setReaderLoading(true,'Exporting page '+n+' of '+pdf.numPages+'…');const p=await pdf.getPage(n),v=p.getViewport({scale:1}),scale=Math.min(2.1,Math.sqrt(4200000/(v.width*v.height))),view=p.getViewport({scale}),c=el('canvas');c.width=Math.ceil(view.width);c.height=Math.ceil(view.height);const ctx=c.getContext('2d',{alpha:false});await p.render({canvas:c,canvasContext:ctx,viewport:view}).promise;const overlay=el('canvas');overlay.width=c.width;overlay.height=c.height;drawOverlay(overlay,current.annotations[n]||[]);ctx.drawImage(overlay,0,0);const blob=await blobFromData(c);images.push({w:v.width,h:v.height,pw:c.width,ph:c.height,bytes:new Uint8Array(await blob.arrayBuffer())});c.width=c.height=overlay.width=overlay.height=0;p.cleanup()}dl(writeRasterPDF(images),current.title+' - annotated.pdf');toast('Annotated PDF exported.')}catch(e){console.error(e);toast('Export failed. The original PDF is unchanged.',5500)}finally{exporting=false;setReaderLoading(false);refreshControls()}};
(async()=>{try{if(!window.pdfjsLib)throw Error('PDF renderer unavailable');await initDB();renderLibrary()}catch(e){console.error(e);toast('Unable to open browser storage. Open this folder through a web server or use a regular browser window.',9000);$('#uploadBtn').disabled=$('#heroUpload').disabled=$('#emptyUpload').disabled=$('#sampleBtn').disabled=true;$('#emptyState').hidden=false;$('#emptyTitle').textContent='Browser storage is unavailable';$('#emptyText').textContent='Try a regular browser window or host the folder on a website.'}})();
