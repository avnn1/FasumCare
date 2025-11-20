/* app.js
   Penyimpanan laporan ke localStorage (kunci: pl_reports_v1)
*/

const STORAGE_KEY = 'pl_reports_v1';

// Run main-app initialization only if this is the main page (has #listArea)
if (document.getElementById('listArea')) {
	// --- Element refs (main app only) ---
	const form = document.getElementById('reportForm');
	const photoInput = document.getElementById('photo');
	const previewArea = document.getElementById('previewArea');
	const listArea = document.getElementById('listArea');
	const countLabel = document.getElementById('countLabel');
	const filterEl = document.getElementById('filter');
	const qEl = document.getElementById('q');
	const exportBtn = document.getElementById('exportBtn');
	const importFile = document.getElementById('importFile');
	const clearBtn = document.getElementById('clearBtn');
	const emptyMsg = document.getElementById('emptyMsg');
	// stats
	const statWaiting = document.getElementById('stat-waiting');
	const statProcessing = document.getElementById('stat-processing');
	const statDone = document.getElementById('stat-done');
	// button reference
	const openFormBtn = document.getElementById('openFormBtn');

	// --- App state ---
	let reports = loadReports(); // load from localStorage on start
	renderAll();

	// --- Event listeners ---
	if (photoInput) photoInput.addEventListener('change', handlePhoto);
	if (form) form.addEventListener('submit', onSubmit);
	if (filterEl) filterEl.addEventListener('change', renderAll);
	if (qEl) qEl.addEventListener('input', renderAll);
	if (exportBtn) exportBtn.addEventListener('click', exportJSON);
	if (importFile) importFile.addEventListener('change', importJSON);
	if (clearBtn) clearBtn.addEventListener('click', () => form.reset());
	if (openFormBtn) {
		openFormBtn.addEventListener('click', () => {
			const cards = document.querySelectorAll('#listArea .report');
			if (cards && cards.length >= 2) {
				const target = cards[1];
				scrollCardToBottom(target);
			} else {
				const formCard = document.getElementById('formCard');
				if (formCard) {
					formCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
					formCard.classList.add('hover-highlight');
					setTimeout(()=> formCard.classList.remove('hover-highlight'), 1600);
				}
			}
		});
	}

	// tambahkan helper untuk scroll sehingga bagian bawah elemen mendekati bagian bawah viewport
	function scrollCardToBottom(el){
		// el: DOM element
		if(!el) return;
		const rect = el.getBoundingClientRect();
		const elTop = rect.top + window.scrollY;
		const elBottom = elTop + rect.height;
		// target so element bottom lands ~48px above viewport bottom
		const offset = 48;
		const target = Math.max(0, elBottom - window.innerHeight + offset);
		window.scrollTo({ top: target, behavior: 'smooth' });
		// highlight visual for a short time
		el.classList.add('hover-highlight');
		setTimeout(()=> el.classList.remove('hover-highlight'), 1200);
	}

	// --- Helpers: id + storage ---
	function idNow() { return 'r_' + Date.now() + '_' + Math.floor(Math.random()*1000); }

	function loadReports() {
	  try {
	    const raw = localStorage.getItem(STORAGE_KEY);
	    return raw ? JSON.parse(raw) : [];
	  } catch (err) { console.error(err); return []; }
	}

	function saveReports() {
	  try {
	    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
	    updateStats();
	    countLabel.textContent = `Total laporan: ${reports.length}`;
	  } catch (err) { console.error(err); }
	}

	// --- Photo preview & base64 store ---
	function handlePhoto(e) {
	  const file = e.target.files && e.target.files[0];
	  previewArea.innerHTML = '';
	  delete photoInput.dataset.base64;
	  if (!file) return;
	  // Batasi ukuran file untuk menghindari localStorage penuh
	  if (file.size > 1200 * 1024) { // 1200KB
	    alert('Foto terlalu besar. Gunakan foto lebih kecil.');
	    e.target.value = '';
	    return;
	  }
	  const reader = new FileReader();
	  reader.onload = () => {
	    photoInput.dataset.base64 = reader.result;
	    const img = document.createElement('img'); img.src = reader.result; img.className='report-img';
	    previewArea.appendChild(img);
	  };
	  reader.readAsDataURL(file);
	}

	// --- Form submit ---
	function onSubmit(ev) {
	  ev.preventDefault();
	  const type = document.getElementById('type').value.trim();
	  const location = document.getElementById('location').value.trim();
	  const desc = document.getElementById('desc').value.trim();
	  if (!type || !location || !desc) { alert('Lengkapi semua field.'); return; }
	  const report = {
	    id: idNow(),
	    type, location, desc,
	    photo: photoInput.dataset.base64 || null,
	    status: 'new',
	    createdAt: Date.now()
	  };
	  reports.unshift(report);
	  saveReports();
	  renderAll();
	  form.reset();
	  previewArea.innerHTML = '';
	  delete photoInput.dataset.base64;
	}

	// --- Render list ---
	function renderAll() {
	  listArea.innerHTML = '';
	  const q = (qEl && qEl.value || '').trim().toLowerCase();
	  const filter = (filterEl && filterEl.value) || 'all';
	  const filtered = reports.filter(r => {
	    if (filter !== 'all' && r.status !== filter) return false;
	    if (q) {
	      return (r.location||'').toLowerCase().includes(q) || (r.desc||'').toLowerCase().includes(q) || (r.type||'').toLowerCase().includes(q);
	    }
	    return true;
	  });
	  if (filtered.length === 0) emptyMsg.style.display = 'block'; else emptyMsg.style.display = 'none';
	  filtered.forEach(r => listArea.appendChild(renderReportCard(r)));
	  updateStats();
	  countLabel.textContent = `Total laporan: ${reports.length}`;
	}

	function renderReportCard(r) {
	  const wrap = document.createElement('div');
	  wrap.className = 'report';
	  // beri id agar dapat discroll/di-highlight dari notifikasi / tombol
	  wrap.id = 'rep_' + r.id;

	  // image top
	  if (r.photo) {
	    const img = document.createElement('img');
	    img.src = r.photo;
	    img.className = 'report-img';
	    wrap.appendChild(img);
	  } else {
	    const place = document.createElement('div');
	    place.className = 'report-img';
	    place.style.background = '#f2f5f8';
	    place.style.display='flex';
	    place.style.alignItems='center';
	    place.style.justifyContent='center';
	    place.style.color='#98a2b3';
	    place.textContent='No photo';
	    wrap.appendChild(place);
	  }

	  const body = document.createElement('div');
	  body.className = 'report-body';
	  const h3 = document.createElement('h3'); h3.textContent = r.type;
	  const loc = document.createElement('div'); loc.className='muted'; loc.textContent = r.location + ' • ' + new Date(r.createdAt).toLocaleDateString();
	  const p = document.createElement('p'); p.textContent = r.desc;
	  const tag = document.createElement('div'); tag.className='info-row';
	  const badge = document.createElement('div');
	  if (r.status === 'new') badge.innerHTML = `<span class="badge">Menunggu</span>`;
	  else if (r.status === 'processing') badge.innerHTML = `<span class="badge warn">Dalam Proses</span>`;
	  else badge.innerHTML = `<span class="badge success">Selesai</span>`;
	  tag.appendChild(badge);

	  body.appendChild(h3);
	  body.appendChild(loc);
	  body.appendChild(p);
	  body.appendChild(tag);

	  const actions = document.createElement('div'); actions.className='actions';
	  const nextBtn = document.createElement('button'); nextBtn.className='small'; nextBtn.textContent = (r.status==='new') ? 'Proses' : (r.status==='processing' ? 'Selesai' : 'Selesai'); 
	  if (r.status === 'done') nextBtn.disabled = true;
	  nextBtn.addEventListener('click', ()=> changeStatus(r.id));
	  const viewBtn = document.createElement('button'); viewBtn.className='small'; viewBtn.textContent='Lihat';
	  viewBtn.addEventListener('click', ()=> {
	    const statusText = (r.status === 'done') ? 'sudah di perbaiki'
	      : (r.status === 'processing') ? 'sedang di benarkan'
	      : 'pending';
	    alert(statusText);
	  });
	  actions.appendChild(nextBtn);
	  actions.appendChild(viewBtn);

	  body.appendChild(actions);
	  wrap.appendChild(body);
	
	  return wrap;
	}

	// --- Status change ---
	function changeStatus(id) {
	  reports = reports.map(r => {
	    if (r.id !== id) return r;
	    if (r.status === 'new') r.status = 'processing';
	    else if (r.status === 'processing') r.status = 'done';
	    return r;
	  });
	  saveReports();
	  renderAll();
	}

	// --- Update stats ---
	function updateStats() {
	  const waiting = reports.filter(r=> r.status === 'new').length;
	  const processing = reports.filter(r=> r.status === 'processing').length;
	  const done = reports.filter(r=> r.status === 'done').length;
	  if (statWaiting) statWaiting.textContent = waiting;
	  if (statProcessing) statProcessing.textContent = processing;
	  if (statDone) statDone.textContent = done;
	}

	// --- Export / Import JSON ---
	function exportJSON() {
	  const data = JSON.stringify(reports, null, 2);
	  const blob = new Blob([data], { type: 'application/json' });
	  const url = URL.createObjectURL(blob);
	  const a = document.createElement('a');
	  a.href = url; a.download = 'laporan_fasum.json'; a.click();
	  URL.revokeObjectURL(url);
	}
	function importJSON(e) {
	  const file = e.target.files && e.target.files[0];
	  if (!file) return;
	  const reader = new FileReader();
	  reader.onload = () => {
	    try {
	      const parsed = JSON.parse(reader.result);
	      if (!Array.isArray(parsed)) throw new Error('Format tidak valid');
	      const existing = new Set(reports.map(r=>r.id));
	      parsed.forEach(it => { if (!it.id) it.id = idNow(); if (!existing.has(it.id)) reports.push(it); });
	      saveReports(); renderAll();
	      alert('Import selesai');
	    } catch (err) { alert('Import gagal: ' + err.message); }
	  };
	  reader.readAsText(file);
	  importFile.value = '';
	}

	// --- new: listen storage events so pages sync in real-time ---
	window.addEventListener('storage', (e) => {
		if (e.key === STORAGE_KEY) {
			try {
				const updated = JSON.parse(e.newValue || '[]');
				// if main app area
				if (typeof reports !== 'undefined') {
					reports = updated;
					renderAll();
				}
				// if index migrated area present, it will attach its own listener inside IIFE
			} catch(e){/*ignore*/ }
		}
	});

	// --- Optional: helper dev functions (bisa dipanggil dari console) ---
	window.pl_getReports = () => JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
	window.pl_clearReports = () => { localStorage.removeItem(STORAGE_KEY); reports = []; renderAll(); alert('Local storage dihapus.'); };
	// --- Ensure at least one sample to help demo (only if empty) ---
	// No automatic seeding: leave reports empty if localStorage has nothing.
	// (User-submitted reports will be added via form and persisted to localStorage.)
}

