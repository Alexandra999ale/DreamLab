
/* DreamLab™ — aplicația demonstrativă
   Navigare, biblioteci, căutare, filtre și date salvate local.
   Funcțiile AI, dispozitivul și colaborarea online sunt simulări. */

'use strict';

const STORAGE = {
  dreams: 'dreamlab_dreams',
  journal: 'dreamlab_journal',
  favorites: 'dreamlab_favorites',
  profile: 'dreamlab_profile'
};

function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch (error) {
    console.warn('Date locale invalide pentru', key, error);
    return fallback;
  }
}

let dreams = readStorage(STORAGE.dreams, []);
let journals = readStorage(STORAGE.journal, []);
let libraryFavorites = readStorage(STORAGE.favorites, []);
let currentDream = null;
let connected = false;
let activeMode = 'Standard Mode';
/* DREAM CALENDAR */

let calendarDate = new Date();
let selectedCalendarDate = getLocalDateString(new Date());

function getLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getJournalDate(entry) {
  if (entry.dateISO) return entry.dateISO;

  // Pentru însemnările vechi folosim data salvării din ID.
  if (entry.id && Number.isFinite(Number(entry.id))) {
    return getLocalDateString(new Date(Number(entry.id)));
  }

  return null;
}

function changeCalendarMonth(direction) {
  calendarDate = new Date(
    calendarDate.getFullYear(),
    calendarDate.getMonth() + direction,
    1
  );

  renderCalendar();
}
function goToCalendarToday() {
  const today = new Date();

  calendarDate = new Date(today.getFullYear(), today.getMonth(), 1);
  selectedCalendarDate = getLocalDateString(today);

  const dateInput = document.getElementById('calendarEntryDate');
  if (dateInput) dateInput.value = selectedCalendarDate;

  renderCalendar();
}
function selectCalendarDay(date) {
  selectedCalendarDate = date;

  const input = document.getElementById('calendarEntryDate');
  if (input) input.value = date;

  renderCalendar();
  renderCalendarEntries();
}

function renderCalendar() {
  const daysContainer = document.getElementById('calendarDays');
  const monthLabel = document.getElementById('calendarMonthLabel');

  if (!daysContainer || !monthLabel) return;

  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();

  monthLabel.textContent = calendarDate.toLocaleDateString('ro-RO', {
    month: 'long',
    year: 'numeric'
  });

  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Calendarul începe cu luni.
  const startOffset = (firstDay.getDay() + 6) % 7;

  const today = getLocalDateString(new Date());

  const datesWithEntries = new Set(
    journals.map(getJournalDate).filter(Boolean)
  );

  let html = '';

  for (let i = 0; i < startOffset; i++) {
    html += '<div class="calendar-day empty-day" aria-hidden="true"></div>';
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = getLocalDateString(new Date(year, month, day));
    const isToday = date === today;
    const isSelected = date === selectedCalendarDate;
    const hasEntry = datesWithEntries.has(date);

    const classes = [
      'calendar-day',
      isToday ? 'today' : '',
      isSelected ? 'selected' : '',
      hasEntry ? 'has-entry' : ''
    ].filter(Boolean).join(' ');

    html += `
      <button
        type="button"
        class="${classes}"
        onclick="selectCalendarDay('${date}')"
        aria-label="${day}"
        aria-pressed="${isSelected}"
        title="${hasEntry ? 'Ai însemnări în această zi' : 'Selectează ziua'}"
      >${day}</button>
    `;
  }

  daysContainer.innerHTML = html;
  renderCalendarEntries();
}

function renderCalendarEntries() {
  const dateLabel = document.getElementById('calendarSelectedDate');
  const container = document.getElementById('calendarDayEntries');

  if (!dateLabel || !container) return;

  const date = new Date(selectedCalendarDate + 'T12:00:00');

  dateLabel.textContent = date.toLocaleDateString('ro-RO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const entries = journals.filter(
    entry => getJournalDate(entry) === selectedCalendarDate
  );

  container.innerHTML = entries.length
    ? entries.map(entry => `
        <div class="calendar-entry">
          <h3>${escapeHTML(entry.title)}</h3>
          <p>${escapeHTML(entry.body)}</p>
          <button
            class="ghost"
            type="button"
            onclick="deleteJournal(${Number(entry.id)})"
          >Șterge însemnarea</button>
        </div>
      `).join('')
    : '<div class="empty">Nu ai însemnări salvate în această zi.</div>';
}

