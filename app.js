'use strict';

const APP_VERSION = '1.1';
const STORAGE_KEY = 'cap-senat-68-v11';
const OLD_STORAGE_KEYS = ['cap-senat-68-v10','cap-senat-68-v02','cap-senat-68-v01'];
const DRAFT_KEY = 'cap-senat-68-drafts-v11';
const OLD_DRAFT_KEYS = ['cap-senat-68-drafts-v10','cap-senat-68-drafts-v02'];
const SNAPSHOT_KEY = 'cap-senat-68-snapshots-v11';
const OLD_SNAPSHOT_KEYS = ['cap-senat-68-snapshots-v10','cap-senat-68-snapshots-v02'];
const LAST_AUTO_SNAPSHOT_KEY = 'cap-senat-68-last-auto-snapshot';
const ONBOARDING_KEY = 'cap-senat-68-onboarding-complete';
const LAST_SEEN_VERSION_KEY = 'cap-senat-68-last-seen-version';

const RELEASE_NOTES = {
  '1.1': [
    ['□','Calendrier mensuel','Le tableau de bord affiche désormais les dates saisies, les communes ou lieux et le détail de chaque journée.'],
    ['‹','Navigation rapide','Passez d’un mois à l’autre, revenez à aujourd’hui et ouvrez directement une action pour la modifier.'],
    ['⌂','Accueil plus opérationnel','Les prochaines visites restent visibles dans la liste courte, complétées par une vision mensuelle de toute la campagne.'],
    ['?','Explications actualisées','L’introduction, les nouveautés et le guide permanent décrivent le nouveau calendrier de la V1.1.'],
    ['↺','Compatibilité conservée','Les données, candidats, visites, RETEX et réglages de la V1.0 sont repris automatiquement.']
  ]
};
const ELECTION_DATE = new Date('2026-09-27T08:00:00+02:00');
const GEO_API = 'https://geo.api.gouv.fr/departements/68/communes?fields=nom,code,population,centre&format=json&geometry=centre';

const FALLBACK_COMMUNES = [
  ['68001','Algolsheim',1240,7.559,48.006],['68002','Altenach',398,7.112,47.607],['68004','Altkirch',5680,7.240,47.624],
  ['68006','Ammerschwihr',1780,7.282,48.126],['68007','Andolsheim',2290,7.417,48.061],['68013','Bartenheim',4200,7.479,47.634],
  ['68021','Biesheim',2700,7.544,48.041],['68022','Biltzheim',440,7.384,47.959],['68028','Blotzheim',5000,7.496,47.602],
  ['68029','Bollwiller',4100,7.260,47.858],['68032','Brunstatt-Didenheim',8200,7.320,47.721],['68040','Cernay',11900,7.176,47.807],
  ['68041','Chalampé',1000,7.540,47.821],['68049','Colmar',70200,7.358,48.079],['68052','Dannemarie',2300,7.119,47.630],
  ['68063','Ensisheim',7900,7.353,47.866],['68066','Fessenheim',2300,7.536,47.916],['68078','Guebwiller',11200,7.210,47.908],
  ['68082','Habsheim',5100,7.418,47.729],['68097','Hégenheim',3600,7.526,47.563],['68106','Horbourg-Wihr',6200,7.393,48.082],
  ['68112','Huningue',7400,7.583,47.591],['68134','Illzach',14900,7.348,47.781],['68145','Kaysersberg Vignoble',4600,7.261,48.139],
  ['68154','Kingersheim',13700,7.336,47.791],['68155','Kintzheim',1700,7.395,48.255],['68157','Lautenbach',1570,7.158,47.941],
  ['68162','Lutterbach',6500,7.280,47.759],['68166','Masevaux-Niederbruck',3900,6.997,47.774],['68172','Morschwiller-le-Bas',3800,7.269,47.735],
  ['68175','Mulhouse',111000,7.335,47.750],['68182','Munster',4700,7.135,48.041],['68205','Neuf-Brisach',2000,7.529,48.018],
  ['68221','Ottmarsheim',2000,7.507,47.789],['68224','Pfastatt',10000,7.302,47.769],['68233','Ribeauvillé',4700,7.319,48.195],
  ['68247','Riedisheim',12500,7.368,47.747],['68249','Rixheim',14500,7.400,47.751],['68256','Rouffach',4600,7.298,47.957],
  ['68258','Saint-Amarin',2200,7.029,47.873],['68266','Saint-Louis',22000,7.563,47.586],['68268','Sainte-Marie-aux-Mines',5100,7.186,48.244],
  ['68269','Sausheim',5600,7.372,47.788],['68271','Seppois-le-Bas',1400,7.174,47.537],['68297','Soultz-Haut-Rhin',7000,7.228,47.888],
  ['68300','Staffelfelden',3900,7.253,47.826],['68309','Thann',7800,7.104,47.807],['68315','Turckheim',3900,7.279,48.087],
  ['68318','Village-Neuf',4400,7.570,47.607],['68333','Wintzenheim',8000,7.291,48.073],['68342','Wittenheim',14500,7.335,47.810]
].map(([code,nom,population,lon,lat]) => ({code,nom,population,lon,lat}));

const DEADLINES = [
  {date:'2026-06-05T09:00:00+02:00', short:'5 juin', title:'Désignation des délégués municipaux', text:'Réunion des conseils municipaux pour désigner les délégués et suppléants.'},
  {date:'2026-09-07T09:00:00+02:00', short:'7 sept.', title:'Ouverture du dépôt des candidatures', text:'Ouverture de la période de dépôt auprès de la préfecture du Haut-Rhin.'},
  {date:'2026-09-11T18:00:00+02:00', short:'11 sept.', title:'Clôture du dépôt des candidatures', text:'Date limite : vendredi 11 septembre 2026 à 18 h.'},
  {date:'2026-09-27T08:00:00+02:00', short:'27 sept.', title:'Scrutin sénatorial', text:'Élection des quatre sénateurs du Haut-Rhin.'}
];

const STATUS_META = {
  todo:{label:'À faire',next:'planned'}, planned:{label:'Planifiée',next:'visited'}, visited:{label:'Visitée',next:'todo'}
};
const EXCHANGE_TYPES = ['Visite de commune','Réunion territoriale','Échange téléphonique','Échange informel','Événement public','Réunion d’équipe','Autre'];

const memoryStorage = {};
const storage = {
  getItem(key) { try { return window.localStorage.getItem(key); } catch { return Object.prototype.hasOwnProperty.call(memoryStorage,key) ? memoryStorage[key] : null; } },
  setItem(key,value) { try { window.localStorage.setItem(key,String(value)); } catch { memoryStorage[key]=String(value); } },
  removeItem(key) { try { window.localStorage.removeItem(key); } catch { delete memoryStorage[key]; } },
  key(index) { try { return window.localStorage.key(index); } catch { return Object.keys(memoryStorage)[index] || null; } },
  get length() { try { return window.localStorage.length; } catch { return Object.keys(memoryStorage).length; } }
};

let state = loadState();
let drafts = loadDrafts();
let currentAgendaFilter = 'future';
let currentJournalTab = 'exchange';
let routeSelected = [];
let lastRoute = null;
let deferredInstallPrompt = null;
let reportHtmlCache = '';
let experienceMode = 'welcome';
let experienceStep = 0;
let experienceSlides = [];
let homeCalendarCursor = null;
let homeCalendarSelected = null;

const WELCOME_SLIDES = [
  {title:'Bienvenue dans Cap Sénat 68',text:'Une application simple pour piloter une campagne sénatoriale dans le Haut-Rhin, depuis un téléphone ou un ordinateur.',features:[['◎','Territoire','Suivre les communes à faire, planifiées et visitées.'],['□','Agenda et calendrier','Saisir les visites puis les retrouver par date et commune sur l’accueil.'],['✎','Carnet','Conserver les échanges non nominatifs et les RETEX.'],['▤','Documents','Créer des exports Word, Excel, CSV et ICS.']]},
  {title:'Vos données restent sur cet appareil',text:'L’application fonctionne sans compte et sans base de données distante.',privacy:'Les saisies sont autosauvegardées dans le navigateur. GitHub Pages héberge seulement les fichiers de l’application. Pensez à exporter régulièrement une sauvegarde JSON.'},
  {title:'Un mode collectif, seulement si nécessaire',text:'Vous pouvez utiliser Cap Sénat 68 seul, ou activer le mode liste collective.',features:[['◆','Six candidats','Ajoutez les noms et positions de la liste.'],['↗','Visites réparties','Affectez une ou plusieurs personnes à chaque mission.'],['☰','Ma journée','Générez et partagez une feuille de route individuelle.'],['—','Toujours facultatif','Aucun champ d’équipe ne bloque le mode simple.']]},
  {title:'Un cycle de campagne très court',text:'Marquez une commune, planifiez la visite, retrouvez-la dans le calendrier mensuel, notez l’enseignement utile et produisez les documents de suivi.',features:[['1','Planifier','Territoire ou générateur de tournée.'],['2','Réaliser','Agenda et partage de mission.'],['3','Capitaliser','Échange rapide ou RETEX.'],['4','Piloter','Tableau de bord et exports.']]}
];

function defaultState() {
  return {
    version:APP_VERSION, communes:[], statuses:{}, events:[], exchanges:[], retex:[], documents:[], candidates:[], listName:'',
    simLists:[{name:'Liste A',votes:720},{name:'Liste B',votes:540},{name:'Liste C',votes:420},{name:'Liste D',votes:250}],
    settings:{autoSnapshot:true,confirmDelete:true,teamMode:false}, lastSavedAt:null
  };
}

function loadState() {
  const base = defaultState();
  try {
    const raw = storage.getItem(STORAGE_KEY) || OLD_STORAGE_KEYS.map(k=>storage.getItem(k)).find(Boolean);
    if (!raw) return base;
    const stored = JSON.parse(raw);
    return {
      ...base,...stored,version:APP_VERSION,
      communes:Array.isArray(stored.communes)?stored.communes:[], statuses:stored.statuses||{},
      events:Array.isArray(stored.events)?stored.events:[], exchanges:Array.isArray(stored.exchanges)?stored.exchanges:[],
      retex:Array.isArray(stored.retex)?stored.retex:[], documents:Array.isArray(stored.documents)?stored.documents:[],
      candidates:Array.isArray(stored.candidates)?stored.candidates:[], listName:stored.listName||'',
      events:Array.isArray(stored.events)?stored.events.map(e=>({...e,assigneeIds:Array.isArray(e.assigneeIds)?e.assigneeIds:[]})):[],
      simLists:Array.isArray(stored.simLists)?stored.simLists:base.simLists,
      settings:{...base.settings,...(stored.settings||{})}
    };
  } catch { return base; }
}

function loadDrafts() {
  try { const raw=storage.getItem(DRAFT_KEY)||OLD_DRAFT_KEYS.map(k=>storage.getItem(k)).find(Boolean);return JSON.parse(raw)||{}; } catch { return {}; }
}

function uid(prefix='id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
}

function esc(value='') {
  return String(value).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
}
function xmlEsc(value='') { return String(value).replace(/[<>&'"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&apos;','"':'&quot;'}[c])); }
function csvEsc(value='') { const s=String(value??'').replace(/\r?\n/g,' '); return `"${s.replace(/"/g,'""')}"`; }
function formatDate(date,options={day:'numeric',month:'short'}) { return new Intl.DateTimeFormat('fr-FR',options).format(new Date(date)); }
function todayIso(offsetDays=0) { const d=new Date();d.setDate(d.getDate()+offsetDays);const local=new Date(d.getTime()-d.getTimezoneOffset()*60000);return local.toISOString().slice(0,10); }
function startOfDay(date) { const d=new Date(date);d.setHours(0,0,0,0);return d; }
function inDateRange(date,start,end) { const value=String(date||'');return (!start||value>=start)&&(!end||value<=end); }
function candidateById(id){return state.candidates.find(c=>c.id===id);}
function candidateNames(ids=[]){return (ids||[]).map(id=>candidateById(id)?.name).filter(Boolean);}
function isVisitEvent(e){return ['Visite','Déplacement','Réunion'].includes(e.type);}
function selectedIds(containerId){return [...document.querySelectorAll(`#${containerId} input[type=checkbox]:checked`)].map(x=>x.value);}
function missionText(e){const names=candidateNames(e.assigneeIds);return [`${e.title}`,`${formatDate(e.date+'T12:00:00',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}${e.time?' à '+e.time:''}`,e.location?`Lieu / secteur : ${e.location}`:'',names.length?`Candidats : ${names.join(', ')}`:'Candidats : non attribué',e.note?`Préparation : ${e.note}`:''].filter(Boolean).join('\n');}
async function shareText(title,text){if(navigator.share){try{await navigator.share({title,text});showToast('Mission partagée');return;}catch(error){if(error?.name==='AbortError')return;}}try{await navigator.clipboard.writeText(text);showToast('Texte copié pour le partage');}catch{showToast('Partage indisponible sur ce navigateur');}}