/* NAV ANIMATION: fade overlay then navigate (index page) */
function fadeAndNavigate(href) {
  let ov = document.querySelector('.page-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.className = 'page-overlay';
    document.body.appendChild(ov);
  }
  // start transition on next frame
  requestAnimationFrame(() => ov.classList.add('show'));
  const delay = 420; // match CSS .42s
  setTimeout(() => { window.location.href = href; }, delay);
}

function attachNavAnimations() {
  document.querySelectorAll('.js-nav').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const href = btn.dataset.href || btn.getAttribute('data-href') || 'index.html';
      fadeAndNavigate(href);
    });
  });
}

// attach after DOM ready
attachNavAnimations();

/* --- Migrated index page script: only run when index DOM exists --- */
(function(){
  // run only on index page where #reportsList exists
  function isIndexPage(){ return !!document.getElementById('reportsList'); }
  if (!isIndexPage()) return;

  // expose whether this page is the CS page (used by template to choose button behavior)
  window._isCS = document && document.body && document.body.classList && document.body.classList.contains('cs-page');

  // use same STORAGE_KEY as main app; load persisted reports
  let reports_idx = [];
  function loadFromStorage() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch(e){ return []; }
  }

  // MIGRATE old key (if any) -> STORAGE_KEY, avoid duplicates and normalize status
  (function migrateOldKeyAndNormalize(){
    const OLD_KEY = 'pl_reports_v1_index';
    try {
      // load current (new key) and old key
      const cur = loadFromStorage();
      const oldRaw = localStorage.getItem(OLD_KEY);
      if (oldRaw) {
        const oldArr = JSON.parse(oldRaw || '[]');
        const existing = new Set(cur.map(x => x.id));
        for (const it of (Array.isArray(oldArr) ? oldArr : [])) {
          if (it && it.id && !existing.has(it.id)) cur.push(it);
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cur));
        localStorage.removeItem(OLD_KEY);
      }
      // normalize any legacy statuses & ensure createdAt
      for (const r of cur) {
        if (!r) continue;
        // map legacy -> canonical
        if (r.status === 'pending') r.status = 'new';
        else if (r.status === 'in-progress') r.status = 'processing';
        else if (r.status === 'resolved') r.status = 'done';
        // ensure numeric createdAt exists
        if (!r.createdAt) {
          if (r.date) {
            const t = Date.parse(r.date);
            r.createdAt = isNaN(t) ? Date.now() : t;
          } else {
            r.createdAt = Date.now();
          }
        }
      }
      // persist normalized dataset
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cur));
      reports_idx = cur;
    } catch (err) {
      reports_idx = loadFromStorage();
    }
  })();

  reports_idx = loadFromStorage();

  // listen for external changes (real-time sync across tabs/pages)
  window.addEventListener('storage', (evt) => {
    if (evt.key === STORAGE_KEY) {
      reports_idx = loadFromStorage();
      renderReports();
      updateStats();
    }
  });

  const statusConfig = {
    'new': { label: 'Menunggu', class: 'badge-pending' },
    'processing': { label: 'Dalam Proses', class: 'badge-in-progress' },
    'done': { label: 'Selesai', class: 'badge-resolved' }
  };

  // Modal control
  function openModal(){ document.getElementById('reportModal').classList.add('show'); }
  function closeModal(){ document.getElementById('reportModal').classList.remove('show'); document.getElementById('reportForm').reset(); }
  window.openModal = openModal; window.closeModal = closeModal;

  // helper: read File -> DataURL (promise)
  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file'));
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
  }

  // Submit report (async now to support file -> base64)
  async function submitReport(e){
    e.preventDefault();
    // read file input if present
    let imageData = '';
    const fileEl = document.getElementById('imageFile');
    if (fileEl && fileEl.files && fileEl.files[0]) {
      try {
        imageData = await readFileAsDataURL(fileEl.files[0]);
      } catch(err) {
        console.error(err);
        alert('Gagal membaca foto. Coba lagi atau gunakan tanpa foto.');
        return;
      }
    }
    const now = Date.now();
    const newReport = {
      id: Date.now().toString(),
      title: document.getElementById('title').value,
      category: document.getElementById('category').value,
      location: document.getElementById('location').value,
      description: document.getElementById('description').value,
      imageUrl: imageData || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800',
      status: 'new',               // canonical
      date: new Date(now).toISOString().split('T')[0], // keep legacy-friendly date string
      createdAt: now,
      reporterName: document.getElementById('reporterName').value
    };
    reports_idx.unshift(newReport);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(reports_idx)); } catch(e){/*ignore*/}
    closeModal();
    renderReports();
    updateStats();
  }
  // expose for form onsubmit attribute in index.html
  window.submitReport = submitReport;

  function updateStatus(id,newStatus){
    const i = reports_idx.findIndex(r=>r.id===id);
    if (i!==-1){
      // accept legacy status names too, map to canonical
      if (newStatus === 'pending') newStatus = 'new';
      else if (newStatus === 'in-progress') newStatus = 'processing';
      else if (newStatus === 'resolved') newStatus = 'done';
      reports_idx[i].status = newStatus;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(reports_idx)); } catch(e){/*ignore*/}
      renderReports();
      updateStats();
    }
  }
  window.updateStatus = updateStatus;

  function updateStats(){
    const pending = reports_idx.filter(r=>r.status==='new').length;
    const inProgress = reports_idx.filter(r=>r.status==='processing').length;
    const resolved = reports_idx.filter(r=>r.status==='done').length;
    const elPending = document.getElementById('stat-pending');
    const elIn = document.getElementById('stat-in-progress');
    const elResolved = document.getElementById('stat-resolved');
    if(elPending) elPending.textContent = pending;
    if(elIn) elIn.textContent = inProgress;
    if(elResolved) elResolved.textContent = resolved;
  }

  function formatDate(dateString){
    // accept timestamp or ISO date string (or legacy date)
    const date = (typeof dateString === 'number') ? new Date(dateString) : new Date(dateString);
    return isNaN(date.getTime()) ? '' : date.toLocaleDateString('id-ID',{ day:'numeric', month:'long', year:'numeric' });
  }

  function renderReports(){
    const searchQuery = (document.getElementById('searchInput') && document.getElementById('searchInput').value || '').toLowerCase();
    const filterStatus = (document.getElementById('filterStatus') && document.getElementById('filterStatus').value) || 'all';
    const filtered = reports_idx.filter(report=>{
      // be defensive: some reports come from main app (use 'type' not 'title')
      const titleText = (report.title || report.type || '').toString().toLowerCase();
      const locationText = (report.location || '').toString().toLowerCase();
      const matchesSearch = titleText.includes(searchQuery) || locationText.includes(searchQuery);
      const matchesStatus = filterStatus === 'all' || (report.status || '').toString() === filterStatus;
      return matchesSearch && matchesStatus;
    });
    const reportsList = document.getElementById('reportsList');
    const noReports = document.getElementById('noReports');
    if(!reportsList) return;
    if(filtered.length===0){ reportsList.innerHTML=''; if(noReports) noReports.style.display='block'; return; }
    if(noReports) noReports.style.display='none';
    reportsList.innerHTML = filtered.map(report => `
      <div class="card">
        <div class="aspect-video relative overflow-hidden bg-slate-200"><img src="${report.imageUrl}" alt="${report.title}" class="w-full h-full object-cover" onerror="this.src='https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800'"/></div>
        <div class="p-6">
          <div class="flex items-start justify-between gap-2 mb-4">
            <h3 class="line-clamp-2 flex-1">${report.title}</h3>
            <span class="badge ${statusConfig[report.status].class}">${statusConfig[report.status].label}</span>
          </div>
          <div class="space-y-2 text-slate-600 mb-4">
            <div class="flex items-center gap-2"><svg class="icon flex-shrink-0" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg><span class="line-clamp-1 text-sm">${report.location}</span></div>
            <div class="flex items-center gap-2"><svg class="icon flex-shrink-0" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line></svg><span class="text-sm">${formatDate(report.createdAt || report.date)}</span></div>
            <div class="flex items-center gap-2"><svg class="icon flex-shrink-0" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg><span class="line-clamp-1 text-sm">${report.reporterName || ''}</span></div>
          </div>
          <div class="mb-3"><span class="inline-block px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm">${report.category || ''}</span></div>
          <p class="text-slate-600 line-clamp-3 mb-4 text-sm">${report.description}</p>
          <!-- dynamic button: if on CS page -> process (advance status); otherwise user page -> delete -->
          <div style="margin-top:8px;">
            <button class="btn ${window._isCS ? '' : 'btn-danger'}" onclick="${window._isCS ? `processIndexReport('${report.id}')` : `deleteIndexReport('${report.id}')`}" ${report.status === 'done' && window._isCS ? 'disabled' : ''}>
              ${window._isCS ? (report.status === 'new' ? 'Proses' : (report.status === 'processing' ? 'Selesai' : 'Selesai')) : 'Hapus'}
            </button>
          </div>
        </div>
      </div>
    `).join('');
  }
 
  // delete helper for index page reports (user can remove their own report)
  window.deleteIndexReport = function(id){
    if(!confirm('Hapus laporan ini?')) return;
    reports_idx = reports_idx.filter(r => r.id !== id);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(reports_idx)); } catch(e){/*ignore*/}
    renderReports();
    updateStats();
  };

  // process helper for index page when viewing as CS (advance status new->processing->done)
  window.processIndexReport = function(id){
    const i = reports_idx.findIndex(r => r.id === id);
    if (i === -1) return;
    const cur = (reports_idx[i].status || 'new');
    const next = (cur === 'new') ? 'processing' : (cur === 'processing' ? 'done' : 'done');
    reports_idx[i].status = next;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(reports_idx)); } catch(e){/*ignore*/}
    renderReports();
    updateStats();
  };

  function filterReports(){ renderReports(); }

  // close modal by clicking outside
  window.addEventListener('click', function(event){
    const modal = document.getElementById('reportModal');
    if (modal && event.target === modal) closeModal();
  });

  // wire up global functions used by markup (if form uses onsubmit attr)
  window.filterReports = filterReports;
  window.renderReports = renderReports;
  window.updateStats = updateStats;

  // initial render
  renderReports();
  updateStats();
})();