function saveCalendarJournal() {
  const date = document.getElementById('calendarEntryDate')?.value || '';
  const title = document.getElementById('calendarEntryTitle')?.value.trim() || '';
  const body = document.getElementById('calendarEntryText')?.value.trim() || '';

  if (!date || !title || !body) {
    notify('Completează data, titlul și însemnarea.');
    return;
  }

  const entry = {
    id: Date.now(),
    title,
    body,
    date: new Date(date + 'T12:00:00').toLocaleString('ro-RO'),
    dateISO: date
  };

  journals.unshift(entry);

  if (persist(STORAGE.journal, journals)) {
    document.getElementById('calendarEntryTitle').value = '';
    document.getElementById('calendarEntryText').value = '';

    selectedCalendarDate = date;
    calendarDate = new Date(date + 'T12:00:00');

    renderJournals();
    renderCalendar();
    notify('Însemnarea a fost salvată în jurnal și calendar.');
  } else {
    journals = journals.filter(item => item.id !== entry.id);
  }
}
const books = [
  { title:'Mândrie și prejudecată', author:'Jane Austen', genre:'romance', label:'Romance', year:1813, description:'O poveste despre iubire, orgoliu și alegeri care schimbă destine.', cover:'cover-rose', search:'mandrie prejudecata jane austen romance clasic iubire' },
  { title:'Crimă și pedeapsă', author:'F. M. Dostoievski', genre:'classic', label:'Psihologic', year:1866, description:'O explorare profundă a conștiinței, vinovăției și naturii umane.', cover:'cover-night', search:'crima pedeapsa dostoevsky dostoevski psihologic clasic' },
  { title:'Alice în Țara Minunilor', author:'Lewis Carroll', genre:'fantasy', label:'Fantasy', year:1865, description:'O lume suprarealistă în care imposibilul devine posibil.', cover:'cover-lilac', search:'alice tara minunilor lewis carroll fantasy' },
  { title:'La răscruce de vânturi', author:'Emily Brontë', genre:'romance', label:'Romance', year:1847, description:'O poveste intensă despre pasiune, dor și legături imposibil de uitat.', cover:'cover-plum', search:'rascruce vanturi emily bronte romance' },
  { title:'Portretul lui Dorian Gray', author:'Oscar Wilde', genre:'mystery', label:'Gothic', year:1890, description:'Un univers gotic despre frumusețe, identitate și secrete.', cover:'cover-gold', search:'portret dorian gray oscar wilde gothic mister' },
  { title:'Micul Prinț', author:'Antoine de Saint-Exupéry', genre:'fantasy', label:'Fantasy', year:1943, description:'O călătorie poetică printre stele, prietenie și sensul vieții.', cover:'cover-blue', search:'micul print antoine saint exupery fantasy' },
  { title:'Jane Eyre', author:'Charlotte Brontë', genre:'romance', label:'Romance', year:1847, description:'O poveste despre independență, iubire și puterea de a-ți păstra identitatea.', cover:'cover-plum', search:'jane eyre charlotte bronte romance' },
  { title:'Frankenstein', author:'Mary Shelley', genre:'fantasy', label:'Gothic', year:1818, description:'O reflecție întunecată asupra creației, responsabilității și singurătății.', cover:'cover-night', search:'frankenstein mary shelley fantasy gothic' },
  { title:'Marele Gatsby', author:'F. Scott Fitzgerald', genre:'classic', label:'Clasic', year:1925, description:'O lume elegantă, construită în jurul visurilor, iubirii și iluziilor.', cover:'cover-gold', search:'marele gatsby fitzgerald clasic' }
];

const movies = [
  { title:'Pride & Prejudice', genre:'romance', label:'Romance', year:2005, description:'O poveste elegantă despre iubire, orgoliu și a doua șansă.', cover:'cover-rose', search:'pride prejudice mandrie prejudecata romance jane austen' },
  { title:'The Grand Budapest Hotel', genre:'comedy', label:'Comedie', year:2014, description:'Un hotel excentric, personaje memorabile și o aventură stilizată.', cover:'cover-plum', search:'grand budapest hotel comedie aventura' },
  { title:'Interstellar', genre:'scifi', label:'Science-fiction', year:2014, description:'O călătorie cosmică despre timp, explorare și legături umane.', cover:'cover-blue', search:'interstellar science fiction cosmic spatiu' },
  { title:'Harry Potter și Piatra Filozofală', genre:'fantasy', label:'Fantasy', year:2001, description:'Descoperirea unei lumi magice și începutul unei aventuri extraordinare.', cover:'cover-lilac', search:'harry potter piatra filozofala fantasy magie' },
  { title:'La La Land', genre:'romance', label:'Romance', year:2016, description:'Muzică, ambiție și o poveste de iubire în Los Angeles.', cover:'cover-gold', search:'la la land romance muzical' },
  { title:'Knives Out', genre:'mystery', label:'Mister', year:2019, description:'O reuniune de familie devine un puzzle plin de secrete.', cover:'cover-night', search:'knives out mister detectiv crima' },
  { title:'Avatar', genre:'scifi', label:'Science-fiction', year:2009, description:'Un univers spectaculos, natură luxuriantă și o lume necunoscută.', cover:'cover-blue', search:'avatar science fiction aventura pandora' },
  { title:'The Chronicles of Narnia', genre:'fantasy', label:'Fantasy', year:2005, description:'O trecere spre un tărâm fantastic, plin de magie și mister.', cover:'cover-lilac', search:'chronicles narnia fantasy magie' }
];

function persist(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('Nu s-au putut salva datele:', error);
    notify('Nu am putut salva datele pe acest dispozitiv.');
    return false;
  }
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[char]);
}

function notify(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.style.display = 'block';
  clearTimeout(window.dreamLabToastTimer);
  window.dreamLabToastTimer = setTimeout(() => {
    toast.style.display = 'none';
  }, 2800);
}

/* MENIU LATERAL */

function toggleSidebar() {
  const isOpen = document.body.classList.contains('sidebar-open');

  if (isOpen) {
    closeSidebar();
  } else {
    document.body.classList.add('sidebar-open');

    const button = document.getElementById('menuToggle');
    if (button) {
      button.setAttribute('aria-expanded', 'true');
      button.setAttribute('aria-label', 'Închide meniul');
    }
  }
}

