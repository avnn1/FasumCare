const STORAGE_KEY = 'pl_reports_v1';
const listEl = document.getElementById('csList');
const emptyEl = document.getElementById('csEmpty');
const exportBtn = document.getElementById('exportBtn');
const importFile = document.getElementById('importFile');
const csNameInput = document.getElementById('csName');
// new: notif container
const notifListEl = document.getElementById('csNotifList');

let reports = loadReports();
renderAll();

exportBtn.addEventListener('click', ()=> {
	const data = JSON.stringify(reports, null, 2);
	const blob = new Blob([data], {type:'application/json'});
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = 'reports_export.json';
	document.body.appendChild(a);
	a.click();
	a.remove();
	URL.revokeObjectURL(url);
});

importFile.addEventListener('change', async (e)=>{
	const f = e.target.files && e.target.files[0];
	if(!f) return;
	try{
		const txt = await f.text();
		const arr = JSON.parse(txt);
		if(!Array.isArray(arr)) throw new Error('Invalid JSON');
		// merge: avoid duplicates by id
		for(const it of arr){
			if(it && it.id && !reports.find(r=>r.id === it.id)){
				reports.push(it);
			}
		}
		saveReports();
		renderAll();
		alert('Import selesai.');
	}catch(err){
		console.error(err);
		alert('Gagal import JSON: ' + err.message);
	}
	e.target.value = '';
});