function markSaving() {
  const box=document.querySelector('.save-state');const label=document.getElementById('saveLabel');
  if(!box||!label)return;box.classList.add('saving');label.textContent='Enregistrement…';
  clearTimeout(markSaving.timer);markSaving.timer=setTimeout(()=>{box.classList.remove('saving');label.textContent='Enregistré localement';},350);
}

function maybeAutoSnapshot() {
  if (!state.settings?.autoSnapshot) return;
  const today=todayIso();
  if(storage.getItem(LAST_AUTO_SNAPSHOT_KEY)===today) return;
  createSnapshot(true,false);
  storage.setItem(LAST_AUTO_SNAPSHOT_KEY,today);
}

function saveState(options={}) {
  if(!options.skipSnapshot) maybeAutoSnapshot();
  state.version=APP_VERSION;state.lastSavedAt=new Date().toISOString();
  storage.setItem(STORAGE_KEY,JSON.stringify(state));
  markSaving();renderStorageMeter();
}

function saveDrafts() { storage.setItem(DRAFT_KEY,JSON.stringify(drafts));markSaving(); }
function showToast(message) { const el=document.getElementById('toast');el.textContent=message;el.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.classList.remove('show'),2400); }

function assignSector(c) {
  const lat=Number(c.lat),lon=Number(c.lon);
  if(lat>=48.18)return 'Nord & Val d’Argent';if(lat>=48.03&&lon<7.25)return 'Vallées vosgiennes';if(lat>=48.00&&lon>=7.25)return 'Colmar & Centre';
  if(lat>=47.83&&lon<7.20)return 'Thur-Doller';if(lat>=47.82&&lon>=7.20)return 'Centre Rhin';if(lat>=47.68&&lon>=7.24)return 'Mulhouse & Rhin Sud';
  if(lat<47.64&&lon>=7.42)return 'Trois Frontières';return 'Sundgau';
}
function normalizeCommune(c) { const coords=c.centre?.coordinates||[c.lon,c.lat];const n={code:String(c.code),nom:c.nom,population:Number(c.population||0),lon:Number(coords?.[0]||7.3),lat:Number(coords?.[1]||47.9)};n.sector=assignSector(n);return n; }

async function loadCommunes(force=false) {
  if(state.communes.length&&!force)return;
  try {
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),3500);
    const response=await fetch(GEO_API,{cache:'no-store',signal:controller.signal});clearTimeout(timeout);if(!response.ok)throw new Error();
    const data=await response.json();state.communes=data.map(normalizeCommune).sort((a,b)=>a.nom.localeCompare(b.nom,'fr'));saveState();showToast(`${state.communes.length} communes publiques chargées`);
  } catch {
    if(!state.communes.length){state.communes=FALLBACK_COMMUNES.map(normalizeCommune).sort((a,b)=>a.nom.localeCompare(b.nom,'fr'));saveState();showToast('Mode hors ligne : sélection principale chargée');}
    else showToast('Actualisation impossible hors connexion');
  }
}

function sectors() { return [...new Set(state.communes.map(c=>c.sector).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr')); }
function populateSectorSelects() {
  const opts=sectors().map(s=>`<option>${esc(s)}</option>`).join('');
  ['exchangeSector','retexSector'].forEach(id=>{const el=document.getElementById(id);if(el){const value=el.value;el.innerHTML=`<option>Ensemble du Haut-Rhin</option>${opts}`;if([...el.options].some(o=>o.value===value))el.value=value;}});
  const candidateSector=document.getElementById('candidateSector');if(candidateSector){const value=candidateSector.value;candidateSector.innerHTML=`<option value="">Tous secteurs</option>${opts}`;if([...candidateSector.options].some(o=>o.value===value))candidateSector.value=value;}
  ['sectorFilter','journalSectorFilter'].forEach(id=>{const el=document.getElementById(id);if(el){const value=el.value;el.innerHTML=`<option value="all">Tous les territoires</option>${opts}`;if([...el.options].some(o=>o.value===value))el.value=value;}});
}

function getStatus(code){return state.statuses[code]||'todo';}
function cycleStatus(code){const current=getStatus(code);state.statuses[code]=STATUS_META[current].next;saveState();renderAll();}

function navigate(view) {
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.dataset.view===view));
  const mainViews=['home','territory','journal','agenda','tools'];
  const navTarget=mainViews.includes(view)?view:'tools';
  document.querySelectorAll('.bottom-nav [data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===navTarget));
  document.getElementById('main').focus({preventScroll:true});window.scrollTo({top:0,behavior:'smooth'});
  if(view==='territory')renderTerritory();if(view==='agenda')renderAgenda();if(view==='journal')renderJournalHistory();if(view==='team')renderTeam();if(view==='route')prepareRouteView();if(view==='simulator')renderSimRows();if(view==='documents')renderDocuments();if(view==='guide')renderGuideNotes();if(view==='settings'){renderSnapshots();renderStorageMeter();}
}

function renderAll() {
  populateSectorSelects();renderCandidateControls();renderHome();renderTerritory();renderAgenda();renderTimeline();renderJournalHistory();renderDocuments();renderTeam();populateRouteOptions();renderSnapshots();renderStorageMeter();renderGuideNotes();
}

function eventSort(a,b){return (a.date+(a.time||'')).localeCompare(b.date+(b.time||''));}
function eventCompactHtml(e){const d=new Date(e.date+'T12:00:00');return `<div class="compact-item"><div class="date-box"><b>${d.getDate()}</b><small>${formatDate(d,{month:'short'})}</small></div><div><p><strong>${esc(e.title)}</strong></p><small class="muted">${esc(e.location||e.type||'Action')} · ${esc(e.time||'Toute la journée')}</small></div><span>›</span></div>`;}

function renderHome() {
  const now=new Date();const total=state.communes.length;const planned=state.communes.filter(c=>getStatus(c.code)==='planned').length;const visited=state.communes.filter(c=>getStatus(c.code)==='visited').length;
  const exchanges=state.exchanges.reduce((s,e)=>s+Number(e.quantity||1),0);const weekStart=new Date();weekStart.setDate(weekStart.getDate()-6);weekStart.setHours(0,0,0,0);
  const weekExchanges=state.exchanges.filter(e=>new Date(e.date+'T12:00:00')>=weekStart).reduce((s,e)=>s+Number(e.quantity||1),0);
  const pct=total?Math.round(visited/total*100):0;const days=Math.max(0,Math.ceil((ELECTION_DATE-now)/86400000));
  const visitEvents=state.events.filter(isVisitEvent);const unassigned=visitEvents.filter(e=>!(e.assigneeIds||[]).length).length;
  const values={daysLeft:days,statTotal:total||'—',statPlanned:planned,statVisited:visited,statExchanges:exchanges,statWeekExchanges:weekExchanges,statRetex:state.retex.length,statCandidates:state.candidates.length,statUnassigned:state.settings.teamMode?unassigned:'—',progressPct:pct+'%'};
  Object.entries(values).forEach(([id,v])=>{const el=document.getElementById(id);if(el)el.textContent=v;});
  document.getElementById('progressRing').style.strokeDashoffset=String(308-(308*pct/100));
  const next=DEADLINES.find(d=>new Date(d.date)>=now)||DEADLINES.at(-1);document.getElementById('nextDeadlineTitle').textContent=next.title;document.getElementById('nextDeadlineBadge').textContent=formatDate(next.date,{day:'numeric',month:'short'});document.getElementById('nextDeadlineText').textContent=next.text;
  const upcoming=[...state.events].filter(e=>new Date(e.date+'T'+(e.time||'00:00'))>=now).sort(eventSort).slice(0,4);document.getElementById('homeAgenda').innerHTML=upcoming.length?upcoming.map(eventCompactHtml).join(''):'<div class="empty">Aucune action prévue. Ajoutez une visite ou générez une tournée.</div>';
  const recentRetex=[...state.retex].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,4);document.getElementById('homeRetex').innerHTML=recentRetex.length?recentRetex.map(r=>`<div class="compact-item"><div class="date-box"><b>${new Date(r.date+'T12:00:00').getDate()}</b><small>${formatDate(r.date+'T12:00:00',{month:'short'})}</small></div><div><p><strong>${esc(r.title)}</strong></p><small class="muted">${esc(r.category)} · ${esc(r.sector)}</small></div><span>›</span></div>`).join(''):'<div class="empty">Aucune note RETEX. Le carnet peut commencer dès le premier déplacement.</div>';
  renderCoverageCharts();renderExchangeTypeChart();renderActivityChart();renderHomeCalendar();renderHomeTeam();
}


function isoFromLocalDate(date){const local=new Date(date.getTime()-date.getTimezoneOffset()*60000);return local.toISOString().slice(0,10);}
function calendarEventPlace(event){
  const location=String(event.location||'').trim();
  if(location)return location;
  return String(event.title||event.type||'Action').trim();
}
function ensureHomeCalendarState(){
  if(homeCalendarCursor&&homeCalendarSelected)return;
  const today=todayIso();
  const next=[...state.events].filter(e=>e.date>=today).sort(eventSort)[0];
  const seed=next?.date||today;
  homeCalendarCursor=seed.slice(0,7)+'-01';
  homeCalendarSelected=seed;
}
function shiftHomeCalendar(monthDelta){
  ensureHomeCalendarState();
  const cursor=new Date(homeCalendarCursor+'T12:00:00');
  cursor.setMonth(cursor.getMonth()+monthDelta,1);
  homeCalendarCursor=isoFromLocalDate(cursor).slice(0,7)+'-01';
  homeCalendarSelected=homeCalendarCursor;
  renderHomeCalendar();
}
function resetHomeCalendar(){
  const today=todayIso();
  homeCalendarCursor=today.slice(0,7)+'-01';
  homeCalendarSelected=today;
  renderHomeCalendar();
}
function selectHomeCalendarDay(iso){
  homeCalendarSelected=iso;
  if(homeCalendarCursor?.slice(0,7)!==iso.slice(0,7))homeCalendarCursor=iso.slice(0,7)+'-01';
  renderHomeCalendar();
}
function calendarDetailHtml(event){
  const names=candidateNames(event.assigneeIds);
  return `<article class="calendar-detail-item"><div class="calendar-detail-time"><b>${esc(event.time||'—')}</b><small>${esc(event.type||'Action')}</small></div><div><h4>${esc(event.title)}</h4><p><strong>${esc(calendarEventPlace(event))}</strong>${event.note?`<br>${esc(event.note)}`:''}</p>${state.settings.teamMode?`<div class="assignee-line">${names.length?names.map(n=>`<span class="assignee-tag">${esc(n)}</span>`).join(''):'<span class="assignee-tag none">Non attribuée</span>'}</div>`:''}</div><button class="mini-btn" data-edit-event="${event.id}" type="button">Modifier</button></article>`;
}
function renderHomeCalendar(){
  const grid=document.getElementById('homeCalendarGrid'),label=document.getElementById('homeCalendarLabel'),details=document.getElementById('homeCalendarDetails');
  if(!grid||!label||!details)return;
  ensureHomeCalendarState();
  const cursor=new Date(homeCalendarCursor+'T12:00:00');
  const year=cursor.getFullYear(),month=cursor.getMonth();
  label.textContent=new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric'}).format(cursor).replace(/^./,c=>c.toUpperCase());
  const first=new Date(year,month,1,12,0,0);const mondayOffset=(first.getDay()+6)%7;
  const eventsByDate=new Map();
  [...state.events].sort(eventSort).forEach(event=>{if(!eventsByDate.has(event.date))eventsByDate.set(event.date,[]);eventsByDate.get(event.date).push(event);});
  const today=todayIso();let html='';
  for(let i=0;i<42;i++){
    const date=new Date(year,month,1-mondayOffset+i,12,0,0);const iso=isoFromLocalDate(date);const events=eventsByDate.get(iso)||[];
    const inMonth=date.getMonth()===month,isToday=iso===today,isSelected=iso===homeCalendarSelected;
    const eventPreview=events.slice(0,2).map(event=>{const place=calendarEventPlace(event);const visit=isVisitEvent(event);return `<span class="calendar-event-chip ${visit?'visit':'action'}" title="${esc(event.title+' — '+place)}"><b>${esc(event.time||'')}</b><span>${esc(place)}</span></span>`;}).join('');
    const extra=events.length>2?`<span class="calendar-more">+${events.length-2} autre${events.length-2>1?'s':''}</span>`:'';
    html+=`<button class="calendar-day ${inMonth?'':'outside'} ${isToday?'today':''} ${isSelected?'selected':''} ${events.length?'has-events':''}" data-calendar-date="${iso}" type="button" role="gridcell" aria-label="${formatDate(iso+'T12:00:00',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}, ${events.length} action${events.length>1?'s':''}"><span class="calendar-day-number">${date.getDate()}</span><span class="calendar-events">${eventPreview}${extra}</span></button>`;
  }
  grid.innerHTML=html;
  const selectedEvents=(eventsByDate.get(homeCalendarSelected)||[]).sort(eventSort);
  const selectedLabel=formatDate(homeCalendarSelected+'T12:00:00',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  details.innerHTML=`<div class="calendar-details-head"><div><p class="eyebrow">JOUR SÉLECTIONNÉ</p><h4>${esc(selectedLabel.replace(/^./,c=>c.toUpperCase()))}</h4></div><span class="date-pill">${selectedEvents.length} action${selectedEvents.length>1?'s':''}</span></div>${selectedEvents.length?`<div class="calendar-detail-list">${selectedEvents.map(calendarDetailHtml).join('')}</div>`:'<div class="empty calendar-empty">Aucune action ce jour-là. Utilisez l’agenda pour ajouter une visite ou une réunion.</div>'}`;
}

function renderCoverageCharts() {
  const counts={todo:0,planned:0,visited:0};state.communes.forEach(c=>counts[getStatus(c.code)]++);const total=Math.max(1,state.communes.length);
  document.getElementById('coverageLabel').textContent=`${counts.visited} / ${state.communes.length}`;
  document.getElementById('coverageBars').innerHTML=`<span class="todo" style="width:${counts.todo/total*100}%"></span><span class="planned" style="width:${counts.planned/total*100}%"></span><span class="visited" style="width:${counts.visited/total*100}%"></span>`+
    `<div class="chart-legend" style="position:absolute;left:-9999px"><span>À faire ${counts.todo}</span></div>`;
  const legend=document.createElement('div');legend.className='chart-legend';legend.innerHTML=`<span><i class="dot todo"></i>À faire <b>${counts.todo}</b></span><span><i class="dot planned"></i>Planifiées <b>${counts.planned}</b></span><span><i class="dot visited"></i>Visitées <b>${counts.visited}</b></span>`;
  const chart=document.getElementById('coverageBars');chart.parentNode.querySelectorAll('.chart-legend.visible').forEach(x=>x.remove());legend.classList.add('visible');chart.after(legend);
  const rows=sectors().map(s=>{const cs=state.communes.filter(c=>c.sector===s);const done=cs.filter(c=>getStatus(c.code)==='visited').length;return {s,total:cs.length,done,pct:cs.length?Math.round(done/cs.length*100):0};}).sort((a,b)=>b.pct-a.pct).slice(0,6);
  document.getElementById('sectorProgress').innerHTML=rows.map(r=>`<div class="mini-progress-row"><span>${esc(r.s)}</span><div class="track"><div class="fill" style="width:${r.pct}%"></div></div><strong>${r.pct}%</strong></div>`).join('');
}

function renderExchangeTypeChart() {
  const sums={};EXCHANGE_TYPES.forEach(t=>sums[t]=0);state.exchanges.forEach(e=>sums[e.type]=(sums[e.type]||0)+Number(e.quantity||1));
  const rows=Object.entries(sums).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);const max=Math.max(1,...rows.map(r=>r[1]));const total=rows.reduce((s,r)=>s+r[1],0);document.getElementById('exchangeTotalLabel').textContent=total;
  document.getElementById('exchangeTypeChart').innerHTML=rows.length?rows.slice(0,7).map(([name,value])=>`<div class="bar-row"><span>${esc(name)}</span><div class="track"><div class="fill" style="width:${value/max*100}%"></div></div><strong>${value}</strong></div>`).join(''):'<div class="empty">Les types d’échanges apparaîtront ici dès les premières saisies.</div>';
}

function renderActivityChart() {
  const svg=document.getElementById('activityChart');if(!svg)return;const days=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const key=todayIso(-i);const value=state.exchanges.filter(e=>e.date===key).reduce((s,e)=>s+Number(e.quantity||1),0);days.push({date:d,key,value});}
  const max=Math.max(1,...days.map(d=>d.value));const w=760,h=220,padX=34,padTop=18,padBottom=32,chartH=h-padTop-padBottom;const step=(w-padX*2)/(days.length-1);
  const points=days.map((d,i)=>({x:padX+i*step,y:padTop+chartH-(d.value/max*chartH),...d}));const line=points.map(p=>`${p.x},${p.y}`).join(' ');const area=`${padX},${padTop+chartH} ${line} ${w-padX},${padTop+chartH}`;
  let html='';for(let i=0;i<=4;i++){const y=padTop+(chartH/4*i);html+=`<line class="grid" x1="${padX}" y1="${y}" x2="${w-padX}" y2="${y}"></line>`;}
  html+=`<polygon class="area" points="${area}"></polygon><polyline class="line" points="${line}"></polyline>`;
  points.forEach((p,i)=>{html+=`<circle class="point" cx="${p.x}" cy="${p.y}" r="4"><title>${formatDate(p.date,{day:'numeric',month:'short'})} : ${p.value}</title></circle>`;if(i%2===0||i===points.length-1)html+=`<text x="${p.x}" y="${h-8}" text-anchor="middle">${formatDate(p.date,{day:'numeric',month:'short'})}</text>`;});svg.innerHTML=html;
}