function closeSidebar() {
  document.body.classList.remove('sidebar-open');

  const button = document.getElementById('menuToggle');
  if (button) {
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Deschide meniul');
  }
}

/* Închide meniul când apeși Escape */
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeSidebar();
  }
});

/* NAVIGARE */

function showPage(id) {
  const target = document.getElementById(id);
  if (!target || !target.classList.contains('page')) {
    console.warn('Secțiunea nu există:', id);
    return;
  }

  closeSidebar();

  document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
  target.classList.add('active');

  document.querySelectorAll('[data-page]').forEach(button => {
    const active = button.dataset.page === id;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (id === 'mydreams' || id === 'home') renderDreams();
  if (id === 'journal') renderJournals();
if (id === 'calendar') {
  renderCalendar();

  const dateInput = document.getElementById('calendarEntryDate');
  if (dateInput && !dateInput.value) {
    dateInput.value = selectedCalendarDate;
  }
}
  // PAGINA FAVORITE
  if (id === 'favorites') renderFavorites();

  if (id === 'books') {
    renderBooks();
    restoreFavorites();
  }

  if (id === 'movies') {
  ensureMovieControls();
  renderMovies();
  restoreFavorites();
}

if (id === 'profile') renderSubscriptionUI();
if (id === 'subscription') renderSubscriptionUI();
if (id === 'billingHistory') renderBillingHistory();
if (id === 'checkout') updateCheckoutSummary();

}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-page]').forEach(button => {
    button.addEventListener('click', () => showPage(button.dataset.page));
  });

  ['bookSearch', 'movieSearch'].forEach(id => {
    const input = document.getElementById(id);
    if (input) input.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        filterLibrary(id === 'bookSearch' ? 'books' : 'movies');
      }
    });
  });

  renderDreams();
  renderJournals();
  ensureBookControls();
  renderBooks();
  ensureMovieControls();
  renderMovies();
  restoreFavorites();

  // Actualizează numărul de favorite la încărcarea site-ului
  updateFavoritesBadge();
});

/* DREAM AI STUDIO */
function generateDream() {
  const get = id => document.getElementById(id);
  const title = get('dreamTitle')?.value.trim() || 'Universul visului meu';
  const prompt = get('dreamPrompt')?.value.trim() || '';
  const setting = get('dreamSetting')?.value || 'un univers imaginar';
  const atmosphere = get('dreamAtmosphere')?.value || 'Dreamy';
  const emotion = get('dreamEmotion')?.value || 'Liniște și relaxare';
  const style = get('dreamStyle')?.value || 'Cinematic';
  const characters = get('dreamCharacters')?.value.trim() || '';
  const duration = get('dreamDuration')?.value || '20 minute';
  const mode = get('dreamMode')?.value || 'Relax';

  currentDream = {
    title, prompt, setting, atmosphere, emotion, style,
    characters, duration, mode,
    date: new Date().toLocaleDateString('ro-RO')
  };

  if (get('previewTitle')) get('previewTitle').textContent = title;
  if (get('previewText')) {
    get('previewText').textContent =
      (prompt ? prompt + ' ' : '') +
      'Experiența se desfășoară în ' + setting +
      ', într-o atmosferă ' + atmosphere +
      '. Emoția principală este ' + emotion.toLowerCase() +
      '. Stilul ales este ' + style +
      (characters ? '. Personaje și elemente speciale: ' + characters : '') +
      '. Durată: ' + duration + '. Mod: ' + mode +
      '. Aceasta este o previzualizare demonstrativă a scenariului.';
  }

  const details = [
    ['Univers', setting], ['Atmosferă', atmosphere], ['Emoție', emotion],
    ['Stil', style], ['Durată', duration], ['Mod', mode]
  ];

  const detailsNode = get('previewDetails');
  if (detailsNode) {
    detailsNode.innerHTML = details.map(([label, value]) =>
      `<div class="preview-detail"><span>${escapeHTML(label)}</span><strong>${escapeHTML(value)}</strong></div>`
    ).join('');
  }

  const preview = get('dreamPreview');
  if (preview) {
    preview.style.display = 'block';
    preview.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  notify('Previzualizarea experienței este pregătită.');
}

function saveDream() {
  if (!currentDream) {
    notify('Creează mai întâi o previzualizare a visului.');
    return;
  }

  dreams.unshift({ ...currentDream, id: Date.now() });

  if (persist(STORAGE.dreams, dreams)) {
    renderDreams();
    notify('Visul tău a fost salvat.');
  }
}

function renderDreams() {
  const count = document.getElementById('dreamCount');
  if (count) count.textContent = dreams.length;

  const library = document.getElementById('dreamLibrary');
  if (library) {
    library.innerHTML = dreams.length
      ? dreams.map(d => `<div class="dream-card"><div class="dream-thumb">☾</div><div style="flex:1"><h3>${escapeHTML(d.title)}</h3><p>${escapeHTML(d.setting)} · ${escapeHTML(d.atmosphere)} · ${escapeHTML(d.date)}</p></div><button class="ghost" onclick="remakeDream(${Number(d.id)})">Refă visul</button><button class="favorite-btn" onclick="deleteDream(${Number(d.id)})" aria-label="Șterge visul">×</button></div>`).join('')
      : '<div class="empty">Nu ai încă vise salvate. Creează prima ta experiență.</div>';
  }

  const recent = document.getElementById('recentDreams');
  if (recent) {
    recent.innerHTML = dreams.length
      ? dreams.slice(0, 3).map(d => `<div class="dream-card"><div class="dream-thumb">✧</div><div><h3>${escapeHTML(d.title)}</h3><p>${escapeHTML(d.setting)} · ${escapeHTML(d.date)}</p></div></div>`).join('')
      : '<div class="empty">Colecția ta de vise își așteaptă prima poveste.</div>';
  }
}

function deleteDream(id) {
  if (!confirm('Sigur vrei să ștergi acest vis?')) return;
  dreams = dreams.filter(d => Number(d.id) !== Number(id));
  persist(STORAGE.dreams, dreams);
  renderDreams();
  notify('Visul a fost șters.');
}

function remakeDream(id) {
  const dream = dreams.find(item => Number(item.id) === Number(id));
  if (!dream) return;

  const fields = {
    dreamTitle: dream.title, dreamPrompt: dream.prompt || '',
    dreamSetting: dream.setting, dreamAtmosphere: dream.atmosphere,
    dreamEmotion: dream.emotion || 'Liniște și relaxare',
    dreamStyle: dream.style || 'Cinematic',
    dreamCharacters: dream.characters || '',
    dreamDuration: dream.duration || '20 minute',
    dreamMode: dream.mode || 'Relax'
  };

  Object.entries(fields).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.value = value;
  });

  currentDream = { ...dream };
  showPage('create');
  notify('Visul a fost încărcat. Îl poți modifica.');
}

