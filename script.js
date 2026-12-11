
let dreams=JSON.parse(localStorage.getItem('dreamlab_dreams')||'[]');
let journals=JSON.parse(localStorage.getItem('dreamlab_journal')||'[]');
let currentDream=null;
let connected=false;

function showPage(id){
 document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
 const page=document.getElementById(id);
 if(page) page.classList.add('active');
 document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===id));
 window.scrollTo({top:0,behavior:'smooth'});
 if(id==='mydreams'||id==='home') renderDreams();
 if(id==='journal') renderJournals();
}

document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));

function notify(message){
 const t=document.getElementById('toast');
 t.textContent=message;
 t.style.display='block';
 clearTimeout(window.toastTimer);
 window.toastTimer=setTimeout(()=>t.style.display='none',2600);
}

function chooseChip(button){
 document.querySelectorAll('#moodChips .chip').forEach(c=>c.classList.remove('selected'));
 button.classList.add('selected');
}


function generateDream(){
 const title=document.getElementById('dreamTitle').value.trim()||'Universul visului meu';
 const prompt=document.getElementById('dreamPrompt').value.trim();
 const setting=document.getElementById('dreamSetting').value;
 const atmosphere=document.getElementById('dreamAtmosphere').value;
 const emotion=document.getElementById('dreamEmotion').value;
 const style=document.getElementById('dreamStyle').value;
 const characters=document.getElementById('dreamCharacters').value.trim();
 const duration=document.getElementById('dreamDuration').value;
 const mode=document.getElementById('dreamMode').value;

 currentDream={
  title,prompt,setting,atmosphere,emotion,style,
  characters,duration,mode,
  date:new Date().toLocaleDateString('ro-RO')
 };

 document.getElementById('previewTitle').textContent=title;

 document.getElementById('previewText').textContent=
  (prompt?prompt+' ':'')+
  'Experiența se desfășoară în '+setting+
  ', într-o atmosferă '+atmosphere+
  '. Emoția principală este '+emotion.toLowerCase()+
  '. Stilul ales este '+style+
  (characters?'. Personaje și elemente speciale: '+characters:'')+
  '. Durată: '+duration+
  '. Mod: '+mode+
  '. Aceasta este o previzualizare demonstrativă a scenariului.';

 const details=[
  ['Univers',setting],
  ['Atmosferă',atmosphere],
  ['Emoție',emotion],
  ['Stil',style],
  ['Durată',duration],
  ['Mod',mode]
 ];

 document.getElementById('previewDetails').innerHTML=
  details.map(([label,value])=>
   `<div class="preview-detail">
    <span>${escapeHTML(label)}</span>
    <strong>${escapeHTML(value)}</strong>
   </div>`
  ).join('');

 document.getElementById('dreamPreview').style.display='block';
 document.getElementById('dreamPreview').scrollIntoView({
  behavior:'smooth',
  block:'center'
 });
}


function saveDream(){
 if(!currentDream){
  notify('Creează mai întâi o previzualizare a visului.');
  return;
 }

 dreams.unshift({...currentDream,id:Date.now()});
 localStorage.setItem('dreamlab_dreams',JSON.stringify(dreams));
 renderDreams();
 notify('Visul tău a fost salvat.');
}

function renderDreams(){
 document.getElementById('dreamCount').textContent=dreams.length;

 const html=dreams.length
 ?dreams.map(d=>`<div class="dream-card"><div class="dream-thumb">☾</div><div style="flex:1"><h3>${escapeHTML(d.title)}</h3><p>${escapeHTML(d.setting)} · ${escapeHTML(d.atmosphere)} · ${escapeHTML(d.date)}</p></div><button class="ghost" onclick="remakeDream(${d.id})">Refă visul</button></div>`).join('')
 :'<div class="empty">Colecția ta de vise își așteaptă prima poveste.</div>';

 document.getElementById('dreamLibrary').innerHTML=html;

 document.getElementById('recentDreams').innerHTML=dreams.length
 ?dreams.slice(0,2).map(d=>`<div class="dream-card"><div class="dream-thumb">✧</div><div><h3>${escapeHTML(d.title)}</h3><p>${escapeHTML(d.setting)} · ${escapeHTML(d.date)}</p></div></div>`).join('')
 :'<div class="empty">Colecția ta de vise își așteaptă prima poveste.</div>';
}


function remakeDream(id){
 const d=dreams.find(x=>x.id===id);
 if(!d)return;

 document.getElementById('dreamTitle').value=d.title;
 document.getElementById('dreamPrompt').value=d.prompt||'';
 document.getElementById('dreamSetting').value=d.setting;

 const atmosphereOptions=document.getElementById('dreamAtmosphere');
 const selectedOption=Array.from(atmosphereOptions.options).find(
  o=>o.textContent===d.atmosphere||o.value===d.atmosphere
 );
 if(selectedOption) atmosphereOptions.value=selectedOption.value;

 document.getElementById('dreamEmotion').value=d.emotion||'Liniște și relaxare';
 document.getElementById('dreamStyle').value=d.style||'Cinematic';
 document.getElementById('dreamCharacters').value=d.characters||'';
 document.getElementById('dreamDuration').value=d.duration||'20 minute';
 document.getElementById('dreamMode').value=d.mode||'Relax';

 showPage('create');
 notify('Visul a fost încărcat. Îl poți modifica și crea o versiune nouă.');
}


function sendToPillow(){
 if(!currentDream){
  notify('Creează mai întâi o previzualizare a visului.');
  return;
 }
 showPage('device');
 notify('Demo: scenariul este pregătit pentru a fi trimis către pernă.');
}