function filteredCommunes() {
  const q=(document.getElementById('communeSearch')?.value||'').trim().toLocaleLowerCase('fr');const status=document.getElementById('statusFilter')?.value||'all';const sector=document.getElementById('sectorFilter')?.value||'all';
  return state.communes.filter(c=>(!q||c.nom.toLocaleLowerCase('fr').includes(q))&&(status==='all'||getStatus(c.code)===status)&&(sector==='all'||c.sector===sector));
}
function renderTerritory() {
  const list=document.getElementById('communeList');if(!list)return;const communes=filteredCommunes();document.getElementById('communeCount').textContent=`${communes.length} commune${communes.length>1?'s':''}`;
  list.innerHTML=communes.length?communes.slice(0,400).map(c=>{const status=getStatus(c.code);return `<article class="commune-card"><div><h4>${esc(c.nom)}</h4><p>${esc(c.sector)} · ${Number(c.population||0).toLocaleString('fr-FR')} hab.</p></div><button class="status-btn ${status}" data-status-code="${c.code}" type="button">${STATUS_META[status].label}</button></article>`;}).join(''):'<div class="empty">Aucune commune ne correspond aux filtres.</div>';
  renderMap(communes);
}
function renderMap(communes) {
  const svg=document.getElementById('territoryMap');if(!svg||!state.communes.length)return;const lons=state.communes.map(c=>c.lon),lats=state.communes.map(c=>c.lat);const minLon=Math.min(...lons),maxLon=Math.max(...lons),minLat=Math.min(...lats),maxLat=Math.max(...lats);const filtered=new Set(communes.map(c=>c.code));
  svg.innerHTML=`<path d="M205 8 C280 35 320 95 302 154 C360 210 350 280 310 320 C330 386 290 458 226 528 C158 502 112 444 101 382 C54 328 70 258 97 218 C68 160 95 80 145 36 Z" fill="#eef1f5" stroke="#d4dae2" stroke-width="2"/>`+state.communes.map(c=>{const x=28+(c.lon-minLon)/(maxLon-minLon)*344;const y=18+(maxLat-c.lat)/(maxLat-minLat)*504;const status=getStatus(c.code);const fill=status==='visited'?'#2f8b6d':status==='planned'?'#3976b9':'#aeb7c2';return `<circle class="map-point" data-map-code="${c.code}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${Math.max(2,Math.min(6,2+Math.log10((c.population||100)+1)*.55)).toFixed(1)}" fill="${fill}" opacity="${filtered.has(c.code)?'.92':'.15'}"><title>${esc(c.nom)} · ${STATUS_META[status].label}</title></circle>`;}).join('');
}