function sendToPillow() {
  if (!currentDream) {
    notify('Creează mai întâi o previzualizare a visului.');
    return;
  }

  showPage('device');
  notify('Demo: scenariul este pregătit pentru pernă.');
}

function selectUniverse(name) {
  const title = document.getElementById('dreamTitle');
  const prompt = document.getElementById('dreamPrompt');

  if (title) title.value = name;
  if (prompt) prompt.value = 'Creează o experiență personalizată inspirată de ' + name + '. Lasă-mă să explorez atmosfera, personajele și povestea.';

  showPage('create');
  notify('Univers selectat. Personalizează-ți experiența.');
}

function moodChoice(mood) {
  const moods = {
    Peaceful: { title:'Vis liniștit', atmosphere:'Peaceful', label:'liniștită' },
    Romantic: { title:'Vis romantic', atmosphere:'Romantic', label:'romantică' },
    Happy: { title:'Vis plin de bucurie', atmosphere:'Magical', label:'plină de bucurie' },
    Adventurous: { title:'Vis aventuros', atmosphere:'Adventurous', label:'aventuroasă' },
    Magical: { title:'Vis magic', atmosphere:'Magical', label:'magică' },
    Nostalgic: { title:'Vis nostalgic', atmosphere:'Nostalgic', label:'nostalgică' }
  };

  const selected = moods[mood] || moods.Magical;
  document.getElementById('dreamTitle').value = selected.title;
  document.getElementById('dreamAtmosphere').value = selected.atmosphere;
  document.getElementById('dreamPrompt').value = 'Creează o experiență care surprinde o atmosferă ' + selected.label + '.';

  showPage('create');
  notify('Starea „' + selected.label + '” a fost selectată.');
}

function useExperience(name) {
  selectUniverse(name);
}

/* DREAM TOGETHER — simulare locală */
function createTogether() {
  const title = document.getElementById('togetherTitle')?.value.trim() || 'Visul nostru comun';
  const friend = document.getElementById('friendName')?.value.trim() || '';
  const world = document.getElementById('togetherWorld')?.value || 'Aventură fantastică';

  document.getElementById('dreamTitle').value = title;
  document.getElementById('dreamPrompt').value = 'O experiență colaborativă în universul: ' + world + '.';

  showPage('create');
  notify(friend ? 'Invitație demonstrativă pregătită pentru ' + friend + '.' : 'Scenariul comun a fost pregătit.');
}

/* JURNAL */

function saveJournal() {
  const title = document.getElementById('journalTitle')?.value.trim() || '';
  const body = document.getElementById('journalText')?.value.trim() || '';

  if (!title || !body) {
    notify('Adaugă un titlu și o însemnare.');
    return;
  }

  const now = new Date();

  const entry = {
    id: Date.now(),
    title,
    body,
    date: now.toLocaleString('ro-RO'),
    dateISO: getLocalDateString(now)
  };

  journals.unshift(entry);

  if (persist(STORAGE.journal, journals)) {
    document.getElementById('journalTitle').value = '';
    document.getElementById('journalText').value = '';

    renderJournals();
    renderCalendar();
    notify('Însemnarea a fost salvată.');
  } else {
    journals = journals.filter(item => item.id !== entry.id);
  }
}

function renderJournals() {
  const container = document.getElementById('journalEntries');
  if (!container) return;

  container.innerHTML = journals.length
    ? journals.map(j => `
        <div class="list-item">
          <div class="row">
            <h3>${escapeHTML(j.title)}</h3>
            <span class="small">${escapeHTML(j.date)}</span>
          </div>
          <p class="subtitle">${escapeHTML(j.body)}</p>
          <button class="ghost" onclick="deleteJournal(${Number(j.id)})">Șterge</button>
        </div>
      `).join('')
    : '<div class="empty">Jurnalul tău privat este gol.</div>';
}