function selectUniverse(name){
 document.getElementById('dreamTitle').value=name;
 document.getElementById('dreamPrompt').value='Creează o experiență personalizată inspirată de '+name+'. Lasă-mă să explorez atmosfera, personajele și povestea.';
 showPage('create');
 notify('Univers selectat. Personalizează-ți experiența.');
}

function moodChoice(mood){
 const moods={
  'Peaceful':{title:'Vis liniștit',atmosphere:'Peaceful',label:'liniștită'},
  'Romantic':{title:'Vis romantic',atmosphere:'Romantic',label:'romantică'},
  'Happy':{title:'Vis plin de bucurie',atmosphere:'Magical',label:'plină de bucurie'},
  'Adventurous':{title:'Vis aventuros',atmosphere:'Adventurous',label:'aventuroasă'},
  'Magical':{title:'Vis magic',atmosphere:'Magical',label:'magică'},
  'Nostalgic':{title:'Vis nostalgic',atmosphere:'Nostalgic',label:'nostalgică'}
 };

 const selected=moods[mood]||moods['Magical'];

 document.getElementById('dreamTitle').value=selected.title;
 document.getElementById('dreamAtmosphere').value=selected.atmosphere;
 document.getElementById('dreamPrompt').value='Creează o experiență care surprinde o atmosferă '+selected.label+'.';

 showPage('create');
 notify('Starea „'+selected.label+'” a fost selectată.');
}

function useExperience(name){
 selectUniverse(name);
}

function createTogether(){
 const title=document.getElementById('togetherTitle').value.trim()||'Visul nostru comun';
 const friend=document.getElementById('friendName').value.trim();
 const world=document.getElementById('togetherWorld').value;

 notify(friend?'Invitația demonstrativă a fost pregătită pentru '+friend+'.':'Experiență comună creată: '+title+'.');

 document.getElementById('dreamTitle').value=title;
 document.getElementById('dreamPrompt').value='O experiență colaborativă în universul: '+world+'.';
}

function saveJournal(){
 const title=document.getElementById('journalTitle').value.trim();
 const body=document.getElementById('journalText').value.trim();

 if(!title||!body){
  notify('Adaugă un titlu și o însemnare.');
  return;
 }

 journals.unshift({title,body,date:new Date().toLocaleString('ro-RO')});
 localStorage.setItem('dreamlab_journal',JSON.stringify(journals));

 document.getElementById('journalTitle').value='';
 document.getElementById('journalText').value='';

 renderJournals();
 notify('Însemnarea a fost salvată în jurnal.');
}

function renderJournals(){
 document.getElementById('journalEntries').innerHTML=journals.length
 ?journals.map(j=>`<div class="list-item"><div class="row"><h3>${escapeHTML(j.title)}</h3><span class="small">${escapeHTML(j.date)}</span></div><p class="subtitle">${escapeHTML(j.body)}</p></div>`).join('')
 :'<div class="empty">Jurnalul tău privat este gol.</div>';
}

function toggleConnection(){
 connected=!connected;

 document.getElementById('deviceStatus').textContent=connected?'DEMO · CONECTATĂ':'DEMO · NECONECTATĂ';
 document.getElementById('connectionText').textContent=connected?'Conexiune demonstrativă activă':'Neconectată';

 notify(connected?'Dispozitivul demo a fost conectat.':'Conexiunea demonstrativă a fost încheiată.');
}

function setMode(button,mode){
 document.querySelectorAll('.mode').forEach(b=>b.classList.remove('selected'));
 button.classList.add('selected');
 notify(mode+' a fost selectat în demonstrație.');
}

function escapeHTML(str){
 return String(str||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}


let libraryFavorites=JSON.parse(localStorage.getItem('dreamlab_favorites')||'[]');

function filterLibrary(type){
 const search=document.getElementById(type==='books'?'bookSearch':'movieSearch').value.toLowerCase().trim();
 const genre=document.getElementById(type==='books'?'bookGenre':'movieGenre').value;
 const cards=document.querySelectorAll(type==='books'?'#bookGrid .library-card':'#movieGrid .library-card');
 let visible=0;

 cards.forEach(card=>{
  const matchesSearch=card.dataset.search.toLowerCase().includes(search);
  const matchesGenre=genre==='all'||card.dataset.genre===genre;
  const show=matchesSearch&&matchesGenre;

  card.style.display=show?'':'none';
  if(show) visible++;
 });

 const count=document.getElementById(type==='books'?'bookCount':'movieCount');
 const empty=document.getElementById(type==='books'?'bookEmpty':'movieEmpty');

 if(count) count.textContent=visible+(type==='books'?' povești':' filme');
 if(empty) empty.style.display=visible?'none':'block';
}

function toggleFavorite(button,type,title){
 const key=type+':'+title;
 const index=libraryFavorites.indexOf(key);

 if(index>=0){
  libraryFavorites.splice(index,1);
  button.classList.remove('is-favorite');
  button.textContent='♡';
  notify('Titlul a fost eliminat din favorite.');
 }else{
  libraryFavorites.push(key);
  button.classList.add('is-favorite');
  button.textContent='♥';
  notify('Titlul a fost adăugat la favorite.');
 }

 localStorage.setItem('dreamlab_favorites',JSON.stringify(libraryFavorites));
}

function restoreFavorites(){
 document.querySelectorAll('.favorite-btn').forEach(button=>{
  const match=button.getAttribute('onclick').match(/'([^']+)'\)$/);
  if(!match)return;

  const key=match[1];
  const type=button.getAttribute('onclick').includes("'book',")?'book':'movie';
  const fullKey=type+':'+key;

  if(libraryFavorites.includes(fullKey)){
   button.classList.add('is-favorite');
   button.textContent='♥';
  }
 });
}

renderDreams();
renderJournals();
restoreFavorites();