function renderCandidateControls(){
  const teamOn=Boolean(state.settings.teamMode);
  document.querySelectorAll('.team-only').forEach(el=>el.classList.toggle('hidden',!teamOn));
  const teamToggle=document.getElementById('teamModeToggle');if(teamToggle)teamToggle.checked=teamOn;
  const listInput=document.getElementById('listNameInput');if(listInput&&document.activeElement!==listInput)listInput.value=state.listName||'';
  const sorted=[...state.candidates].sort((a,b)=>Number(a.position)-Number(b.position)||a.name.localeCompare(b.name,'fr'));
  const optionHtml=sorted.map(c=>`<option value="${c.id}">${c.position}. ${esc(c.name)}</option>`).join('');
  ['dayCandidateSelect','reportCandidate'].forEach(id=>{const el=document.getElementById(id);if(!el)return;const old=el.value;el.innerHTML=sorted.length?optionHtml:'<option value="">Aucun candidat</option>';if(sorted.some(c=>c.id===old))el.value=old;});
  const eventChecked=selectedIds('eventCandidatePicker');const routeChecked=selectedIds('routeCandidatePicker');
  renderCandidatePicker('eventCandidatePicker',eventChecked.length?eventChecked:(drafts.eventAssigneeIds||[]));
  renderCandidatePicker('routeCandidatePicker',routeChecked.length?routeChecked:(drafts.routeAssigneeIds||[]));
  const reportCandidateLabel=document.getElementById('reportCandidateLabel');if(reportCandidateLabel)reportCandidateLabel.classList.toggle('hidden',!teamOn||document.getElementById('reportType')?.value!=='candidate');
}
function renderCandidatePicker(containerId,checked=[]){const box=document.getElementById(containerId);if(!box)return;const selected=new Set(checked);box.innerHTML=state.candidates.length?[...state.candidates].sort((a,b)=>a.position-b.position).map(c=>`<label class="candidate-check"><input type="checkbox" value="${c.id}" ${selected.has(c.id)?'checked':''}>${esc(c.position+'. '+c.name)}</label>`).join(''):'<span class="muted">Ajoutez d’abord les candidats dans « Notre liste ».</span>';}
function visitWorkload(){const visits=state.events.filter(isVisitEvent),rows=state.candidates.map(c=>({id:c.id,name:c.name,count:visits.filter(e=>(e.assigneeIds||[]).includes(c.id)).length}));rows.push({id:'unassigned',name:'Non attribuées',count:visits.filter(e=>!(e.assigneeIds||[]).length).length,unassigned:true});return rows;}
function workloadHtml(){const rows=visitWorkload(),max=Math.max(1,...rows.map(r=>r.count));return rows.length?rows.map(r=>`<div class="workload-row ${r.unassigned?'unassigned':''}"><span>${esc(r.name)}</span><div class="track"><div class="fill" style="width:${r.count/max*100}%"></div></div><strong>${r.count}</strong></div>`).join(''):'<div class="empty">Aucune donnée collective.</div>';}
function renderHomeTeam(){const panel=document.getElementById('homeTeamPanel');if(!panel)return;panel.classList.toggle('hidden',!state.settings.teamMode);if(!state.settings.teamMode)return;document.getElementById('candidateWorkloadChart').innerHTML=workloadHtml();const unassigned=state.events.filter(isVisitEvent).filter(e=>!(e.assigneeIds||[]).length);document.getElementById('unassignedHome').innerHTML=unassigned.length?`<div class="attention-card"><p><b>${unassigned.length} visite${unassigned.length>1?'s':''}</b> sans candidat affecté.</p><button class="mini-btn" data-nav="team" type="button">Répartir</button></div>`:'<div class="empty">Toutes les visites sont attribuées.</div>';}
function candidateFromForm(){return{id:document.getElementById('candidateId').value||uid('candidate'),position:Math.min(6,Math.max(1,Number(document.getElementById('candidatePosition').value)||1)),name:document.getElementById('candidateName').value.trim(),role:document.getElementById('candidateRole').value.trim(),sector:document.getElementById('candidateSector').value,availability:document.getElementById('candidateAvailability').value.trim(),updatedAt:new Date().toISOString()};}
function submitCandidate(ev){ev.preventDefault();const item=candidateFromForm();if(!item.name)return;const index=state.candidates.findIndex(c=>c.id===item.id);if(index<0&&state.candidates.length>=6)return showToast('La liste comporte déjà six candidats');if(index>=0){item.createdAt=state.candidates[index].createdAt;state.candidates[index]=item;}else{item.createdAt=new Date().toISOString();state.candidates.push(item);}state.settings.teamMode=true;saveState();clearCandidateForm();renderAll();showToast(index>=0?'Candidat modifié':'Candidat ajouté');}
function clearCandidateForm(){document.getElementById('candidateForm')?.reset();const id=document.getElementById('candidateId');if(id)id.value='';const pos=document.getElementById('candidatePosition');if(pos)pos.value=String(Math.min(6,state.candidates.length+1));const title=document.getElementById('candidateFormTitle');if(title)title.textContent='Ajouter un candidat';document.getElementById('cancelCandidateEditBtn')?.classList.add('hidden');delete drafts.candidate;saveDrafts();}
function editCandidate(id){const c=candidateById(id);if(!c)return;const map={candidateId:c.id,candidatePosition:c.position,candidateName:c.name,candidateRole:c.role,candidateSector:c.sector,candidateAvailability:c.availability};Object.entries(map).forEach(([key,value])=>{const el=document.getElementById(key);if(el)el.value=value||'';});document.getElementById('candidateFormTitle').textContent='Modifier le candidat';document.getElementById('cancelCandidateEditBtn').classList.remove('hidden');document.getElementById('candidateForm').scrollIntoView({behavior:'smooth'});}
function deleteCandidate(id){if(!confirmDelete('Supprimer ce candidat et retirer ses attributions ?'))return;state.candidates=state.candidates.filter(c=>c.id!==id);state.events=state.events.map(e=>({...e,assigneeIds:(e.assigneeIds||[]).filter(x=>x!==id)}));saveState();renderAll();showToast('Candidat supprimé');}
function toggleEventAssignee(eventId,candidateId){const e=state.events.find(x=>x.id===eventId);if(!e)return;const set=new Set(e.assigneeIds||[]);set.has(candidateId)?set.delete(candidateId):set.add(candidateId);e.assigneeIds=[...set];saveState();renderAll();}
function renderTeam(){const content=document.getElementById('teamModeContent');if(!content)return;content.classList.toggle('hidden',!state.settings.teamMode);document.getElementById('candidateCountBadge').textContent=`${state.candidates.length} / 6`;const visits=state.events.filter(isVisitEvent).sort(eventSort);const unassigned=visits.filter(e=>!(e.assigneeIds||[]).length).length;document.getElementById('teamUnassignedBadge').textContent=`${unassigned} non attribuée${unassigned>1?'s':''}`;document.getElementById('teamWorkloadChart').innerHTML=workloadHtml();
  const list=document.getElementById('candidateList');list.innerHTML=state.candidates.length?[...state.candidates].sort((a,b)=>a.position-b.position).map(c=>`<article class="candidate-card"><div class="candidate-rank">${c.position}</div><div><h4>${esc(c.name)}</h4><p>${esc(c.role||'Candidat de la liste')}${c.sector?` · ${esc(c.sector)}`:''}${c.availability?`<br>${esc(c.availability)}`:''}</p></div><div class="candidate-actions"><button data-edit-candidate="${c.id}" title="Modifier">✎</button><button class="delete" data-delete-candidate="${c.id}" title="Supprimer">×</button></div></article>`).join(''):'<div class="empty">Ajoutez les candidats de la liste. Le mode collectif reste facultatif.</div>';
  const assignments=document.getElementById('visitAssignmentList');assignments.innerHTML=visits.length?visits.map(e=>`<article class="assignment-card"><div class="assignment-head"><div><h4>${esc(e.title)}</h4><p>${formatDate(e.date+'T12:00:00',{day:'numeric',month:'short',year:'numeric'})}${e.time?' · '+esc(e.time):''}${e.location?' · '+esc(e.location):''}</p></div><button class="mini-btn" data-share-event="${e.id}" type="button">Partager</button></div><div class="assignment-chips">${state.candidates.length?[...state.candidates].sort((a,b)=>a.position-b.position).map(c=>`<button class="assignment-chip ${(e.assigneeIds||[]).includes(c.id)?'active':''}" data-toggle-event-assignee="${e.id}:${c.id}" type="button">${esc(c.position+'. '+c.name)}</button>`).join(''):'<span class="muted">Aucun candidat enregistré.</span>'}</div></article>`).join(''):'<div class="empty">Aucune visite ou réunion enregistrée dans l’agenda.</div>';
  renderDayMissions();
}
function renderDayMissions(){const box=document.getElementById('dayMissionList');if(!box)return;const candidateId=document.getElementById('dayCandidateSelect')?.value,date=document.getElementById('dayDate')?.value||todayIso();const events=state.events.filter(e=>e.date===date&&(!candidateId||(e.assigneeIds||[]).includes(candidateId))).sort(eventSort);box.innerHTML=events.length?events.map(e=>`<article class="mission-card"><time>${esc(e.time||'—')}</time><div><h4>${esc(e.title)}</h4><p>${esc(e.location||e.type)}${e.note?`<br>${esc(e.note)}`:''}</p></div></article>`).join(''):'<div class="empty">Aucune mission pour cette sélection.</div>';}
function dayText(){const candidate=candidateById(document.getElementById('dayCandidateSelect').value),date=document.getElementById('dayDate').value,events=state.events.filter(e=>e.date===date&&(e.assigneeIds||[]).includes(candidate?.id)).sort(eventSort);return [`Feuille de route — ${candidate?.name||'Candidat'}`,formatDate(date+'T12:00:00',{weekday:'long',day:'numeric',month:'long',year:'numeric'}),state.listName?`Liste : ${state.listName}`:'',...events.flatMap((e,i)=>['',`${i+1}. ${e.time||'—'} — ${e.title}`,e.location?`Lieu : ${e.location}`:'',e.note?`Préparation : ${e.note}`:''])].filter(Boolean).join('\n');}
function shareDay(){const c=candidateById(document.getElementById('dayCandidateSelect').value);shareText(`Feuille de route — ${c?.name||'candidat'}`,dayText());}
function downloadDayWord(){const c=candidateById(document.getElementById('dayCandidateSelect').value),text=dayText();const html=`<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial;color:#222;margin:38px;line-height:1.5}h1{color:#0b1f3a;border-bottom:3px solid #b32838;padding-bottom:10px}pre{white-space:pre-wrap;font-family:Calibri,Arial;font-size:11pt}</style></head><body><h1>Feuille de route</h1><pre>${esc(text)}</pre></body></html>`;downloadBlob('\ufeff'+html,`feuille-route-${slugify(c?.name||'candidat')}-${document.getElementById('dayDate').value}.doc`,'application/msword;charset=utf-8');showToast('Feuille de route Word générée');}

function showJournalTab(tab) {
  currentJournalTab=tab;document.querySelectorAll('[data-journal-tab]').forEach(b=>b.classList.toggle('active',b.dataset.journalTab===tab));document.querySelectorAll('.journal-pane').forEach(p=>p.classList.toggle('active',p.id===`journal-${tab}`));if(tab==='history')renderJournalHistory();
}
function exchangeFromForm() { return {id:document.getElementById('exchangeId').value||uid('ex'),date:document.getElementById('exchangeDate').value,sector:document.getElementById('exchangeSector').value,type:document.getElementById('exchangeType').value,theme:document.getElementById('exchangeTheme').value,quantity:Math.max(1,Number(document.getElementById('exchangeQuantity').value)||1),quality:Number(document.getElementById('exchangeQuality').value)||3,note:document.getElementById('exchangeNote').value.trim(),followUp:document.getElementById('exchangeFollowUp').value.trim(),updatedAt:new Date().toISOString()}; }
function submitExchange(ev) {
  ev.preventDefault();const item=exchangeFromForm();const existing=state.exchanges.findIndex(x=>x.id===item.id);if(existing>=0){item.createdAt=state.exchanges[existing].createdAt;state.exchanges[existing]=item;}else{item.createdAt=new Date().toISOString();state.exchanges.push(item);}saveState();clearExchangeForm();renderAll();showToast(existing>=0?'Échange modifié':'Échange enregistré');showJournalTab('history');
}
function retexFromForm() { return {id:document.getElementById('retexId').value||uid('retex'),date:document.getElementById('retexDate').value,category:document.getElementById('retexCategory').value,sector:document.getElementById('retexSector').value,title:document.getElementById('retexTitle').value.trim(),context:document.getElementById('retexContext').value.trim(),lesson:document.getElementById('retexLesson').value.trim(),actions:document.getElementById('retexActions').value.trim(),tags:document.getElementById('retexTags').value.split(',').map(x=>x.trim()).filter(Boolean),updatedAt:new Date().toISOString()}; }
function submitRetex(ev) {
  ev.preventDefault();const item=retexFromForm();if(!item.title)return;const existing=state.retex.findIndex(x=>x.id===item.id);if(existing>=0){item.createdAt=state.retex[existing].createdAt;state.retex[existing]=item;}else{item.createdAt=new Date().toISOString();state.retex.push(item);}saveState();clearRetexForm();renderAll();showToast(existing>=0?'Note RETEX modifiée':'Note RETEX enregistrée');showJournalTab('history');
}
function clearExchangeForm() { document.getElementById('exchangeForm').reset();document.getElementById('exchangeId').value='';document.getElementById('exchangeDate').value=todayIso();document.getElementById('exchangeQuantity').value='1';document.getElementById('exchangeQuality').value='3';document.getElementById('exchangeFormTitle').textContent='Enregistrer un échange';document.getElementById('cancelExchangeEditBtn').classList.add('hidden');delete drafts.exchange;saveDrafts(); }
function clearRetexForm() { document.getElementById('retexForm').reset();document.getElementById('retexId').value='';document.getElementById('retexDate').value=todayIso();document.getElementById('retexFormTitle').textContent='Ajouter une note RETEX';document.getElementById('cancelRetexEditBtn').classList.add('hidden');delete drafts.retex;saveDrafts(); }
function editExchange(id) { const e=state.exchanges.find(x=>x.id===id);if(!e)return;showJournalTab('exchange');navigate('journal');const map={exchangeId:e.id,exchangeDate:e.date,exchangeSector:e.sector,exchangeType:e.type,exchangeTheme:e.theme,exchangeQuantity:e.quantity,exchangeQuality:e.quality,exchangeNote:e.note,exchangeFollowUp:e.followUp};Object.entries(map).forEach(([id,v])=>{const el=document.getElementById(id);if(el)el.value=v??'';});document.getElementById('exchangeFormTitle').textContent='Modifier l’échange';document.getElementById('cancelExchangeEditBtn').classList.remove('hidden'); }
function editRetex(id) { const r=state.retex.find(x=>x.id===id);if(!r)return;showJournalTab('retex');navigate('journal');const map={retexId:r.id,retexDate:r.date,retexCategory:r.category,retexSector:r.sector,retexTitle:r.title,retexContext:r.context,retexLesson:r.lesson,retexActions:r.actions,retexTags:(r.tags||[]).join(', ')};Object.entries(map).forEach(([id,v])=>{const el=document.getElementById(id);if(el)el.value=v??'';});document.getElementById('retexFormTitle').textContent='Modifier la note RETEX';document.getElementById('cancelRetexEditBtn').classList.remove('hidden'); }
function confirmDelete(message){return !state.settings.confirmDelete||confirm(message);}
function deleteJournal(kind,id) { if(!confirmDelete('Supprimer définitivement cet élément du carnet ?'))return;if(kind==='exchange')state.exchanges=state.exchanges.filter(x=>x.id!==id);else state.retex=state.retex.filter(x=>x.id!==id);saveState();renderAll();showToast('Élément supprimé'); }
function renderJournalHistory() {
  const box=document.getElementById('journalHistoryList');if(!box)return;const q=(document.getElementById('journalSearch')?.value||'').toLocaleLowerCase('fr');const kind=document.getElementById('journalKindFilter')?.value||'all';const sector=document.getElementById('journalSectorFilter')?.value||'all';
  const items=[...state.exchanges.map(x=>({...x,kind:'exchange'})),...state.retex.map(x=>({...x,kind:'retex'}))].filter(x=>(kind==='all'||x.kind===kind)&&(sector==='all'||x.sector===sector)).filter(x=>!q||JSON.stringify(x).toLocaleLowerCase('fr').includes(q)).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.updatedAt||'').localeCompare(a.updatedAt||''));
  box.innerHTML=items.length?items.map(x=>x.kind==='exchange'?`<article class="journal-card exchange"><div class="journal-card-head"><div><h4>${esc(x.type)} · ${Number(x.quantity||1)} échange${Number(x.quantity||1)>1?'s':''}</h4><div class="journal-meta">${formatDate(x.date+'T12:00:00',{day:'numeric',month:'long',year:'numeric'})} · ${esc(x.sector)} · ${esc(x.theme)} · qualité ${x.quality}/5</div></div><div class="journal-actions"><button data-edit-exchange="${x.id}" title="Modifier">✎</button><button class="delete" data-delete-journal="exchange:${x.id}" title="Supprimer">×</button></div></div>${x.note?`<p>${esc(x.note)}</p>`:''}${x.followUp?`<p><strong>Suite :</strong> ${esc(x.followUp)}</p>`:''}</article>`:`<article class="journal-card retex"><div class="journal-card-head"><div><h4>${esc(x.title)}</h4><div class="journal-meta">${formatDate(x.date+'T12:00:00',{day:'numeric',month:'long',year:'numeric'})} · ${esc(x.category)} · ${esc(x.sector)}</div></div><div class="journal-actions"><button data-edit-retex="${x.id}" title="Modifier">✎</button><button class="delete" data-delete-journal="retex:${x.id}" title="Supprimer">×</button></div></div>${x.context?`<p>${esc(x.context)}</p>`:''}${x.lesson?`<p><strong>Enseignement :</strong> ${esc(x.lesson)}</p>`:''}${x.actions?`<p><strong>Actions :</strong> ${esc(x.actions)}</p>`:''}${x.tags?.length?`<div class="tag-list">${x.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>`:''}</article>`).join(''):'<div class="empty">Le carnet est vide pour ces filtres.</div>';
}