function deleteJournal(id) {
  if (!confirm('Sigur vrei să ștergi această însemnare?')) return;

  const previousJournals = journals;
  journals = journals.filter(item => Number(item.id) !== Number(id));

  if (persist(STORAGE.journal, journals)) {
    renderJournals();
    renderCalendar();
    notify('Însemnarea a fost ștearsă.');
  } else {
    journals = previousJournals;
  }
}

/* BIBLIOTECI: CĂRȚI ȘI FILME */

function ensureBookControls() {
  const section = document.getElementById('books');
  const input = document.getElementById('bookSearch');
  if (!section || !input || document.getElementById('bookSearchButton')) return;

  const wrap = document.createElement('div');
  wrap.className = 'library-search-wrap';
  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(input);

  const button = document.createElement('button');
  button.id = 'bookSearchButton';
  button.className = 'primary';
  button.type = 'button';
  button.textContent = 'Caută';
  button.addEventListener('click', () => filterLibrary('books'));
  wrap.appendChild(button);

  const count = document.getElementById('bookCount');
  if (count) count.textContent = books.length + ' cărți';
}

function ensureMovieControls() {
  const section = document.getElementById('movies');
  if (!section || document.getElementById('movieSearch')) return;

  const toolbar = document.createElement('div');
  toolbar.className = 'library-toolbar';
  toolbar.innerHTML = `
    <div class="library-search-wrap">
      <input id="movieSearch" type="search" placeholder="Caută un film sau un gen..." aria-label="Caută filme">
      <button class="primary" type="button" onclick="filterLibrary('movies')">Caută</button>
    </div>
    <select id="movieGenre" aria-label="Filtrează filmele după gen">
      <option value="all">Toate genurile</option>
      <option value="romance">Romance</option>
      <option value="fantasy">Fantasy</option>
      <option value="scifi">Science-fiction</option>
      <option value="mystery">Mister</option>
      <option value="comedy">Comedie</option>
    </select>`;

  const heading = section.querySelector('.subtitle');
  if (heading) heading.insertAdjacentElement('afterend', toolbar);
  else section.insertBefore(toolbar, section.children[2]);

  const grid = document.createElement('div');
  grid.className = 'library-grid';
  grid.id = 'movieGrid';

  const empty = document.createElement('div');
  empty.className = 'empty';
  empty.id = 'movieEmpty';
  empty.style.display = 'none';
  empty.textContent = 'Nu am găsit filme pentru această căutare.';

  toolbar.insertAdjacentElement('afterend', grid);
  grid.insertAdjacentElement('afterend', empty);

  document.getElementById('movieSearch').addEventListener('input', () => filterLibrary('movies'));
  document.getElementById('movieSearch').addEventListener('keydown', event => {
    if (event.key === 'Enter') filterLibrary('movies');
  });
  document.getElementById('movieGenre').addEventListener('change', () => filterLibrary('movies'));
}

function renderBooks() {
  const grid = document.getElementById('bookGrid');
  if (!grid) return;

  grid.innerHTML = books.map(book => libraryCard(book, 'book')).join('');
  filterLibrary('books');
  restoreFavorites();
}

function renderMovies() {
  const grid = document.getElementById('movieGrid');
  if (!grid) return;

  grid.innerHTML = movies.map(movie => libraryCard(movie, 'movie')).join('');
  filterLibrary('movies');
  restoreFavorites();
}

function libraryCard(item, type) {
  const safeTitle = escapeHTML(item.title);
  const key = encodeURIComponent(item.title);
  const label = type === 'book' ? 'Inspiră un vis' : 'Inspiră o experiență';

  return `<article class="library-card" data-genre="${escapeHTML(item.genre)}" data-search="${escapeHTML((item.search + ' ' + item.title + ' ' + (item.author || '') + ' ' + item.label).toLowerCase())}">
    <div class="library-cover ${item.cover || 'cover-lilac'}"><span>${type === 'book' ? 'DREAMLAB LIBRARY' : 'DREAMLAB CINEMA'}</span><strong>${safeTitle}</strong><small>${escapeHTML(item.author || item.year)}</small></div>
    <div class="library-info">
      <span class="pill">${escapeHTML(item.label.toUpperCase())}</span>
      <h3>${safeTitle}</h3>
      <p>${escapeHTML(item.author || 'Film')} · ${escapeHTML(item.year)}</p>
      <p class="subtitle">${escapeHTML(item.description)}</p>
      <div class="library-actions">
        <button class="primary" type="button" onclick="selectUniverse(decodeURIComponent('${key}'))">${label}</button>
        <button class="favorite-btn" type="button" data-favorite-type="${type}" data-favorite-title="${safeTitle}" onclick="toggleFavorite(this,'${type}',decodeURIComponent('${key}'))" aria-label="Adaugă la favorite" aria-pressed="false">♡</button>
        <button class="ghost" type="button" onclick="showLibraryDetails('${type}',decodeURIComponent('${key}'))">Detalii</button>
      </div>
    </div>
  </article>`;
}