function loadReports(){
	try{ const raw = localStorage.getItem(STORAGE_KEY); return raw? JSON.parse(raw): [] }catch(e){ console.error(e); return [] }
}
function saveReports(){
	localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

// React to storage changes (e.g. user deleted an item in another tab)
window.addEventListener('storage', (e) => {
	if (e.key === STORAGE_KEY) {
		try {
			reports = JSON.parse(e.newValue || '[]');
			renderAll();
			renderNotifications();
		} catch(err) { /* ignore */ }
	}
});

function renderAll(){
	listEl.innerHTML = '';
	if(!reports || !reports.length){
		emptyEl.style.display = 'block';
		renderNotifications(); // update notif juga
		return;
	}
	emptyEl.style.display = 'none';
	for(const r of reports.slice().sort((a,b)=> b.createdAt - a.createdAt)){
		const card = renderReportCard(r);
		// give id so notif can scroll to it
		card.id = 'rep_' + r.id;
		listEl.appendChild(card);
	}
	renderNotifications();
}

function renderReportCard(r){
	const wrap = document.createElement('div');
	wrap.className = 'report';
	wrap.id = 'rep_' + r.id;

	// image top
	if (r.photo) {
		const img = document.createElement('img'); img.src = r.photo; img.className = 'report-img';
		wrap.appendChild(img);
	} else {
		const ph = document.createElement('div'); ph.className = 'report-img';
		ph.style.background = '#f2f5f8'; ph.style.display='flex'; ph.style.alignItems='center'; ph.style.justifyContent='center';
		ph.style.color='#98a2b3'; ph.textContent = 'No photo';
		wrap.appendChild(ph);
	}

	// body
	const body = document.createElement('div'); body.className = 'report-body';
	const h3 = document.createElement('h3'); h3.textContent = r.type || '(jenis)';
	const loc = document.createElement('div'); loc.className = 'muted'; loc.textContent = (r.location||'') + ' • ' + formatDate(r.createdAt);
	const p = document.createElement('p'); p.textContent = r.description || '';

	// badge
	const tag = document.createElement('div'); tag.className = 'info-row';
	const badge = document.createElement('div');
	if (r.status === 'new') badge.innerHTML = `<span class="badge">Menunggu</span>`;
	else if (r.status === 'processing') badge.innerHTML = `<span class="badge warn">Dalam Proses</span>`;
	else badge.innerHTML = `<span class="badge success">Selesai</span>`;
	tag.appendChild(badge);

	body.appendChild(h3); body.appendChild(loc); body.appendChild(p); body.appendChild(tag);

	// actions: proses + view + toggle note
	const actions = document.createElement('div'); actions.className = 'actions';

	// CS cannot delete. Only a Process button to advance status.
	const nextBtn = document.createElement('button');
	nextBtn.className = 'small';
	nextBtn.textContent = (r.status === 'new') ? 'Proses' : (r.status === 'processing' ? 'Selesai' : 'Selesai');
	if (r.status === 'done') nextBtn.disabled = true;
	nextBtn.addEventListener('click', ()=> {
		const current = r.status || 'new';
		const next = (current === 'new') ? 'processing' : (current === 'processing' ? 'done' : 'done');
		r.status = next;
		if(!r.csNotes) r.csNotes = [];
		const ts = Date.now();
		const handler = (csNameInput && csNameInput.value.trim()) || 'CS';
		r.csNotes.push({ ts, handler, text: `Status: ${next}` });
		r.lastHandled = { by: handler, at: ts, status: next };
		saveReports();
		renderAll();
	});
	actions.appendChild(nextBtn);

	// view button + note toggle remain
	const viewBtn = document.createElement('button'); viewBtn.className = 'small'; viewBtn.textContent = 'Lihat';
	viewBtn.addEventListener('click', ()=> {
		const statusText = (r.status === 'done' || r.status === 'resolved') ? 'sudah diperbaiki'
			: (r.status === 'processing') ? 'sedang diperbaiki'
			: 'pending';
		alert(statusText);
	});

	const noteToggle = document.createElement('button'); noteToggle.className = 'small'; noteToggle.textContent = 'Catatan';
	actions.appendChild(viewBtn); actions.appendChild(noteToggle);

	// note area (hidden by default)
	const noteArea = document.createElement('textarea');
	noteArea.placeholder = 'Tambahkan catatan...'; noteArea.style.width = '100%'; noteArea.style.display = 'none'; noteArea.rows = 3;
	const noteSave = document.createElement('button'); noteSave.className = 'small'; noteSave.textContent = 'Simpan';
	noteSave.style.display = 'none';

	noteToggle.addEventListener('click', ()=> {
		const open = noteArea.style.display !== 'none';
		noteArea.style.display = open ? 'none' : 'block';
		noteSave.style.display = open ? 'none' : 'inline-block';
	});
	noteSave.addEventListener('click', ()=> {
		const text = (noteArea.value||'').trim();
		if(!text) { alert('Isi catatan dulu.'); return; }
		if(!r.csNotes) r.csNotes = [];
		const ts = Date.now();
		const handler = (csNameInput && csNameInput.value.trim()) || 'CS';
		r.csNotes.push({ ts, handler, text });
		r.lastHandled = { by: handler, at: ts, status: r.status };
		saveReports(); renderAll();
	});

	body.appendChild(actions);
	body.appendChild(noteArea);
	body.appendChild(noteSave);
	wrap.appendChild(body);
	return wrap;
}

// --- NEW: notifications aggregation & render ---
function renderNotifications(){
	if(!notifListEl) return;
	notifListEl.innerHTML = '';
	// collect all csNotes across reports
	const all = [];
	for(const r of reports){
		if(!r.csNotes || !r.csNotes.length) continue;
		for(const n of r.csNotes){
			all.push({
				ts: n.ts,
				handler: n.handler,
				text: n.text,
				reportId: r.id,
				title: (r.type || '') + ' • ' + (r.location || '')
			});
		}
	}
	// sort desc by ts and keep recent 10
	all.sort((a,b)=> b.ts - a.ts);
	const recent = all.slice(0, 10);
	if(recent.length === 0){
		notifListEl.innerHTML = '<div class="muted">Belum ada notifikasi.</div>';
		return;
	}
	for(const it of recent){
		const item = document.createElement('div');
		item.className = 'note-item';
		item.innerHTML = `<div class="note-time">${formatDate(it.ts)}</div><div class="note-text">${escapeHtml(it.handler)}: ${escapeHtml(it.text)}</div><div class="note-link">[${escapeHtml(it.title)}]</div>`;
		// click -> scroll to card + highlight (use bottom align)
		item.addEventListener('click', ()=>{
			const el = document.getElementById('rep_' + it.reportId);
			if(el){
				scrollCardToBottom(el);
			}
		});
		notifListEl.appendChild(item);
	}
}

// helper scroll untuk CS page (align bottom)
function scrollCardToBottom(el){
	if(!el) return;
	const rect = el.getBoundingClientRect();
	const elTop = rect.top + window.scrollY;
	const elBottom = elTop + rect.height;
	// gunakan offset agar bottom elemen sedikit naik dari tepi bawah viewport
	const offset = 48;
	const target = Math.max(0, elBottom - window.innerHeight + offset);
	window.scrollTo({ top: target, behavior: 'smooth' });
	el.classList.add('highlight');
	setTimeout(()=> el.classList.remove('highlight'), 1200);
}

function formatDate(ts){
	const d = new Date(ts);
	return d.toLocaleString();
}
function escapeHtml(s){
	if(!s) return '';
	return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

/* NAV ANIMATION (CS page) */
function fadeAndNavigateCS(href) {
  let ov = document.querySelector('.page-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.className = 'page-overlay';
    document.body.appendChild(ov);
  }
  requestAnimationFrame(() => ov.classList.add('show'));
  const delay = 420;
  setTimeout(() => { window.location.href = href; }, delay);
}

function attachNavAnimationsCS() {
  document.querySelectorAll('.js-nav').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const href = btn.dataset.href || btn.getAttribute('data-href') || 'index.html';
      fadeAndNavigateCS(href);
    });
  });
}

// run on load
attachNavAnimationsCS();