function setupDraft(formId,key,fieldIds,statusId) {
  const form=document.getElementById(formId);if(!form)return;const saved=drafts[key]||{};fieldIds.forEach(id=>{const el=document.getElementById(id);if(!el)return;if(saved[id]!==undefined&&saved[id]!==null){if(el.type==='checkbox')el.checked=Boolean(saved[id]);else el.value=saved[id];}el.addEventListener('input',()=>saveFormDraft(key,fieldIds,statusId));el.addEventListener('change',()=>saveFormDraft(key,fieldIds,statusId));});
}
function saveFormDraft(key,fieldIds,statusId) { drafts[key]=drafts[key]||{};fieldIds.forEach(id=>{const el=document.getElementById(id);if(el)drafts[key][id]=el.type==='checkbox'?el.checked:el.value;});drafts[key].savedAt=new Date().toISOString();saveDrafts();const status=statusId?document.getElementById(statusId):null;if(status)status.textContent=`Brouillon enregistré à ${new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}`; }
function clearEventForm() { document.getElementById('eventForm').reset();document.getElementById('eventId').value='';document.getElementById('eventDate').value=todayIso(1);document.getElementById('eventTime').value='18:00';document.getElementById('eventFormTitle').textContent='Ajouter une action';document.getElementById('eventSubmitBtn').textContent='Ajouter à l’agenda';document.getElementById('cancelEventEditBtn').classList.add('hidden');renderCandidatePicker('eventCandidatePicker',[]);delete drafts.event;delete drafts.eventAssigneeIds;saveDrafts(); }

function addEvent(ev) { ev.preventDefault();const id=document.getElementById('eventId').value||uid('event'),item={id,title:document.getElementById('eventTitle').value.trim(),type:document.getElementById('eventType').value,date:document.getElementById('eventDate').value,time:document.getElementById('eventTime').value,location:document.getElementById('eventLocation').value.trim(),note:document.getElementById('eventNote').value.trim(),assigneeIds:state.settings.teamMode?selectedIds('eventCandidatePicker'):[],updatedAt:new Date().toISOString()};if(!item.title||!item.date)return;const index=state.events.findIndex(e=>e.id===id);if(index>=0){item.createdAt=state.events[index].createdAt;state.events[index]=item;}else{item.createdAt=new Date().toISOString();state.events.push(item);}saveState();clearEventForm();renderAll();showToast(index>=0?'Action modifiée':'Action ajoutée'); }
function renderAgenda() { const now=new Date();let events=[...state.events].sort(eventSort);if(currentAgendaFilter==='future')events=events.filter(e=>new Date(e.date+'T'+(e.time||'23:59'))>=now);if(currentAgendaFilter==='past')events=events.filter(e=>new Date(e.date+'T'+(e.time||'23:59'))<now).reverse();const list=document.getElementById('agendaList');if(!list)return;list.innerHTML=events.length?events.map(e=>{const d=new Date(e.date+'T12:00:00'),names=candidateNames(e.assigneeIds);return `<article class="agenda-item"><div class="date-box"><b>${d.getDate()}</b><small>${formatDate(d,{month:'short'})}</small></div><div><h4>${esc(e.title)}</h4><p>${esc(e.type)} · ${esc(e.time||'Toute la journée')}${e.location?' · '+esc(e.location):''}</p>${e.note?`<div class="event-note">${esc(e.note)}</div>`:''}${state.settings.teamMode?`<div class="assignee-line">${names.length?names.map(n=>`<span class="assignee-tag">${esc(n)}</span>`).join(''):'<span class="assignee-tag none">Non attribuée</span>'}</div>`:''}</div><div class="agenda-actions"><button class="share" data-share-event="${e.id}" type="button" title="Partager">↗</button><button data-edit-event="${e.id}" type="button" title="Modifier">✎</button><button class="delete" data-delete-event="${e.id}" type="button" title="Supprimer">×</button></div></article>`;}).join(''):'<div class="empty">Aucune action dans cette période.</div>'; }
function editEvent(id){const e=state.events.find(x=>x.id===id);if(!e)return;navigate('agenda');const map={eventId:e.id,eventTitle:e.title,eventType:e.type,eventDate:e.date,eventTime:e.time,eventLocation:e.location,eventNote:e.note};Object.entries(map).forEach(([key,value])=>{const el=document.getElementById(key);if(el)el.value=value||'';});renderCandidatePicker('eventCandidatePicker',e.assigneeIds||[]);document.getElementById('eventFormTitle').textContent='Modifier l’action';document.getElementById('eventSubmitBtn').textContent='Enregistrer les modifications';document.getElementById('cancelEventEditBtn').classList.remove('hidden');document.getElementById('eventForm').scrollIntoView({behavior:'smooth'});}
function shareEvent(id){const e=state.events.find(x=>x.id===id);if(e)shareText(e.title,missionText(e));}
function deleteEvent(id){if(!confirmDelete('Supprimer cette action de l’agenda ?'))return;state.events=state.events.filter(e=>e.id!==id);saveState();renderAll();showToast('Action supprimée');}

function populateRouteOptions() { const select=document.getElementById('routeStart');if(!select)return;const value=select.value;select.innerHTML=state.communes.map(c=>`<option value="${c.code}">${esc(c.nom)}</option>`).join('');const mulhouse=state.communes.find(c=>c.nom==='Mulhouse');select.value=state.communes.some(c=>c.code===value)?value:(mulhouse?.code||state.communes[0]?.code||''); }
function prepareRouteView(){populateRouteOptions();renderRouteSelected();}
function addRouteCommune(){const input=document.getElementById('routeCommuneSearch');const q=input.value.trim().toLocaleLowerCase('fr');if(!q)return;const match=state.communes.find(c=>c.nom.toLocaleLowerCase('fr')===q)||state.communes.find(c=>c.nom.toLocaleLowerCase('fr').startsWith(q));if(!match)return showToast('Commune introuvable');if(routeSelected.includes(match.code))return showToast('Commune déjà ajoutée');if(routeSelected.length>=12)return showToast('Maximum 12 communes');routeSelected.push(match.code);input.value='';renderRouteSelected();}
function renderRouteSelected(){const box=document.getElementById('routeSelected');if(!box)return;drafts.routeSelected=routeSelected;saveDrafts();box.innerHTML=routeSelected.map(code=>{const c=state.communes.find(x=>x.code===code);return c?`<span class="chip">${esc(c.nom)}<button data-remove-route="${code}" type="button">×</button></span>`:'';}).join('');}
function haversine(a,b){const R=6371,rad=Math.PI/180,dLat=(b.lat-a.lat)*rad,dLon=(b.lon-a.lon)*rad,x=Math.sin(dLat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(x));}
function optimizeRoute(start,stops){const remaining=[...stops],route=[],legs=[];let current=start;while(remaining.length){let bestIndex=0,bestDistance=Infinity;remaining.forEach((c,i)=>{const d=haversine(current,c);if(d<bestDistance){bestDistance=d;bestIndex=i;}});const next=remaining.splice(bestIndex,1)[0];route.push(next);legs.push(bestDistance);current=next;}return{route,legs,total:legs.reduce((a,b)=>a+b,0)};}
function timeAdd(baseTime,minutes){const[h,m]=baseTime.split(':').map(Number);const d=new Date(2000,0,1,h,m+minutes);return d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});}
function generateRoute(){if(routeSelected.length<2)return showToast('Ajoutez au moins 2 communes');const start=state.communes.find(c=>c.code===document.getElementById('routeStart').value);const stops=routeSelected.map(code=>state.communes.find(c=>c.code===code)).filter(Boolean);const result=optimizeRoute(start,stops);const duration=Number(document.getElementById('routeDuration').value),startTime=document.getElementById('routeTime').value||'09:00';let elapsed=0;const timed=result.route.map((c,i)=>{elapsed+=Math.round(result.legs[i]*2.1);const arrival=timeAdd(startTime,elapsed),departure=timeAdd(startTime,elapsed+duration);elapsed+=duration;return{...c,arrival,departure,distance:result.legs[i]};});lastRoute={start,...result,timed,date:document.getElementById('routeDate').value,startTime,duration};document.getElementById('routeDistance').textContent=`≈ ${Math.round(result.total)} km`;document.getElementById('routeResult').innerHTML=timed.map(c=>`<li><strong>${esc(c.nom)}</strong><small>${c.arrival}–${c.departure} · trajet précédent ≈ ${Math.round(c.distance)} km</small></li>`).join('');document.getElementById('routeResultPanel').classList.remove('hidden');}
function saveRouteToAgenda(){if(!lastRoute)return;const names=lastRoute.timed.map(c=>c.nom);state.events.push({id:uid('route'),title:`Tournée · ${names.length} communes`,type:'Déplacement',date:lastRoute.date,time:lastRoute.startTime,location:`${lastRoute.start.nom} → ${names.join(' → ')}`,note:`Distance estimée : ${Math.round(lastRoute.total)} km`,assigneeIds:state.settings.teamMode?selectedIds('routeCandidatePicker'):[],createdAt:new Date().toISOString()});names.forEach(name=>{const c=state.communes.find(x=>x.nom===name);if(c&&getStatus(c.code)==='todo')state.statuses[c.code]='planned';});saveState();renderAll();showToast('Tournée ajoutée à l’agenda');navigate('agenda');}
function copyRoute(){if(!lastRoute)return;const names=candidateNames(selectedIds('routeCandidatePicker'));const text=[`Tournée du ${formatDate(lastRoute.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}`,`Départ ${lastRoute.startTime} — ${lastRoute.start.nom}`,names.length?`Candidats : ${names.join(', ')}`:'',...lastRoute.timed.map((c,i)=>`${i+1}. ${c.nom} · ${c.arrival}-${c.departure}`),`Distance estimée : ${Math.round(lastRoute.total)} km`].filter(Boolean).join('\n');shareText('Tournée de campagne',text);}