function filterLibrary(type) {
  const isBooks = type === 'books' || type === 'book';
  const prefix = isBooks ? 'book' : 'movie';
  const searchNode = document.getElementById(prefix + 'Search');
  const genreNode = document.getElementById(prefix + 'Genre');
  const grid = document.getElementById(prefix + 'Grid');

  if (!grid) return;

  const search = (searchNode?.value || '').toLocaleLowerCase('ro').trim();
  const genre = genreNode?.value || 'all';
  const cards = grid.querySelectorAll('.library-card');
  let visible = 0;

  cards.forEach(card => {
    const text = (card.dataset.search || '').toLocaleLowerCase('ro');
    const matchesText = !search || text.includes(search);
    const matchesGenre = genre === 'all' || card.dataset.genre === genre;
    const show = matchesText && matchesGenre;

    card.hidden = !show;
    if (show) visible++;
  });

  const count = document.getElementById(prefix + 'Count');
  const empty = document.getElementById(prefix + 'Empty');

  if (count) count.textContent = visible + (isBooks ? ' cărți' : ' filme');
  if (empty) empty.style.display = visible ? 'none' : 'block';
}

/* FAVORITE — MODIFICAT PENTRU PAGINA NOUĂ */
function toggleFavorite(button, type, title) {
  const key = type + ':' + title;
  const index = libraryFavorites.indexOf(key);

  if (index >= 0) {
    libraryFavorites.splice(index, 1);
    notify('Titlul a fost eliminat din favorite.');
  } else {
    libraryFavorites.push(key);
    notify('Titlul a fost adăugat la favorite.');
  }

  if (persist(STORAGE.favorites, libraryFavorites)) {
    restoreFavorites();
    updateFavoritesBadge();

    if (document.getElementById('favorites')?.classList.contains('active')) {
      renderFavorites();
    }
  }
}

function restoreFavorites() {
  document.querySelectorAll('.favorite-btn[data-favorite-type]').forEach(button => {
    const key = button.dataset.favoriteType + ':' + button.dataset.favoriteTitle;
    const favorite = libraryFavorites.includes(key);

    button.classList.toggle('is-favorite', favorite);
    button.textContent = favorite ? '♥' : '♡';
    button.setAttribute('aria-pressed', String(favorite));
  });
}

/* PAGINA FAVORITE */
function updateFavoritesBadge() {
  const badge = document.getElementById('favoritesBadge');
  if (!badge) return;

  const count = libraryFavorites.length;
  badge.textContent = count > 99 ? '99+' : count;
  badge.style.display = count ? 'flex' : 'none';
}

function renderFavorites() {
  const favoriteBooks = libraryFavorites
    .filter(key => key.startsWith('book:'))
    .map(key => books.find(book => book.title === key.slice(5)))
    .filter(Boolean);

  const favoriteMovies = libraryFavorites
    .filter(key => key.startsWith('movie:'))
    .map(key => movies.find(movie => movie.title === key.slice(6)))
    .filter(Boolean);

  const bookGrid = document.getElementById('favoriteBooksGrid');
  const movieGrid = document.getElementById('favoriteMoviesGrid');

  const bookCount = document.getElementById('favoriteBookCount');
  const movieCount = document.getElementById('favoriteMovieCount');

  const bookEmpty = document.getElementById('favoriteBooksEmpty');
  const movieEmpty = document.getElementById('favoriteMoviesEmpty');

  if (bookGrid) {
    bookGrid.innerHTML = favoriteBooks
      .map(book => libraryCard(book, 'book'))
      .join('');
  }

  if (movieGrid) {
    movieGrid.innerHTML = favoriteMovies
      .map(movie => libraryCard(movie, 'movie'))
      .join('');
  }

  if (bookCount) {
    bookCount.textContent = favoriteBooks.length + ' cărți';
  }

  if (movieCount) {
    movieCount.textContent = favoriteMovies.length + ' filme';
  }

  if (bookEmpty) {
    bookEmpty.style.display = favoriteBooks.length ? 'none' : 'block';
  }

  if (movieEmpty) {
    movieEmpty.style.display = favoriteMovies.length ? 'none' : 'block';
  }

  restoreFavorites();
  updateFavoritesBadge();
}

function showLibraryDetails(type, title) {
  const collection = type === 'book' ? books : movies;
  const item = collection.find(entry => entry.title === title);

  if (!item) return;

  const detail = type === 'book'
    ? `${item.title}\nAutor: ${item.author}\nAn: ${item.year}\nGen: ${item.label}\n\n${item.description}`
    : `${item.title}\nAn: ${item.year}\nGen: ${item.label}\n\n${item.description}`;

  alert(detail);
}

/* MARKETPLACE, DISPOZITIV ȘI PROFIL */
function toggleConnection() {
  connected = !connected;

  const status = document.getElementById('deviceStatus');
  const text = document.getElementById('connectionText');

  if (status) status.textContent = connected ? 'DEMO · CONECTATĂ' : 'DEMO · NECONECTATĂ';
  if (text) text.textContent = connected ? 'Conexiune demonstrativă activă' : 'Neconectată';

  notify(connected ? 'Dispozitivul demo a fost conectat.' : 'Conexiunea demonstrativă a fost încheiată.');
}

function setMode(button, mode) {
  document.querySelectorAll('.mode').forEach(item => item.classList.remove('selected'));
  if (button) button.classList.add('selected');

  activeMode = mode;
  notify(mode + ' a fost selectat în demonstrație.');
}

function chooseChip(button) {
  document.querySelectorAll('#moodChips .chip').forEach(chip => chip.classList.remove('selected'));
  if (button) button.classList.add('selected');
}

function saveProfile() {
  const name = document.getElementById('profileName')?.value.trim() || '';
  const email = document.querySelector('#profile input[type="email"]')?.value.trim() || '';

  if (!name) {
    notify('Introdu un nume pentru profil.');
    return;
  }

  persist(STORAGE.profile, { name, email });
  notify('Profilul a fost salvat pe acest dispozitiv.');
}
/* =========================================
   DREAMLAB — SISTEM DEMONSTRATIV ABONAMENTE
   ========================================= */