function renderTimeline(){const box=document.getElementById('timeline');if(!box)return;const now=new Date(),nextIndex=DEADLINES.findIndex(d=>new Date(d.date)>=now);box.innerHTML=DEADLINES.map((d,i)=>`<div class="timeline-item ${new Date(d.date)<now?'done':i===nextIndex?'next':''}"><time>${esc(d.short)} 2026</time><p><strong>${esc(d.title)}</strong><br><span class="muted">${esc(d.text)}</span></p></div>`).join('');}
function renderSimRows(){const box=document.getElementById('simRows');if(!box)return;box.innerHTML=state.simLists.map((l,i)=>`<div class="sim-row"><input data-sim-name="${i}" value="${esc(l.name)}" aria-label="Nom de la liste"><input data-sim-votes="${i}" type="number" min="0" step="1" value="${Number(l.votes)||0}" aria-label="Voix"><button data-remove-sim="${i}" type="button" aria-label="Supprimer">×</button></div>`).join('');}
function syncSimInputs(){document.querySelectorAll('[data-sim-name]').forEach(el=>state.simLists[Number(el.dataset.simName)].name=el.value.trim()||`Liste ${Number(el.dataset.simName)+1}`);document.querySelectorAll('[data-sim-votes]').forEach(el=>state.simLists[Number(el.dataset.simVotes)].votes=Math.max(0,Number(el.value)||0));saveState();}
function runSimulation(){syncSimInputs();const lists=state.simLists.map((l,i)=>({...l,index:i,seats:0})),quotients=[];lists.forEach(l=>{for(let d=1;d<=4;d++)quotients.push({index:l.index,divisor:d,value:l.votes/d});});quotients.sort((a,b)=>b.value-a.value||lists[b.index].votes-lists[a.index].votes);quotients.slice(0,4).forEach(q=>lists[q.index].seats++);const total=lists.reduce((s,l)=>s+l.votes,0),max=Math.max(1,...lists.map(l=>l.votes));document.getElementById('simTotalVotes').textContent=`${total.toLocaleString('fr-FR')} voix`;document.getElementById('simResult').innerHTML=lists.map(l=>`<div class="result-line"><span><b>${esc(l.name)}</b><br><small class="muted">${l.votes.toLocaleString('fr-FR')} voix</small></span><div class="bar-track"><div class="bar-fill" style="width:${l.votes/max*100}%"></div></div><strong>${l.seats} siège${l.seats>1?'s':''}</strong></div>`).join('');document.getElementById('quotientTable').innerHTML=`<table><thead><tr><th>Liste</th><th>÷1</th><th>÷2</th><th>÷3</th><th>÷4</th></tr></thead><tbody>${lists.map(l=>`<tr><td>${esc(l.name)}</td>${[1,2,3,4].map(d=>`<td>${Math.round(l.votes/d).toLocaleString('fr-FR')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;document.getElementById('simResultPanel').classList.remove('hidden');}

function toIcsDate(date,time='09:00'){return date.replaceAll('-','')+'T'+time.replace(':','')+'00';}
function icsEscape(s=''){return String(s).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');}
function exportIcs(){const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Cap Sénat 68//FR','CALSCALE:GREGORIAN'];state.events.forEach(e=>{const start=toIcsDate(e.date,e.time||'09:00');const[hh,mm]=(e.time||'09:00').split(':').map(Number),endM=hh*60+mm+60,end=`${String(Math.floor(endM/60)%24).padStart(2,'0')}:${String(endM%60).padStart(2,'0')}`;lines.push('BEGIN:VEVENT',`UID:${e.id}@cap-senat-68`,`DTSTAMP:${toIcsDate(todayIso(),'00:00')}Z`,`DTSTART:${start}`,`DTEND:${toIcsDate(e.date,end)}`,`SUMMARY:${icsEscape(e.title)}`,`LOCATION:${icsEscape(e.location||'')}`,`DESCRIPTION:${icsEscape([e.type,candidateNames(e.assigneeIds).length?'Candidats : '+candidateNames(e.assigneeIds).join(', '):'',e.note].filter(Boolean).join(' — '))}`,'END:VEVENT');});lines.push('END:VCALENDAR');downloadBlob(lines.join('\r\n'),'agenda-senatoriales-68.ics','text/calendar;charset=utf-8');}

function downloadBlob(content,filename,type){const blob=content instanceof Blob?content:new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}

function reportFilters(){return{start:document.getElementById('reportStart').value,end:document.getElementById('reportEnd').value};}
function getReportData(){const{start,end}=reportFilters(),type=document.getElementById('reportType').value,candidateId=document.getElementById('reportCandidate')?.value;let events=state.events.filter(x=>inDateRange(x.date,start,end)).sort(eventSort);if(type==='candidate'&&candidateId)events=events.filter(e=>(e.assigneeIds||[]).includes(candidateId));return{events,exchanges:state.exchanges.filter(x=>inDateRange(x.date,start,end)).sort((a,b)=>a.date.localeCompare(b.date)),retex:state.retex.filter(x=>inDateRange(x.date,start,end)).sort((a,b)=>a.date.localeCompare(b.date))};}
function documentTable(headers,rows){return `<table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;}
function buildReportHtml() {
  const type=document.getElementById('reportType').value,title=document.getElementById('reportTitle').value.trim()||document.getElementById('reportType').selectedOptions[0].text,intro=document.getElementById('reportIntro').value.trim(),data=getReportData();
  const includeStats=document.getElementById('reportIncludeStats').checked,includeAgenda=document.getElementById('reportIncludeAgenda').checked,includeExchanges=document.getElementById('reportIncludeExchanges').checked,includeRetex=document.getElementById('reportIncludeRetex').checked;
  const totalEx=data.exchanges.reduce((s,e)=>s+Number(e.quantity||1),0),visited=state.communes.filter(c=>getStatus(c.code)==='visited').length,planned=state.communes.filter(c=>getStatus(c.code)==='planned').length;
  let body=`<h1>${esc(title)}</h1>${state.listName?`<p><strong>${esc(state.listName)}</strong></p>`:''}<p><em>Généré le ${new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})} depuis Cap Sénat 68.</em></p>${intro?`<p>${esc(intro)}</p>`:''}`;
  if(includeStats)body+=`<h2>Indicateurs</h2>${documentTable(['Indicateur','Valeur'],[['Communes visitées',visited],['Communes planifiées',planned],['Échanges sur la période',totalEx],['Notes RETEX sur la période',data.retex.length],['Actions d’agenda sur la période',data.events.length]])}`;
  if(type==='weekly')body+=`<h2>Priorités de la semaine</h2><ul><li>Préparer les prochaines visites planifiées.</li><li>Traiter les suites mentionnées dans le carnet d’échanges.</li><li>Intégrer les enseignements RETEX aux messages et à l’organisation.</li></ul>`;
  if(type==='territory'){const sectorRows=sectors().map(s=>{const cs=state.communes.filter(c=>c.sector===s);return[s,cs.length,cs.filter(c=>getStatus(c.code)==='planned').length,cs.filter(c=>getStatus(c.code)==='visited').length];});body+=`<h2>Couverture territoriale</h2>${documentTable(['Territoire','Communes','Planifiées','Visitées'],sectorRows)}`;}
  if(type==='team')body+=`<h2>Composition de la liste</h2>${state.candidates.length?documentTable(['Position','Candidat','Rôle','Secteur','Disponibilités'],[...state.candidates].sort((a,b)=>a.position-b.position).map(c=>[c.position,c.name,c.role||'',c.sector||'',c.availability||''])):'<p>Aucun candidat enregistré.</p>'}`;
  if(includeAgenda&&(type==='campaign'||type==='weekly'||type==='agenda'||type==='journal'||type==='team'||type==='candidate'))body+=`<h2>${type==='candidate'?'Feuille de route':'Agenda'}</h2>${data.events.length?documentTable(['Date','Heure','Action','Type','Lieu','Candidats','Préparation'],data.events.map(e=>[formatDate(e.date+'T12:00:00',{day:'numeric',month:'long',year:'numeric'}),e.time||'',e.title,e.type,e.location||'',candidateNames(e.assigneeIds).join(', ')||'Non attribué',e.note||''])):'<p>Aucune action sur la période.</p>'}`;
  if(includeExchanges&&(type==='campaign'||type==='weekly'||type==='journal'))body+=`<h2>Échanges de campagne</h2>${data.exchanges.length?documentTable(['Date','Territoire','Type','Thème','Nombre','Qualité','Note','Suite'],data.exchanges.map(e=>[formatDate(e.date+'T12:00:00',{day:'numeric',month:'long',year:'numeric'}),e.sector,e.type,e.theme,e.quantity,e.quality+'/5',e.note||'',e.followUp||''])):'<p>Aucun échange sur la période.</p>'}`;
  if(includeRetex&&(type==='campaign'||type==='weekly'||type==='retex'||type==='journal'))body+=`<h2>Enseignements RETEX</h2>${data.retex.length?data.retex.map(r=>`<h3>${esc(r.title)}</h3><p><strong>${esc(r.category)} · ${esc(r.sector)} · ${formatDate(r.date+'T12:00:00',{day:'numeric',month:'long',year:'numeric'})}</strong></p>${r.context?`<p>${esc(r.context)}</p>`:''}${r.lesson?`<p><strong>Enseignement :</strong> ${esc(r.lesson)}</p>`:''}${r.actions?`<p><strong>Actions :</strong> ${esc(r.actions)}</p>`:''}`).join(''):'<p>Aucune note RETEX sur la période.</p>'}`;
  return `<article>${body}</article>`;
}
function previewReport(){reportHtmlCache=buildReportHtml();document.getElementById('reportPreview').innerHTML=reportHtmlCache;document.getElementById('reportPreviewPanel').classList.remove('hidden');document.getElementById('reportPreviewPanel').scrollIntoView({behavior:'smooth'});}
function downloadWord(){reportHtmlCache=buildReportHtml();const title=document.getElementById('reportTitle').value.trim()||'document-campagne';const html=`<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial,sans-serif;color:#222;line-height:1.45;margin:36px}h1{color:#0b1f3a;border-bottom:3px solid #b32838;padding-bottom:10px}h2{color:#0b1f3a;margin-top:28px}table{width:100%;border-collapse:collapse;margin:12px 0 20px;font-size:10pt}th,td{border:1px solid #cfd5dc;padding:7px;text-align:left;vertical-align:top}th{background:#eef1f5}p{white-space:pre-wrap}</style></head><body>${reportHtmlCache}</body></html>`;downloadBlob('\ufeff'+html,`${slugify(title)}-${todayIso()}.doc`,'application/msword;charset=utf-8');showToast('Document Word généré');}
function slugify(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'document';}

function excelCell(value,type) { const isNum=type==='Number'||typeof value==='number';return `<Cell><Data ss:Type="${isNum?'Number':'String'}">${xmlEsc(value??'')}</Data></Cell>`; }
function excelSheet(name,rows) { return `<Worksheet ss:Name="${xmlEsc(name.slice(0,31))}"><Table>${rows.map((row,i)=>`<Row>${row.map(v=>excelCell(v,i>0&&typeof v==='number'?'Number':'String')).join('')}</Row>`).join('')}</Table></Worksheet>`; }
function exportExcel() {
  const sheets=[];const visited=state.communes.filter(c=>getStatus(c.code)==='visited').length,planned=state.communes.filter(c=>getStatus(c.code)==='planned').length,totalEx=state.exchanges.reduce((s,e)=>s+Number(e.quantity||1),0);
  sheets.push(excelSheet('Tableau de bord',[['Indicateur','Valeur'],['Communes dans la base',state.communes.length],['Communes planifiées',planned],['Communes visitées',visited],['Échanges',totalEx],['Notes RETEX',state.retex.length],['Actions agenda',state.events.length],['Export du',new Date().toLocaleString('fr-FR')]]));
  sheets.push(excelSheet('Territoire',[['Code','Commune','Secteur','Population','Statut'],...state.communes.map(c=>[c.code,c.nom,c.sector,c.population,STATUS_META[getStatus(c.code)].label])]));
  sheets.push(excelSheet('Candidats',[['Position','Nom','Rôle','Secteur privilégié','Disponibilités'],...[...state.candidates].sort((a,b)=>a.position-b.position).map(c=>[c.position,c.name,c.role||'',c.sector||'',c.availability||''])]));
  sheets.push(excelSheet('Agenda',[['Date','Heure','Intitulé','Type','Lieu ou secteur','Candidats affectés','Préparation'],...state.events.sort(eventSort).map(e=>[e.date,e.time||'',e.title,e.type,e.location||'',candidateNames(e.assigneeIds).join(', ')||'Non attribué',e.note||''])]));
  sheets.push(excelSheet('Echanges',[['Date','Territoire','Type','Thème','Nombre','Qualité /5','Note','Suite'],...state.exchanges.sort((a,b)=>a.date.localeCompare(b.date)).map(e=>[e.date,e.sector,e.type,e.theme,Number(e.quantity||1),Number(e.quality||3),e.note||'',e.followUp||''])]));
  sheets.push(excelSheet('RETEX',[['Date','Catégorie','Territoire','Titre','Constat','Enseignement','Actions','Mots-clés'],...state.retex.sort((a,b)=>a.date.localeCompare(b.date)).map(r=>[r.date,r.category,r.sector,r.title,r.context||'',r.lesson||'',r.actions||'',(r.tags||[]).join(', ')])]));
  const xml=`<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${sheets.join('')}</Workbook>`;
  downloadBlob('\ufeff'+xml,`cap-senat-68-donnees-${todayIso()}.xls`,'application/vnd.ms-excel;charset=utf-8');showToast('Classeur Excel généré');
}
function exportJournalCsv() { const rows=[['Type','Date','Territoire','Catégorie / type','Thème / titre','Nombre','Qualité','Note / constat','Enseignement','Suite / actions','Mots-clés'],...state.exchanges.map(e=>['Échange',e.date,e.sector,e.type,e.theme,e.quantity,e.quality,e.note,'',e.followUp,'']),...state.retex.map(r=>['RETEX',r.date,r.sector,r.category,r.title,'','',r.context,r.lesson,r.actions,(r.tags||[]).join(', ')])];downloadBlob('\ufeff'+rows.map(r=>r.map(csvEsc).join(';')).join('\r\n'),`carnet-campagne-${todayIso()}.csv`,'text/csv;charset=utf-8');showToast('CSV généré'); }

function readTextFile(file,encoding='utf-8'){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsText(file,encoding);});}
function stripRtf(text){return text.replace(/\\par[d]?/g,'\n').replace(/\\'[0-9a-fA-F]{2}/g,'').replace(/\\[a-z]+-?\d* ?/g,'').replace(/[{}]/g,'').replace(/\n{3,}/g,'\n\n').trim();}
function decodeXmlEntities(text){const ta=document.createElement('textarea');ta.innerHTML=text;return ta.value;}
function xmlToText(xml){return decodeXmlEntities(xml.replace(/<w:tab[^>]*\/>/g,'\t').replace(/<\/w:p>/g,'\n').replace(/<\/w:tr>/g,'\n').replace(/<[^>]+>/g,'')).replace(/\n{3,}/g,'\n\n').trim();}

async function extractZipEntry(buffer,wantedName) {
  const bytes=new Uint8Array(buffer),view=new DataView(buffer);let eocd=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-66000);i--){if(view.getUint32(i,true)===0x06054b50){eocd=i;break;}}if(eocd<0)throw new Error('Archive ZIP invalide');
  const entries=view.getUint16(eocd+10,true),centralOffset=view.getUint32(eocd+16,true);let pos=centralOffset;const decoder=new TextDecoder('utf-8');
  for(let i=0;i<entries;i++){if(view.getUint32(pos,true)!==0x02014b50)break;const method=view.getUint16(pos+10,true),compressedSize=view.getUint32(pos+20,true),nameLen=view.getUint16(pos+28,true),extraLen=view.getUint16(pos+30,true),commentLen=view.getUint16(pos+32,true),localOffset=view.getUint32(pos+42,true);const name=decoder.decode(bytes.slice(pos+46,pos+46+nameLen));if(name===wantedName){const localNameLen=view.getUint16(localOffset+26,true),localExtraLen=view.getUint16(localOffset+28,true),dataStart=localOffset+30+localNameLen+localExtraLen,compressed=bytes.slice(dataStart,dataStart+compressedSize);if(method===0)return compressed;if(method===8){if(typeof DecompressionStream==='undefined')throw new Error('Décompression DOCX/XLSX non prise en charge par ce navigateur');const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return new Uint8Array(await new Response(stream).arrayBuffer());}throw new Error('Méthode de compression non prise en charge');}pos+=46+nameLen+extraLen+commentLen;}
  return null;
}
async function extractDocxText(buffer){const data=await extractZipEntry(buffer,'word/document.xml');if(!data)throw new Error('Document Word illisible');return xmlToText(new TextDecoder('utf-8').decode(data));}
function columnIndex(ref='A1'){const letters=(ref.match(/[A-Z]+/)||['A'])[0];let n=0;for(const c of letters)n=n*26+c.charCodeAt(0)-64;return n-1;}
async function extractXlsxText(buffer){let shared=[];const sharedData=await extractZipEntry(buffer,'xl/sharedStrings.xml');if(sharedData){const xml=new TextDecoder('utf-8').decode(sharedData);shared=[...xml.matchAll(/<si[^>]*>([\s\S]*?)<\/si>/g)].map(m=>decodeXmlEntities(m[1].replace(/<[^>]+>/g,'')));}const sheetData=await extractZipEntry(buffer,'xl/worksheets/sheet1.xml');if(!sheetData)throw new Error('Première feuille Excel introuvable');const xml=new TextDecoder('utf-8').decode(sheetData),rows=[];for(const rowMatch of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)){const row=[];for(const cellMatch of rowMatch[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)){const attrs=cellMatch[1],body=cellMatch[2],ref=(attrs.match(/r="([A-Z]+\d+)"/)||[])[1]||'A1',type=(attrs.match(/t="([^"]+)"/)||[])[1]||'',raw=(body.match(/<v>([\s\S]*?)<\/v>/)||body.match(/<t[^>]*>([\s\S]*?)<\/t>/)||[])[1]||'';let value=decodeXmlEntities(raw);if(type==='s')value=shared[Number(raw)]??raw;row[columnIndex(ref)]=value;}rows.push(row.map(v=>v??'').join('\t'));if(rows.length>=300)break;}return rows.join('\n');}
function parseSpreadsheetXml(text){try{const doc=new DOMParser().parseFromString(text,'application/xml');const rows=[...doc.getElementsByTagName('Row')].slice(0,300).map(row=>[...row.getElementsByTagName('Data')].map(d=>d.textContent||'').join('\t'));return rows.join('\n');}catch{return text;}}

async function handleDocumentFile(file) {
  const status=document.getElementById('documentImportStatus');if(!file)return;if(file.size>5*1024*1024){showToast('Fichier trop volumineux : maximum 5 Mo');return;}status.textContent='Lecture locale en cours…';
  try { const ext=(file.name.split('.').pop()||'').toLowerCase();let text='';if(ext==='docx')text=await extractDocxText(await file.arrayBuffer());else if(ext==='xlsx')text=await extractXlsxText(await file.arrayBuffer());else{text=await readTextFile(file,ext==='doc'||ext==='rtf'?'windows-1252':'utf-8');if(ext==='rtf')text=stripRtf(text);if(ext==='xls'&&text.includes('<Workbook'))text=parseSpreadsheetXml(text);if(ext==='html'||ext==='htm'||ext==='doc'){const doc=new DOMParser().parseFromString(text,'text/html');text=doc.body?.innerText||text.replace(/<[^>]+>/g,' ');}}
    text=String(text).replace(/\u0000/g,'').trim();if(!text)throw new Error('Aucun texte exploitable trouvé');const item={id:uid('doc'),name:file.name,type:ext||file.type||'fichier',size:file.size,importedAt:new Date().toISOString(),text:text.slice(0,250000),truncated:text.length>250000};state.documents.unshift(item);saveState();renderDocuments();status.textContent=`${file.name} importé localement. ${item.truncated?'Texte limité à 250 000 caractères.':''}`;showToast('Document importé localement');
  } catch(error){status.textContent=error.message||'Import impossible';showToast(status.textContent);}
}
function renderDocuments(){const box=document.getElementById('documentList');if(!box)return;document.getElementById('documentCount').textContent=state.documents.length;box.innerHTML=state.documents.length?state.documents.map(d=>`<article class="document-item"><div class="document-icon">${esc((d.type||'DOC').slice(0,4).toUpperCase())}</div><div><h4>${esc(d.name)}</h4><p>${Math.round(d.size/1024).toLocaleString('fr-FR')} Ko · importé le ${new Date(d.importedAt).toLocaleString('fr-FR')} · texte local ${d.truncated?'tronqué':''}</p></div><div class="document-actions"><button data-view-doc="${d.id}" title="Prévisualiser">👁</button><button data-doc-retex="${d.id}" title="Créer un RETEX">✎</button><button class="delete" data-delete-doc="${d.id}" title="Supprimer">×</button></div></article>`).join(''):'<div class="empty">Aucun document importé.</div>';}
function viewDocument(id){const d=state.documents.find(x=>x.id===id);if(!d)return;document.getElementById('reportPreview').innerHTML=`<h1>${esc(d.name)}</h1><p style="white-space:pre-wrap">${esc(d.text)}</p>`;document.getElementById('reportPreviewPanel').classList.remove('hidden');document.getElementById('reportPreviewPanel').scrollIntoView({behavior:'smooth'});}
function documentToRetex(id){const d=state.documents.find(x=>x.id===id);if(!d)return;navigate('journal');showJournalTab('retex');document.getElementById('retexTitle').value=`Enseignements tirés de ${d.name}`;document.getElementById('retexContext').value=d.text.slice(0,5000);saveFormDraft('retex',['retexId','retexDate','retexCategory','retexSector','retexTitle','retexContext','retexLesson','retexActions','retexTags'],'retexDraftStatus');showToast('Texte importé dans un brouillon RETEX');}
function deleteDocument(id){if(!confirmDelete('Supprimer ce texte importé du stockage local ?'))return;state.documents=state.documents.filter(d=>d.id!==id);saveState();renderDocuments();showToast('Document supprimé');}

function getSnapshots(){try{const raw=storage.getItem(SNAPSHOT_KEY)||OLD_SNAPSHOT_KEYS.map(k=>storage.getItem(k)).find(Boolean);return JSON.parse(raw)||[];}catch{return[];}}
function createSnapshot(auto=false,toast=true){const snapshots=getSnapshots();const compact=JSON.parse(JSON.stringify(state));snapshots.unshift({id:uid('snap'),date:new Date().toISOString(),label:auto?'Automatique':'Manuel',data:compact});storage.setItem(SNAPSHOT_KEY,JSON.stringify(snapshots.slice(0,5)));if(toast)showToast('Point de restauration créé');renderSnapshots();renderStorageMeter();}
function renderSnapshots(){const box=document.getElementById('snapshotList');if(!box)return;const snapshots=getSnapshots();document.getElementById('snapshotCount').textContent=snapshots.length;box.innerHTML=snapshots.length?snapshots.map(s=>`<div class="snapshot-item"><div><b>${esc(s.label)}</b><small>${new Date(s.date).toLocaleString('fr-FR')}</small></div><button data-restore-snapshot="${s.id}" type="button">Restaurer</button></div>`).join(''):'<div class="empty">Aucun point de restauration.</div>';}
function restoreSnapshot(id){const snap=getSnapshots().find(s=>s.id===id);if(!snap)return;if(!confirm('Restaurer ce point ? Les données actuelles seront remplacées.'))return;state={...defaultState(),...snap.data,settings:{...defaultState().settings,...(snap.data.settings||{})},version:APP_VERSION};saveState({skipSnapshot:true});renderAll();showToast('Point de restauration chargé');navigate('home');}
function renderStorageMeter(){const bar=document.getElementById('storageUsedBar'),label=document.getElementById('storageUsedLabel');if(!bar||!label)return;let bytes=0;for(let i=0;i<storage.length;i++){const key=storage.key(i),value=storage.getItem(key);bytes+=(key.length+value.length)*2;}const quota=5*1024*1024,pct=Math.min(100,bytes/quota*100);bar.style.width=pct+'%';label.textContent=`Environ ${(bytes/1024).toLocaleString('fr-FR',{maximumFractionDigits:0})} Ko utilisés dans ce navigateur (estimation).`;}
function exportData(){downloadBlob(JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2),`cap-senat-68-sauvegarde-${todayIso()}.json`,'application/json');showToast('Sauvegarde exportée');}
function importData(file){const reader=new FileReader();reader.onload=()=>{try{const data=JSON.parse(reader.result);if(!Array.isArray(data.communes)||!Array.isArray(data.events))throw new Error();state={...defaultState(),...data,version:APP_VERSION,exchanges:Array.isArray(data.exchanges)?data.exchanges:[],retex:Array.isArray(data.retex)?data.retex:[],documents:Array.isArray(data.documents)?data.documents:[],candidates:Array.isArray(data.candidates)?data.candidates:[],events:Array.isArray(data.events)?data.events.map(e=>({...e,assigneeIds:Array.isArray(e.assigneeIds)?e.assigneeIds:[]})):[],settings:{...defaultState().settings,...(data.settings||{})}};saveState();renderAll();showToast('Sauvegarde importée');}catch{showToast('Fichier de sauvegarde invalide');}};reader.readAsText(file);}
function resetData(){if(!confirm('Réinitialiser statuts, agenda, carnet, documents et simulations ?'))return;const communes=state.communes;storage.removeItem(STORAGE_KEY);storage.removeItem(DRAFT_KEY);storage.removeItem(SNAPSHOT_KEY);storage.removeItem(LAST_AUTO_SNAPSHOT_KEY);storage.removeItem(ONBOARDING_KEY);storage.removeItem(LAST_SEEN_VERSION_KEY);state=defaultState();state.communes=communes;drafts={};saveState({skipSnapshot:true});routeSelected=[];lastRoute=null;clearExchangeForm();clearRetexForm();clearEventForm();renderAll();renderSimRows();showToast('Application réinitialisée');navigate('home');startupExperience();}


function renderGuideNotes(){const box=document.getElementById('guideReleaseNotes');if(!box)return;box.innerHTML=`<b>Nouveautés de la version ${APP_VERSION}</b><ul>${(RELEASE_NOTES[APP_VERSION]||[]).map(x=>`<li><strong>${esc(x[1])}</strong> — ${esc(x[2])}</li>`).join('')}</ul>`;}
function welcomeSlideHtml(slide){return `<section class="experience-slide active"><h2 id="experienceTitle">${esc(slide.title)}</h2><p>${esc(slide.text||'')}</p>${slide.privacy?`<div class="experience-privacy"><strong>Confidentialité et continuité</strong><p>${esc(slide.privacy)}</p></div>`:''}${slide.features?`<div class="experience-feature-grid">${slide.features.map(f=>`<div class="experience-feature"><b>${esc(f[0])} ${esc(f[1])}</b><small>${esc(f[2])}</small></div>`).join('')}</div>`:''}</section>`;}
function releaseHtml(){return `<section class="experience-slide active"><span class="version-badge">VERSION ${APP_VERSION}</span><h2 id="experienceTitle">Les nouveautés de Cap Sénat 68</h2><p>Cette présentation s’affiche une seule fois par version. Elle reste accessible depuis le Guide et les réglages.</p><div class="release-list">${(RELEASE_NOTES[APP_VERSION]||[]).map(x=>`<div class="release-item"><span>${esc(x[0])}</span><div><b>${esc(x[1])}</b><small>${esc(x[2])}</small></div></div>`).join('')}</div></section>`;}
function openExperience(mode='welcome'){experienceMode=mode;experienceStep=0;experienceSlides=mode==='welcome'?WELCOME_SLIDES:[{release:true}];document.getElementById('experienceOverlay').classList.remove('hidden');renderExperience();}
function renderExperience(){const item=experienceSlides[experienceStep];document.getElementById('experienceKicker').textContent=experienceMode==='welcome'?'PRISE EN MAIN':'MISE À JOUR';document.getElementById('experienceContent').innerHTML=item.release?releaseHtml():welcomeSlideHtml(item);document.getElementById('experienceDots').innerHTML=experienceSlides.length>1?experienceSlides.map((_,i)=>`<i class="${i===experienceStep?'active':''}"></i>`).join(''):'';document.getElementById('experienceBackBtn').classList.toggle('hidden',experienceStep===0);document.getElementById('experienceNextBtn').textContent=experienceStep===experienceSlides.length-1?(experienceMode==='welcome'?'Commencer':'Fermer'):'Continuer';}
function closeExperience(markSeen=true){document.getElementById('experienceOverlay').classList.add('hidden');if(markSeen){if(experienceMode==='welcome')storage.setItem(ONBOARDING_KEY,'1');storage.setItem(LAST_SEEN_VERSION_KEY,APP_VERSION);}}
function nextExperience(){if(experienceStep<experienceSlides.length-1){experienceStep++;renderExperience();}else closeExperience(true);}
function previousExperience(){if(experienceStep>0){experienceStep--;renderExperience();}}
function startupExperience(){const onboarded=storage.getItem(ONBOARDING_KEY)==='1',seen=storage.getItem(LAST_SEEN_VERSION_KEY);if(!onboarded)openExperience('welcome');else if(seen!==APP_VERSION)openExperience('release');}

function bindEvents() {
  document.addEventListener('click',e=>{
    const nav=e.target.closest('[data-nav]');if(nav){navigate(nav.dataset.nav);return;}
    const status=e.target.closest('[data-status-code]');if(status){cycleStatus(status.dataset.statusCode);return;}
    const point=e.target.closest('[data-map-code]');if(point){cycleStatus(point.dataset.mapCode);return;}
    const jt=e.target.closest('[data-journal-tab]');if(jt){showJournalTab(jt.dataset.journalTab);return;}
    const removeRoute=e.target.closest('[data-remove-route]');if(removeRoute){routeSelected=routeSelected.filter(c=>c!==removeRoute.dataset.removeRoute);renderRouteSelected();return;}
    const delEvent=e.target.closest('[data-delete-event]');if(delEvent){deleteEvent(delEvent.dataset.deleteEvent);return;}
    const agendaFilter=e.target.closest('[data-agenda-filter]');if(agendaFilter){currentAgendaFilter=agendaFilter.dataset.agendaFilter;document.querySelectorAll('[data-agenda-filter]').forEach(b=>b.classList.toggle('active',b===agendaFilter));renderAgenda();return;}
    const removeSim=e.target.closest('[data-remove-sim]');if(removeSim){syncSimInputs();if(state.simLists.length<=2)return showToast('Conservez au moins deux listes');state.simLists.splice(Number(removeSim.dataset.removeSim),1);saveState();renderSimRows();return;}
    const editEx=e.target.closest('[data-edit-exchange]');if(editEx){editExchange(editEx.dataset.editExchange);return;}
    const editRx=e.target.closest('[data-edit-retex]');if(editRx){editRetex(editRx.dataset.editRetex);return;}
    const delJ=e.target.closest('[data-delete-journal]');if(delJ){const[k,id]=delJ.dataset.deleteJournal.split(':');deleteJournal(k,id);return;}
    const viewDoc=e.target.closest('[data-view-doc]');if(viewDoc){viewDocument(viewDoc.dataset.viewDoc);return;}
    const docRetex=e.target.closest('[data-doc-retex]');if(docRetex){documentToRetex(docRetex.dataset.docRetex);return;}
    const delDoc=e.target.closest('[data-delete-doc]');if(delDoc){deleteDocument(delDoc.dataset.deleteDoc);return;}
    const restore=e.target.closest('[data-restore-snapshot]');if(restore){restoreSnapshot(restore.dataset.restoreSnapshot);return;}
    const editCand=e.target.closest('[data-edit-candidate]');if(editCand){editCandidate(editCand.dataset.editCandidate);return;}
    const delCand=e.target.closest('[data-delete-candidate]');if(delCand){deleteCandidate(delCand.dataset.deleteCandidate);return;}
    const toggleAssignee=e.target.closest('[data-toggle-event-assignee]');if(toggleAssignee){const[eventId,candidateId]=toggleAssignee.dataset.toggleEventAssignee.split(':');toggleEventAssignee(eventId,candidateId);return;}
    const shareEv=e.target.closest('[data-share-event]');if(shareEv){shareEvent(shareEv.dataset.shareEvent);return;}
    const calendarDay=e.target.closest('[data-calendar-date]');if(calendarDay){selectHomeCalendarDay(calendarDay.dataset.calendarDate);return;}
    const editEv=e.target.closest('[data-edit-event]');if(editEv){editEvent(editEv.dataset.editEvent);return;}
  });
  document.addEventListener('input',e=>{if(e.target.matches('[data-sim-name],[data-sim-votes]')){clearTimeout(bindEvents.simTimer);bindEvents.simTimer=setTimeout(syncSimInputs,180);}});
  document.addEventListener('change',e=>{if(e.target.closest('#eventCandidatePicker')){drafts.eventAssigneeIds=selectedIds('eventCandidatePicker');saveDrafts();}if(e.target.closest('#routeCandidatePicker')){drafts.routeAssigneeIds=selectedIds('routeCandidatePicker');saveDrafts();}});
  ['communeSearch','journalSearch'].forEach(id=>document.getElementById(id)?.addEventListener('input',id==='communeSearch'?renderTerritory:renderJournalHistory));
  ['statusFilter','sectorFilter'].forEach(id=>document.getElementById(id)?.addEventListener('change',renderTerritory));
  ['journalKindFilter','journalSectorFilter'].forEach(id=>document.getElementById(id)?.addEventListener('change',renderJournalHistory));
  document.getElementById('refreshCommunesBtn').addEventListener('click',async()=>{await loadCommunes(true);renderAll();});
  document.getElementById('exchangeForm').addEventListener('submit',submitExchange);document.getElementById('retexForm').addEventListener('submit',submitRetex);document.getElementById('eventForm').addEventListener('submit',addEvent);document.getElementById('candidateForm').addEventListener('submit',submitCandidate);
  document.getElementById('cancelExchangeEditBtn').addEventListener('click',clearExchangeForm);document.getElementById('cancelEventEditBtn').addEventListener('click',clearEventForm);document.getElementById('cancelCandidateEditBtn').addEventListener('click',clearCandidateForm);document.getElementById('cancelRetexEditBtn').addEventListener('click',clearRetexForm);document.getElementById('clearExchangeDraftBtn').addEventListener('click',clearExchangeForm);document.getElementById('clearRetexDraftBtn').addEventListener('click',clearRetexForm);document.getElementById('clearEventDraftBtn').addEventListener('click',clearEventForm);
  document.getElementById('addRouteCommuneBtn').addEventListener('click',addRouteCommune);document.getElementById('routeCommuneSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addRouteCommune();}});document.getElementById('generateRouteBtn').addEventListener('click',generateRoute);document.getElementById('saveRouteBtn').addEventListener('click',saveRouteToAgenda);document.getElementById('copyRouteBtn').addEventListener('click',copyRoute);
  document.getElementById('exportIcsBtn').addEventListener('click',exportIcs);document.getElementById('exportIcsBtn2').addEventListener('click',exportIcs);
  document.getElementById('calendarPrevBtn').addEventListener('click',()=>shiftHomeCalendar(-1));document.getElementById('calendarNextBtn').addEventListener('click',()=>shiftHomeCalendar(1));document.getElementById('calendarTodayBtn').addEventListener('click',resetHomeCalendar);
  document.getElementById('addListBtn').addEventListener('click',()=>{syncSimInputs();state.simLists.push({name:`Liste ${String.fromCharCode(65+state.simLists.length)}`,votes:0});saveState();renderSimRows();});document.getElementById('runSimulationBtn').addEventListener('click',runSimulation);
  document.getElementById('previewReportBtn').addEventListener('click',previewReport);document.getElementById('downloadWordBtn').addEventListener('click',downloadWord);document.getElementById('closePreviewBtn').addEventListener('click',()=>document.getElementById('reportPreviewPanel').classList.add('hidden'));document.getElementById('exportExcelBtn').addEventListener('click',exportExcel);document.getElementById('exportCsvBtn').addEventListener('click',exportJournalCsv);
  const importInput=document.getElementById('documentImportInput'),drop=document.getElementById('documentDropZone');importInput.addEventListener('change',e=>{if(e.target.files[0])handleDocumentFile(e.target.files[0]);e.target.value='';});['dragenter','dragover'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.add('dragover');}));['dragleave','drop'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.remove('dragover');}));drop.addEventListener('drop',e=>{const file=e.dataTransfer.files[0];if(file)handleDocumentFile(file);});
  document.getElementById('exportDataBtn').addEventListener('click',exportData);document.getElementById('importDataInput').addEventListener('change',e=>{if(e.target.files[0])importData(e.target.files[0]);e.target.value='';});document.getElementById('createSnapshotBtn').addEventListener('click',()=>createSnapshot(false,true));document.getElementById('resetDataBtn').addEventListener('click',resetData);
  document.getElementById('autoSnapshotToggle').addEventListener('change',e=>{state.settings.autoSnapshot=e.target.checked;saveState({skipSnapshot:true});});document.getElementById('teamModeToggle').addEventListener('change',e=>{state.settings.teamMode=e.target.checked;saveState();renderAll();});document.getElementById('confirmDeleteToggle').addEventListener('change',e=>{state.settings.confirmDelete=e.target.checked;saveState();});
  document.getElementById('listNameInput').addEventListener('input',e=>{state.listName=e.target.value;saveState();});document.getElementById('dayCandidateSelect').addEventListener('change',renderDayMissions);document.getElementById('dayDate').addEventListener('change',renderDayMissions);document.getElementById('shareDayBtn').addEventListener('click',shareDay);document.getElementById('downloadDayWordBtn').addEventListener('click',downloadDayWord);
  document.getElementById('replayWelcomeBtn').addEventListener('click',()=>openExperience('welcome'));document.getElementById('guideReplayWelcomeBtn').addEventListener('click',()=>openExperience('welcome'));document.getElementById('showReleaseNotesBtn').addEventListener('click',()=>openExperience('release'));document.getElementById('guideReleaseBtn').addEventListener('click',()=>openExperience('release'));
  document.getElementById('experienceNextBtn').addEventListener('click',nextExperience);document.getElementById('experienceBackBtn').addEventListener('click',previousExperience);document.getElementById('experienceCloseBtn').addEventListener('click',()=>closeExperience(true));
  document.getElementById('reportType').addEventListener('change',()=>{const candidateMode=document.getElementById('reportType').value==='candidate';document.getElementById('reportCandidateLabel').classList.toggle('hidden',!candidateMode||!state.settings.teamMode);});
  document.getElementById('installBtn').addEventListener('click',async()=>{if(deferredInstallPrompt){deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;document.getElementById('installBtn').classList.add('hidden');}});window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e;document.getElementById('installBtn').classList.remove('hidden');});
}