const SUBSCRIPTION_STORAGE = {
  subscription: 'dreamlab_subscription',
  orders: 'dreamlab_orders',
  refunds: 'dreamlab_refunds'
};

const SUBSCRIPTION_PLANS = {
  free: {
    name: 'Free',
    price: 0,
    label: 'Gratuit'
  },
  plus: {
    name: 'Plus',
    price: 29.99,
    label: '29,99 lei / lună'
  },
  premium: {
    name: 'Premium',
    price: 49.99,
    label: '49,99 lei / lună'
  }
};

let selectedPlan = null;

let subscription = readStorage(
  SUBSCRIPTION_STORAGE.subscription,
  {
    plan: 'free',
    status: 'active',
    startDate: null,
    renewalDate: null,
    paymentMethod: null
  }
);

let billingOrders = readStorage(SUBSCRIPTION_STORAGE.orders, []);
let refundRequests = readStorage(SUBSCRIPTION_STORAGE.refunds, []);

function saveSubscriptionData() {
  persist(SUBSCRIPTION_STORAGE.subscription, subscription);
  persist(SUBSCRIPTION_STORAGE.orders, billingOrders);
  persist(SUBSCRIPTION_STORAGE.refunds, refundRequests);
}

function formatPrice(value) {
  return Number(value).toFixed(2).replace('.', ',') + ' lei';
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('ro-RO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

function getRenewalDate() {
  const date = new Date();
  date.setMonth(date.getMonth() + 1);
  return date.toISOString();
}

/* SELECTAREA PLANULUI */

function selectPlan(planId) {
  const plan = SUBSCRIPTION_PLANS[planId];

  if (!plan) {
    notify('Planul selectat nu există.');
    return;
  }

  selectedPlan = planId;

  if (planId === 'free') {
    subscription = {
      plan: 'free',
      status: 'active',
      startDate: new Date().toISOString(),
      renewalDate: null,
      paymentMethod: null
    };

    saveSubscriptionData();
    renderSubscriptionUI();
    showPage('subscription');
    notify('Ai selectat planul Free.');
    return;
  }

  const name = document.getElementById('billingName');
  const email = document.getElementById('billingEmail');

  const profile = readStorage(STORAGE.profile, {});

  if (name && !name.value) name.value = profile.name || '';
  if (email && !email.value) email.value = profile.email || '';

  updateCheckoutSummary();
  showPage('checkout');
}

/* SUMARUL COMENZII */

function updateCheckoutSummary() {
  if (!selectedPlan) return;

  const plan = SUBSCRIPTION_PLANS[selectedPlan];

  const name = document.getElementById('checkoutPlanName');
  const price = document.getElementById('checkoutPlanPrice');
  const total = document.getElementById('checkoutTotal');

  if (name) name.textContent = plan.name;
  if (price) price.textContent = formatPrice(plan.price);
  if (total) total.textContent = formatPrice(plan.price);
}

/* METODA DE PLATĂ — DOAR INTERFAȚĂ DEMO */

function getSelectedPaymentMethod() {
  const selected = document.querySelector(
    'input[name="paymentMethod"]:checked'
  );

  return selected?.value || 'card';
}

function updatePaymentFields() {
  const method = getSelectedPaymentMethod();
  const cardFields = document.getElementById('cardPaymentFields');
  const walletInfo = document.getElementById('walletPaymentInfo');

  if (cardFields) {
    cardFields.style.display = method === 'card' ? 'block' : 'none';
  }

  if (walletInfo) {
    walletInfo.style.display =
      method === 'card' ? 'none' : 'block';
  }
}

/* CONFIRMAREA COMENZII DEMONSTRATIVE */

function processDemoCheckout() {
  if (!selectedPlan || !SUBSCRIPTION_PLANS[selectedPlan]) {
    notify('Selectează mai întâi un plan.');
    return;
  }

  const name = document.getElementById('billingName')?.value.trim();
  const email = document.getElementById('billingEmail')?.value.trim();

  if (!name || !email || !email.includes('@')) {
    notify('Completează corect numele și adresa de e-mail.');
    return;
  }

  const requiredConsents = [
    'consentTerms',
    'consentPrivacy',
    'consentRecurring'
  ];

  const missingConsent = requiredConsents.some(id => {
    return !document.getElementById(id)?.checked;
  });

  if (missingConsent) {
    notify('Trebuie să accepți termenii, politica de confidențialitate și condițiile abonamentului.');
    return;
  }

  const method = getSelectedPaymentMethod();
  const plan = SUBSCRIPTION_PLANS[selectedPlan];

  const order = {
    id: 'DL-' + Date.now().toString().slice(-8),
    plan: selectedPlan,
    planName: plan.name,
    amount: plan.price,
    paymentMethod: method,
    date: new Date().toISOString(),
    status: 'Simulare confirmată'
  };

  billingOrders.unshift(order);

  subscription = {
    plan: selectedPlan,
    status: 'active',
    startDate: order.date,
    renewalDate: getRenewalDate(),
    paymentMethod: method
  };

  saveSubscriptionData();

  const confirmationFields = {
    confirmationOrderId: order.id,
    confirmationPlan: plan.name,
    confirmationAmount: formatPrice(plan.price),
    confirmationMethod: method === 'card'
      ? 'Card bancar (demo)'
      : method === 'apple'
        ? 'Apple Pay (demo)'
        : 'Google Pay (demo)',
    confirmationDate: formatDate(order.date)
  };

  Object.entries(confirmationFields).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });

  renderSubscriptionUI();
  renderBillingHistory();
  showPage('orderConfirmation');

  notify('Comanda demonstrativă a fost confirmată.');
}