function setupDrafts() {
  setupDraft('exchangeForm','exchange',['exchangeId','exchangeDate','exchangeSector','exchangeType','exchangeTheme','exchangeQuantity','exchangeQuality','exchangeNote','exchangeFollowUp'],'exchangeDraftStatus');
  setupDraft('retexForm','retex',['retexId','retexDate','retexCategory','retexSector','retexTitle','retexContext','retexLesson','retexActions','retexTags'],'retexDraftStatus');
  setupDraft('eventForm','event',['eventId','eventTitle','eventType','eventDate','eventTime','eventLocation','eventNote'],'eventDraftStatus');
  setupDraft('candidateForm','candidate',['candidateId','candidatePosition','candidateName','candidateRole','candidateSector','candidateAvailability'],null);
  setupDraft('routeFormPanel','route',['routeStart','routeDate','routeTime','routeDuration','routeCommuneSearch'],null);
  setupDraft('reportFormPanel','report',['reportType','reportStart','reportEnd','reportTitle','reportIntro','reportIncludeStats','reportIncludeAgenda','reportIncludeExchanges','reportIncludeRetex','reportCandidate'],null);
  routeSelected=Array.isArray(drafts.routeSelected)?drafts.routeSelected.filter(code=>state.communes.some(c=>c.code===code)):[];renderRouteSelected();
  renderCandidatePicker('eventCandidatePicker',drafts.eventAssigneeIds||[]);renderCandidatePicker('routeCandidatePicker',drafts.routeAssigneeIds||[]);
}

async function init() {
  bindEvents();
  ['exchangeDate','retexDate'].forEach(id=>document.getElementById(id).value=todayIso());document.getElementById('eventDate').value=todayIso(1);document.getElementById('routeDate').value=todayIso(1);document.getElementById('dayDate').value=todayIso();document.getElementById('reportStart').value=todayIso(-7);document.getElementById('reportEnd').value=todayIso(14);
  await loadCommunes();populateSectorSelects();setupDrafts();
  document.getElementById('autoSnapshotToggle').checked=state.settings.autoSnapshot;document.getElementById('confirmDeleteToggle').checked=state.settings.confirmDelete;
  renderAll();renderSimRows();showJournalTab(currentJournalTab);if(!drafts.candidate)document.getElementById('candidatePosition').value=String(Math.min(6,state.candidates.length+1));startupExperience();
  if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
}

document.addEventListener('DOMContentLoaded',init);