/* ADMINISTRAREA ABONAMENTULUI */

function renderSubscriptionUI() {
  const plan = SUBSCRIPTION_PLANS[subscription.plan] ||
    SUBSCRIPTION_PLANS.free;

  const fields = {
    currentPlanName: plan.name,
    currentPlanPrice: formatPrice(plan.price),
    currentPlanStatus: subscription.status === 'cancelled'
      ? 'Anulat'
      : 'Activ',
    currentPaymentMethod: subscription.paymentMethod === 'apple'
      ? 'Apple Pay'
      : subscription.paymentMethod === 'google'
        ? 'Google Pay'
        : subscription.paymentMethod === 'card'
          ? 'Card bancar (demo)'
          : 'Nicio metodă selectată',
    currentStartDate: subscription.startDate
      ? formatDate(subscription.startDate)
      : '—',
    currentRenewalDate: subscription.renewalDate
      ? formatDate(subscription.renewalDate)
      : '—'
  };

  Object.entries(fields).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });

  const profilePlan = document.getElementById('profileCurrentPlan');
  if (profilePlan) profilePlan.textContent = plan.name;

  const profileStatus = document.getElementById('profilePlanStatus');
  if (profileStatus) {
    profileStatus.textContent =
      subscription.status === 'cancelled' ? 'Anulat' : 'Activ';
  }
}

/* ANULAREA ABONAMENTULUI */

function confirmCancellation() {
  const reason = document.getElementById('cancelReason')?.value || '';

  if (!reason) {
    notify('Selectează motivul anulării.');
    return;
  }

  if (!confirm('Sigur dorești să anulezi abonamentul?')) return;

  subscription = {
    ...subscription,
    plan: 'free',
    status: 'cancelled',
    renewalDate: null,
    cancellationDate: new Date().toISOString(),
    cancellationReason: reason
  };

  saveSubscriptionData();
  renderSubscriptionUI();

  showPage('subscription');
  notify('Abonamentul a fost anulat în demonstrație.');
}

/* SOLICITAREA RAMBURSĂRII */

function submitRefundRequest() {
  const orderId = document.getElementById('refundOrderId')?.value.trim();
  const reason = document.getElementById('refundReason')?.value || '';
  const details = document.getElementById('refundDetails')?.value.trim() || '';
  const accepted = document.getElementById('refundPolicyConsent')?.checked;

  if (!orderId || !reason) {
    notify('Completează numărul comenzii și motivul solicitării.');
    return;
  }

  if (!accepted) {
    notify('Trebuie să confirmi că ai citit politica de rambursare.');
    return;
  }

  const request = {
    id: 'RF-' + Date.now().toString().slice(-8),
    orderId,
    reason,
    details,
    date: new Date().toISOString(),
    status: 'Solicitare înregistrată demonstrativ'
  };

  refundRequests.unshift(request);
  persist(SUBSCRIPTION_STORAGE.refunds, refundRequests);

  const requestId = document.getElementById('refundConfirmationId');
  if (requestId) requestId.textContent = request.id;

  const result = document.getElementById('refundConfirmation');
  if (result) result.style.display = 'block';

  notify('Solicitarea demonstrativă a fost înregistrată.');
}

/* ISTORICUL COMENZILOR */

function renderBillingHistory() {
  const container = document.getElementById('billingHistoryList');
  if (!container) return;

  if (!billingOrders.length) {
    container.innerHTML =
      '<div class="empty">Nu există comenzi înregistrate.</div>';
    return;
  }

  container.innerHTML = billingOrders.map(order => `
    <div class="history-item">
      <div>
        <strong>${escapeHTML(order.planName)}</strong>
        <span>${escapeHTML(order.id)} · ${formatDate(order.date)}</span>
        <span>${escapeHTML(order.status)}</span>
      </div>
      <div>
        <strong>${formatPrice(order.amount)}</strong>
        <span>${escapeHTML(order.paymentMethod)}</span>
      </div>
    </div>
  `).join('');
}

/* PRECOMPLETAREA FORMULARULUI DE RAMBURSARE */

function prepareRefund(orderId) {
  const input = document.getElementById('refundOrderId');
  if (input) input.value = orderId || '';

  showPage('refund');
}

/* INIȚIALIZARE */

document.addEventListener('DOMContentLoaded', () => {
  renderSubscriptionUI();
  renderBillingHistory();

  document.querySelectorAll('input[name="paymentMethod"]').forEach(input => {
    input.addEventListener('change', updatePaymentFields);
  });

  updatePaymentFields();
  updateCheckoutSummary();
});


function loadProfile() {
  const profile = readStorage(STORAGE.profile, null);
  if (!profile) return;

  const name = document.getElementById('profileName');
  const email = document.querySelector('#profile input[type="email"]');

  if (name) name.value = profile.name || '';
  if (email) email.value = profile.email || '';
}

document.addEventListener('DOMContentLoaded', loadProfile);
