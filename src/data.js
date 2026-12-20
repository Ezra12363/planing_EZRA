import { money, CUR_FLAGS } from './currency'
// ===================== Données de base =====================
// ===================== Nationalités =====================
// Liste complète (code pays ISO · pays · nationalité). Le code est stocké sur le client / thérapeute (champ fl).
const NAT_TXT = `AF|Afghanistan|AFGHANE
ZA|Afrique du Sud|SUD-AFRICAINE
AL|Albanie|ALBANAISE
DZ|Algérie|ALGÉRIENNE
DE|Allemagne|ALLEMANDE
AD|Andorre|ANDORRANE
AO|Angola|ANGOLAISE
AG|Antigua-et-Barbuda|ANTIGUAISE
SA|Arabie saoudite|SAOUDIENNE
AR|Argentine|ARGENTINE
AM|Arménie|ARMÉNIENNE
AU|Australie|AUSTRALIENNE
AT|Autriche|AUTRICHIENNE
AZ|Azerbaïdjan|AZERBAÏDJANAISE
BS|Bahamas|BAHAMÉENNE
BH|Bahreïn|BAHREÏNIENNE
BD|Bangladesh|BANGLADAISE
BB|Barbade|BARBADIENNE
BE|Belgique|BELGE
BZ|Belize|BÉLIZIENNE
BJ|Bénin|BÉNINOISE
BT|Bhoutan|BHOUTANAISE
BY|Biélorussie|BIÉLORUSSE
MM|Birmanie|BIRMANE
BO|Bolivie|BOLIVIENNE
BA|Bosnie-Herzégovine|BOSNIENNE
BW|Botswana|BOTSWANAISE
BR|Brésil|BRÉSILIENNE
BN|Brunei|BRUNÉIENNE
BG|Bulgarie|BULGARE
BF|Burkina Faso|BURKINABÈ
BI|Burundi|BURUNDAISE
KH|Cambodge|CAMBODGIENNE
CM|Cameroun|CAMEROUNAISE
CA|Canada|CANADIENNE
CV|Cap-Vert|CAP-VERDIENNE
CF|Centrafrique|CENTRAFRICAINE
CL|Chili|CHILIENNE
CN|Chine|CHINOISE
CY|Chypre|CHYPRIOTE
CO|Colombie|COLOMBIENNE
KM|Comores|COMORIENNE
CG|Congo|CONGOLAISE
CD|RD Congo|CONGOLAISE (RDC)
KR|Corée du Sud|SUD-CORÉENNE
KP|Corée du Nord|NORD-CORÉENNE
CR|Costa Rica|COSTARICIENNE
CI|Côte d'Ivoire|IVOIRIENNE
HR|Croatie|CROATE
CU|Cuba|CUBAINE
DK|Danemark|DANOISE
DJ|Djibouti|DJIBOUTIENNE
DM|Dominique|DOMINIQUAISE
EG|Égypte|ÉGYPTIENNE
AE|Émirats arabes unis|ÉMIRIENNE
EC|Équateur|ÉQUATORIENNE
ER|Érythrée|ÉRYTHRÉENNE
ES|Espagne|ESPAGNOLE
EE|Estonie|ESTONIENNE
SZ|Eswatini|SWAZIE
US|États-Unis|AMÉRICAINE
ET|Éthiopie|ÉTHIOPIENNE
FJ|Fidji|FIDJIENNE
FI|Finlande|FINLANDAISE
FR|France|FRANÇAISE
GA|Gabon|GABONAISE
GM|Gambie|GAMBIENNE
GE|Géorgie|GÉORGIENNE
GH|Ghana|GHANÉENNE
GR|Grèce|GRECQUE
GD|Grenade|GRENADIENNE
GT|Guatemala|GUATÉMALTÈQUE
GN|Guinée|GUINÉENNE
GW|Guinée-Bissau|BISSAU-GUINÉENNE
GQ|Guinée équatoriale|ÉQUATO-GUINÉENNE
GY|Guyana|GUYANIENNE
HT|Haïti|HAÏTIENNE
HN|Honduras|HONDURIENNE
HU|Hongrie|HONGROISE
IN|Inde|INDIENNE
ID|Indonésie|INDONÉSIENNE
IQ|Irak|IRAKIENNE
IR|Iran|IRANIENNE
IE|Irlande|IRLANDAISE
IS|Islande|ISLANDAISE
IL|Israël|ISRAÉLIENNE
IT|Italie|ITALIENNE
JM|Jamaïque|JAMAÏCAINE
JP|Japon|JAPONAISE
JO|Jordanie|JORDANIENNE
KZ|Kazakhstan|KAZAKHE
KE|Kenya|KENYANE
KG|Kirghizistan|KIRGHIZE
KI|Kiribati|KIRIBATIENNE
KW|Koweït|KOWEÏTIENNE
LA|Laos|LAOTIENNE
LS|Lesotho|LESOTHANE
LV|Lettonie|LETTONE
LB|Liban|LIBANAISE
LR|Libéria|LIBÉRIENNE
LY|Libye|LIBYENNE
LI|Liechtenstein|LIECHTENSTEINOISE
LT|Lituanie|LITUANIENNE
LU|Luxembourg|LUXEMBOURGEOISE
MK|Macédoine du Nord|MACÉDONIENNE
MG|Madagascar|MALAGASY
MY|Malaisie|MALAISIENNE
MW|Malawi|MALAWIENNE
MV|Maldives|MALDIVIENNE
ML|Mali|MALIENNE
MT|Malte|MALTAISE
MA|Maroc|MAROCAINE
MH|Îles Marshall|MARSHALLAISE
MU|Maurice|MAURICIENNE
MR|Mauritanie|MAURITANIENNE
YT|Mayotte|MAHORAISE
MX|Mexique|MEXICAINE
FM|Micronésie|MICRONÉSIENNE
MD|Moldavie|MOLDAVE
MC|Monaco|MONÉGASQUE
MN|Mongolie|MONGOLE
ME|Monténégro|MONTÉNÉGRINE
MZ|Mozambique|MOZAMBICAINE
NA|Namibie|NAMIBIENNE
NR|Nauru|NAURUANE
NP|Népal|NÉPALAISE
NI|Nicaragua|NICARAGUAYENNE
NE|Niger|NIGÉRIENNE
NG|Nigéria|NIGÉRIANE
NO|Norvège|NORVÉGIENNE
NZ|Nouvelle-Zélande|NÉO-ZÉLANDAISE
OM|Oman|OMANAISE
UG|Ouganda|OUGANDAISE
UZ|Ouzbékistan|OUZBÈKE
PK|Pakistan|PAKISTANAISE
PW|Palaos|PALAOSIENNE
PS|Palestine|PALESTINIENNE
PA|Panama|PANAMÉENNE
PG|Papouasie-Nouvelle-Guinée|PAPOUE
PY|Paraguay|PARAGUAYENNE
NL|Pays-Bas|NÉERLANDAISE
PE|Pérou|PÉRUVIENNE
PH|Philippines|PHILIPPINE
PL|Pologne|POLONAISE
PT|Portugal|PORTUGAISE
QA|Qatar|QATARIENNE
RE|La Réunion|RÉUNIONNAISE
RO|Roumanie|ROUMAINE
GB|Royaume-Uni|BRITANNIQUE
RU|Russie|RUSSE
RW|Rwanda|RWANDAISE
KN|Saint-Christophe-et-Niévès|CHRISTOPHIENNE
LC|Sainte-Lucie|SAINT-LUCIENNE
SM|Saint-Marin|SAINT-MARINAISE
VC|Saint-Vincent-et-les-Grenadines|VINCENTAISE
SB|Îles Salomon|SALOMONAISE
SV|Salvador|SALVADORIENNE
WS|Samoa|SAMOANE
ST|Sao Tomé-et-Principe|SAO-TOMÉENNE
SN|Sénégal|SÉNÉGALAISE
RS|Serbie|SERBE
SC|Seychelles|SEYCHELLOISE
SL|Sierra Leone|SIERRA-LÉONAISE
SG|Singapour|SINGAPOURIENNE
SK|Slovaquie|SLOVAQUE
SI|Slovénie|SLOVÈNE
SO|Somalie|SOMALIENNE
SD|Soudan|SOUDANAISE
SS|Soudan du Sud|SUD-SOUDANAISE
LK|Sri Lanka|SRI-LANKAISE
SE|Suède|SUÉDOISE
CH|Suisse|SUISSE
SR|Suriname|SURINAMAISE
SY|Syrie|SYRIENNE
TJ|Tadjikistan|TADJIKE
TZ|Tanzanie|TANZANIENNE
TD|Tchad|TCHADIENNE
CZ|Tchéquie|TCHÈQUE
TH|Thaïlande|THAÏLANDAISE
TL|Timor oriental|TIMORAISE
TG|Togo|TOGOLAISE
TO|Tonga|TONGIENNE
TT|Trinité-et-Tobago|TRINIDADIENNE
TN|Tunisie|TUNISIENNE
TM|Turkménistan|TURKMÈNE
TR|Turquie|TURQUE
TV|Tuvalu|TUVALUANE
UA|Ukraine|UKRAINIENNE
UY|Uruguay|URUGUAYENNE
VU|Vanuatu|VANUATUANE
VA|Vatican|VATICANE
VE|Venezuela|VÉNÉZUÉLIENNE
VN|Vietnam|VIETNAMIENNE
YE|Yémen|YÉMÉNITE
ZM|Zambie|ZAMBIENNE
ZW|Zimbabwe|ZIMBABWÉENNE`
export const NATIONS = NAT_TXT.split('\n').map((l) => { const [k, n, lab] = l.split('|'); return { k, n, lab } })
const NEUTRAL = 'linear-gradient(135deg,#D3DCD6,#A9B8AF)'
const BG = Object.assign({
  MG:'linear-gradient(90deg,#fff 0 33%,transparent 33%),linear-gradient(180deg,#FC3D32 0 50%,#007E3A 50% 100%)',
  FR:'linear-gradient(90deg,#0055A4 0 33.3%,#fff 33.3% 66.6%,#EF4135 66.6%)',
  CN:'radial-gradient(circle at 24% 34%,#FFDE00 0 20%,transparent 22%),#DE2910',
  IN:'radial-gradient(circle at 50% 50%,#000080 0 14%,transparent 16%),linear-gradient(180deg,#FF9933 0 33.3%,#fff 33.3% 66.6%,#138808 66.6%)',
  ZA:'linear-gradient(115deg,#000 0 20%,transparent 20%),linear-gradient(180deg,#DE3831 0 38%,#fff 38% 42%,#007A4D 42% 58%,#fff 58% 62%,#002395 62%)',
  TH:'linear-gradient(180deg,#A51931 0 16.6%,#F4F5F8 16.6% 33.3%,#2D2A4A 33.3% 66.6%,#F4F5F8 66.6% 83.3%,#A51931 83.3%)',
  VN:'radial-gradient(circle at 50% 50%,#FFDA00 0 22%,transparent 24%),#DA251D',
  MU:'linear-gradient(180deg,#EA2839 0 25%,#1A206D 25% 50%,#FFD500 50% 75%,#00A551 75%)',
  KM:'linear-gradient(110deg,#3D8E33 0 30%,transparent 30%),linear-gradient(180deg,#FFC61E 0 25%,#fff 25% 50%,#CE1126 50% 75%,#3A75C4 75%)',
  DE:'linear-gradient(180deg,#000 0 33.3%,#DD0000 33.3% 66.6%,#FFCE00 66.6%)',
  IT:'linear-gradient(90deg,#009246 0 33.3%,#fff 33.3% 66.6%,#CE2B37 66.6%)',
  BE:'linear-gradient(90deg,#000 0 33.3%,#FAE042 33.3% 66.6%,#ED2939 66.6%)',
  NL:'linear-gradient(180deg,#AE1C28 0 33.3%,#fff 33.3% 66.6%,#21468B 66.6%)',
  ES:'linear-gradient(180deg,#AA151B 0 25%,#F1BF00 25% 75%,#AA151B 75%)',
  RU:'linear-gradient(180deg,#fff 0 33.3%,#0039A6 33.3% 66.6%,#D52B1E 66.6%)',
  CA:'linear-gradient(90deg,#D52B1E 0 25%,#fff 25% 75%,#D52B1E 75%)',
  IE:'linear-gradient(90deg,#169B62 0 33.3%,#fff 33.3% 66.6%,#FF883E 66.6%)',
  RE:'linear-gradient(90deg,#0055A4 0 33.3%,#fff 33.3% 66.6%,#EF4135 66.6%)',
  YT:'linear-gradient(90deg,#0055A4 0 33.3%,#fff 33.3% 66.6%,#EF4135 66.6%)'
}, { US: CUR_FLAGS.US, CH: CUR_FLAGS.CH, JP: CUR_FLAGS.JP })
export const FLAGS = Object.fromEntries(NATIONS.map((x) => [x.k, { n: x.n, lab: x.lab, bg: BG[x.k] || NEUTRAL }]))
// nationalités préférentielles (les 10 premières de la liste) — celle du pays d'installation passe toujours en 1er
export const PREF_NAT = ['MG', 'FR', 'MU', 'KM', 'CN', 'IN', 'ZA', 'TH', 'VN', 'IT']
export const nationOptions = (country) => {
  const c = FLAGS[country] ? country : 'MG'
  const pref = [c, ...PREF_NAT.filter((k) => k !== c)].slice(0, 10)
  const rest = NATIONS.filter((x) => !pref.includes(x.k)).sort((a, b) => a.lab.localeCompare(b.lab, 'fr'))
  return { pref: pref.map((k) => ({ k, lab: FLAGS[k].lab })), rest: rest.map((x) => ({ k: x.k, lab: x.lab })) }
}
export const PAY = {
  mvola:{t:'MV',c:'mv',n:'MVola'}, orange:{t:'OM',c:'om',n:'Orange Money'}, airtel:{t:'AT',c:'at',n:'Airtel Money'},
  visa:{t:'VISA',c:'vs',n:'Carte Visa'}, cash:{t:'ESP',c:'ca',n:'Espèces'}
};
// 30 thérapeutes différentes, chacune avec son profil (téléphone, ancienneté, note, langues, spécialités, zone)
const TH_RAW = [
  ['alb','Albertine',34,'MG',1,2640000,31],['bea','Béatrice',28,'MG',1,1180000,14],['cel','Céline',41,'FR',1,4320000,46],
  ['den','Denise',25,'MG',1,2050000,24],['eli','Eliane',37,'MG',1,3760000,40],['far','Faratiana',30,'MG',1,1520000,18],
  ['gis','Gisèle',33,'CN',1,2980000,33],['hen','Henriette',45,'MG',1,830000,10],['ire','Irène',29,'IN',1,4110000,43],
  ['jea','Jeanne',31,'MG',1,2310000,26],['kal','Kala',38,'MG',0,0,0],
  ['lal','Lalaina',27,'MG',1,3200000,35],['mia','Mialy',32,'MG',1,1950000,22],['nor','Noro',36,'MG',1,3550000,38],
  ['oli','Olivia',39,'FR',1,4650000,48],['pat','Patricia',44,'MU',0,2200000,25],['rov','Rova',26,'MG',0,910000,11],
  ['sah','Sahondra',35,'MG',1,2400000,27],['tia','Tiana',24,'MG',1,1050000,13],['vol','Volatiana',40,'MG',1,2850000,31],
  ['mal','Malee',30,'TH',1,3900000,41],['anj','Anja',29,'MG',1,1700000,20],['bak','Bakoly',33,'MG',1,2150000,24],
  ['cha','Chantal',46,'MU',1,3050000,34],['din','Dina',28,'MG',0,600000,8],['fan','Fanja',31,'MG',1,2700000,29],
  ['nad','Nadjat',34,'KM',1,1300000,16],['lin','Linh',27,'VN',1,3350000,36],['mir','Mirana',25,'MG',1,760000,9],
  ['tha','Thandi',37,'ZA',1,2550000,28]
];
export const SPECS = ['Relaxant','Thérapeutique','Réflexologie','Pierres chaudes','Suédois','Deep tissue','Sportif','Prénatal','Californien'];
const ZONES = ['Ivandry','Isoraka','Analakely','Ambatobe','Ankorondrano','Mahamasina','Behoririka','Alarobia','Tsaralalana','Ambohimanarina'];
const LANG_FL = {
  MG:['Malagasy','Français'], FR:['Français','Anglais','Malagasy'], CN:['Chinois','Français','Malagasy'], IN:['Anglais','Français'],
  ZA:['Anglais','Français'], KM:['Shimaore','Français','Malagasy'], TH:['Thaï','Anglais','Français'], VN:['Vietnamien','Français','Anglais'],
  MU:['Créole','Français','Anglais']
};
export const TH0 = TH_RAW.map((r, i) => ({
  id: r[0], name: r[1], age: r[2], fl: r[3], ok: !!r[4], ca: r[5], n: r[6],
  tel: '03' + [2, 3, 4, 8][i % 4] + ' ' + String(10 + (i * 37) % 90) + ' ' + String(100 + (i * 113) % 900) + ' ' + String(10 + (i * 29) % 90),
  since: 2017 + (i * 5) % 9, rate: (42 + (i * 7) % 9) / 10,
  langs: i % 5 === 3 && r[3] === 'MG' ? [...LANG_FL.MG, 'Anglais'] : LANG_FL[r[3]],
  spec: [SPECS[i % 9], SPECS[(i * 4 + 3) % 9]], zone: ZONES[(i * 3) % 10]
}));
export const CL = [
  {id:'c1',name:'Rakoto Hery',fl:'MG',tel:'034 12 345 67',visits:18,ca:1980000,fav:'mvola'},
  {id:'c2',name:'Dupont Marie',fl:'FR',tel:'+33 6 12 34 56 78',visits:9,ca:1260000,fav:'visa'},
  {id:'c3',name:'Li Wei',fl:'CN',tel:'+86 138 0013 8000',visits:12,ca:2640000,fav:'visa'},
  {id:'c4',name:'Patel Rajesh',fl:'IN',tel:'033 22 456 78',visits:6,ca:720000,fav:'airtel'},
  {id:'c5',name:'Van der Merwe Johan',fl:'ZA',tel:'+27 82 123 4567',visits:4,ca:640000,fav:'visa'},
  {id:'c6',name:'Said Ahmed',fl:'KM',tel:'032 11 222 33',visits:3,ca:300000,fav:'cash'},
  {id:'c7',name:'Randria Soa',fl:'MG',tel:'032 45 678 90',visits:27,ca:3420000,fav:'orange'},
  {id:'c8',name:'Martin Claire',fl:'FR',tel:'+33 7 98 76 54 32',visits:2,ca:240000,fav:'cash'},
  {id:'c9',name:'Zhang Mei',fl:'CN',tel:'+86 139 0014 9000',visits:5,ca:980000,fav:'mvola'},
  {id:'c10',name:'Rasoanaivo Lanto',fl:'MG',tel:'034 98 765 43',visits:11,ca:1150000,fav:'airtel'}
];

// ===================== Planning =====================
export const START = 6, END = 22, NH = END - START;      // plage horaire affichée : 06H → 22H
export const ZOOM = { min: 48, max: 480, def: 132 };      // pixels par heure
export const PAS = [
  { k: 60, l: '1 h' }, { k: 15, l: '15 min' }, { k: 5, l: '5 min' }, { k: 1, l: '1 min' }
];
export const STATUS = {
  res:  { n: 'Réservé',            sw: '#FFF0B3', bd: '#D9A400' },   // jaune
  pay:  { n: 'Réservé Payé',       sw: '#C9E0FA', bd: '#2F6FB5' },   // bleue
  arr:  { n: 'Thérapeute arrivée', sw: '#CBEBD9', bd: '#247447' },   // vert
  done: { n: 'Thérapeute partie',  sw: '#F8D9D6', bd: '#C9524A' }    // rouge léger
};
export const SORTS = [
  { k: 'az',   l: 'A–Z',      t: 'Ordre alphabétique, de A à Z' },
  { k: 'za',   l: 'Z–A',      t: 'Ordre alphabétique inverse, de Z à A' },
  { k: 'age+', l: 'Âge 18+',  t: 'Âge croissant : de la plus jeune à la plus âgée' },
  { k: 'age-', l: 'Âge 35−',  t: 'Âge décroissant : de la plus âgée à la plus jeune' }
];

export const TIERS = [
  {label:'Palier 1',from:0,rate:10,prime:0,seuil:'0 – 2 M'},
  {label:'Palier 2',from:2000000,rate:8.5,prime:0,seuil:'≥ 2 M'},
  {label:'Palier 3',from:4000000,rate:7,prime:150000,seuil:'≥ 4 M'}
];
export const LV = [
  {n:'Classique',c:'l0',next:500000,adv:'Carte Classique : 10 tampons = 1 massage à −50 %.'},
  {n:'Argent',c:'l1',next:1500000,adv:'Argent : −5 % sur chaque réservation.'},
  {n:'Or',c:'l2',next:3000000,adv:'Or : −8 % et thérapeute au choix en priorité.'},
  {n:'VIP',c:'l3',next:null,adv:'VIP : −10 %, priorité absolue et massage anniversaire offert.'}
];
export const tierOf = ca => ca >= 4000000 ? 2 : ca >= 2000000 ? 1 : 0;
export const levelOf = ca => ca >= 3000000 ? 3 : ca >= 1500000 ? 2 : ca >= 500000 ? 1 : 0;

// ===================== Formats =====================
// Montants : stockés en Ariary, affichés dans la devise choisie (voir currency.js), jamais de symbole.
export const fmt = money;
export const num = money;
export const ar = money;
export const pct = r => String(r).replace('.', ',') + '\u00a0%';
const p2 = n => String(n).padStart(2, '0');
// minutes depuis minuit → « 09H30 »
export const tm = m => p2(Math.floor(m / 60)) + 'H' + (m % 60 ? p2(m % 60) : '');
// minutes → « 09:30 » (champ <input type="time">)
export const tmc = m => p2(Math.floor(m / 60)) + ':' + p2(m % 60);
export const parseHM = v => { const [h, m] = String(v).split(':').map(Number); return (h || 0) * 60 + (m || 0); };
export const durTxt = m => { const h = Math.floor(m / 60), r = m % 60; return (h ? h + ' h' : '') + (h && r ? ' ' : '') + (r ? r + ' min' : '') || '0'; };
export const qtyTxt = q => String(Math.round(q * 100) / 100).replace('.', ',');
export const docNo = (pre, year, n) => pre + ' : ' + year + '/' + String(n).padStart(6, '0');
export const resNo = (pre, year, n) => pre + ' : ' + year + '/' + String(n).padStart(6, '0');
export const tkNo = (year, n) => 'N° TICKET : ' + year + '/' + String(n).padStart(6, '0');
export const fctNo = (year, n) => 'N° FACTURE : ' + year + '/' + String(n).padStart(6, '0');

// ===================== Dates (heure de Madagascar) =====================
const TZ = 'Indian/Antananarivo';
export function mgNow() {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date());
  const g = t => +parts.find(x => x.type === t).value;
  const y = g('year'), m = g('month'), d = g('day'), H = g('hour'), M = g('minute');
  return { iso: y + '-' + p2(m) + '-' + p2(d), min: H * 60 + M, txt: p2(d) + '/' + p2(m) + '/' + y + ' à ' + p2(H) + ':' + p2(M) };
}
export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
const parseIso = (iso) => iso.split('-').map(Number);
export const dowOf = (iso) => { const [y, m, d] = parseIso(iso); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
export const mondayOf = (iso) => addDays(iso, -((dowOf(iso) + 6) % 7));
export const monthStart = (y, m) => y + '-' + p2(m) + '-01';
const diffDays = (a, b) => { const [y1, m1, d1] = parseIso(a), [y2, m2, d2] = parseIso(b); return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 864e5); };
export const VIEWS = [
  { k: 'sem',  l: 'Semaine',            sub: 'Vue hebdomadaire · 7 jours' },
  { k: 'q15',  l: 'Quinzaine (15 j)',   sub: '15 jours à partir du lundi' },
  { k: 's21',  l: '3 Semaines (21 j)',  sub: '21 jours à partir du lundi' },
  { k: 'mois', l: 'Vue mensuelle',      sub: 'Le mois entier' },
  { k: 'tri',  l: 'Vue trimestrielle',  sub: '3 mois' },
  { k: 'sem2', l: 'Vue semestrielle',   sub: '6 mois' },
  { k: 'an',   l: 'Vue annuelle',       sub: '12 mois' }
];
// période affichée dans la bande des jours : { start, n }
export function viewRange(view, iso) {
  if (view === 'sem') return { start: mondayOf(iso), n: 7 };
  if (view === 'q15') return { start: mondayOf(iso), n: 15 };
  if (view === 's21') return { start: mondayOf(iso), n: 21 };
  const [y, m] = parseIso(iso);
  const cnt = { mois: 1, tri: 3, sem2: 6, an: 12 }[view] || 1;
  const sm = view === 'mois' ? m : view === 'tri' ? Math.floor((m - 1) / 3) * 3 + 1 : view === 'sem2' ? (m <= 6 ? 1 : 7) : 1;
  const start = monthStart(y, sm);
  const em = sm + cnt, end = monthStart(em > 12 ? y + 1 : y, em > 12 ? em - 12 : em);
  return { start, n: diffDays(start, end) };
}
export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const DOW = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
const DOWL = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const MON = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export function dayInfo(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return {
    iso, dow: DOW[w], dm: p2(d) + '/' + p2(m), full: p2(d) + '/' + p2(m) + '/' + y,
    long: DOWL[w] + ' ' + d + ' ' + MON[m - 1] + ' ' + String(y).slice(2), we: w === 0 || w === 6
  };
}

// ===================== Catalogue (Préparation des produits à la vente) =====================
export const LEVELS0 = ['Public', 'Fidélité', 'Partenaire'];       // plusieurs niveaux de prix
export const TVA0 = [
  { code: 'T20', rate: 20, label: 'TVA normale 20 %' },
  { code: 'T00', rate: 0,  label: 'Exonéré 0 %' }
];
const svc = (id, code, label, fam = 'MAS') => ({ id, code, label, mc: '706100', fam, tva: 'T20', unit: 'h', prices: [100000, 90000, 80000] });
export const CATALOG0 = [
  svc('p1', 'SRV-REL', 'Massage relaxant'),
  svc('p2', 'SRV-THE', 'Massage thérapeutique'),
  svc('p3', 'SRV-REF', 'Réflexologie', 'SOI'),
  svc('p4', 'SRV-PIE', 'Pierres chaudes', 'SOI'),
  svc('p5', 'SRV-SUE', 'Massage suédois'),
  svc('p6', 'SRV-DEE', 'Deep tissue'),
  svc('p7', 'SRV-SPO', 'Massage sportif'),
  svc('p8', 'SRV-PRE', 'Massage prénatal'),
  svc('p9', 'SRV-CAL', 'Massage Californien'),
  { id: 'p10', code: 'PRD-HUI', label: 'Huile de massage bio', mc: '707100', fam: 'PRD', tva: 'T20', unit: 'u', prices: [15000, 13500, 12000] },
  { id: 'p11', code: 'PRD-BOU', label: 'Bougie parfumée', mc: '707100', fam: 'PRD', tva: 'T20', unit: 'u', prices: [12000, 10800, 9600] },
  { id: 'p12', code: 'DEP-SUP', label: 'Supplément déplacement', mc: '706200', fam: 'DEP', tva: 'T20', unit: 'u', prices: [10000, 10000, 5000] }
];
export const INVOICE_MODES = [
  { k: 'det',  l: 'Détaillé',  t: 'Toutes les lignes avec codes, remises, TVA et récapitulatif TVA' },
  { k: 'simp', l: 'Simplifié', t: 'Désignation, quantité, prix et total TTC' },
  { k: 'red',  l: 'Réduite',   t: 'Une seule ligne de prestation + totaux HT / TVA / TTC' }
];
export const SETTINGS0 = {
  year: 2026, tkPre: 'TK', fctPre: 'FCT', resPre: 'RESA', defMode: 'det', msg: '',
  company: {
    name: 'ZEBUTECH Avant-Garde', licence: 'Bien-Être Soamanga – Besarety', tag: 'Bien-être et massages à domicile',
<<<<<<< HEAD
    country: 'MG', phone: '+261 (0)34 23 637 27', email: 'zebutech.madagascar@gmail.com',
    address: 'Lot ITK 86Bis – BESARETY – ANTANANARIVO 101', nif: '', stat: '', rcs: '',
    rib1: '', rib2: '', rib3: ''   // RIB N°1 (IBAN Gasy) · RIB N°2 (IBAN Vazaha) · RIB N°3
=======
    country: 'MG', phone: '+261 (0)34 23 637 27', email: 'zebutech.madagascar@gmail.com'
>>>>>>> c116fd41cecd95769f066f0bba5d4fdcce717e03
  }
};

// ===================== Profils utilisateurs =====================
// ca = peut voir le chiffre d'affaires (colonne de droite, CA jour, CA par heure) ; admin = réglages et utilisateurs
export const ROLES = {
  sup:  { n: 'Superviseur (ZEBUTECH)', short: 'Admin',       ca: true,  admin: true,  cat: true },
  resp: { n: 'Responsable Client',     short: 'Responsable', ca: true,  admin: false, cat: true },
  emp:  { n: 'Employé',                short: 'Employé',     ca: false, admin: false, cat: false },
  stag: { n: 'Stagiaire',              short: 'Stagiaire',   ca: false, admin: false, cat: false }
};
// Employés (5) — sex : H = Homme, F = Femme
export const EMPLOYEES0 = [
  { id: 'e1', name: 'Albert', role: 'emp', sex: 'H', code: '555101' },
  { id: 'e2', name: 'Céline', role: 'emp', sex: 'F', code: '555102' },
  { id: 'e3', name: 'Fanja',  role: 'emp', sex: 'F', code: '555103' },
  { id: 'e4', name: 'Solo',   role: 'emp', sex: 'H', code: '555104' },
  { id: 'e5', name: 'Vola',   role: 'emp', sex: 'F', code: '555105' }
];
export const USERS0 = [
  { id: 'u1', name: 'ZEBUTECH',           role: 'sup',  code: '111111' },
  { id: 'u2', name: 'Responsable Client', role: 'resp', code: '222222' },
  { id: 'u3', name: 'Employé',            role: 'emp',  code: '333333' },
  { id: 'u4', name: 'Stagiaire',          role: 'stag', code: '444444' },
  ...EMPLOYEES0
];
// libellés d'action pour l'infobulle et le journal
export const ACTS = {
  move: 'RESA DEPLACEE', dup: 'RESA DUPLIQUEE', ext: 'RESA PROLONGEE', red: 'RESA REDUITE', cancel: 'RESA ANNULEE'
};
export const hh = m => Math.floor(m / 60) + 'h' + (m % 60 ? p2(m % 60) : '');   // 15h, 15h30

// ===================== Facturation =====================
export const tvaRate = (tva, code) => (tva.find(t => t.code === code) || { rate: 0 }).rate;
export const lineFields = (pr, lvl, tva) => ({
  pid: pr.id, code: pr.code, label: pr.label, mc: pr.mc, fam: pr.fam, tva: pr.tva,
  rate: tvaRate(tva, pr.tva), pu: pr.prices[lvl] ?? pr.prices[0], unit: pr.unit
});
export const lineTTC = l => Math.round((l.qty || 0) * (l.pu || 0) * (1 - (l.disc || 0) / 100));
export const lineHT = l => Math.round(lineTTC(l) / (1 + (l.rate || 0) / 100));
export function totals(lines) {
  let ttc = 0, ht = 0;
  const by = {};
  for (const l of lines) {
    const t = lineTTC(l), h = lineHT(l);
    ttc += t; ht += h;
    const k = l.tva || '—';
    by[k] = by[k] || { code: k, rate: l.rate || 0, ht: 0, tva: 0, ttc: 0 };
    by[k].ht += h; by[k].tva += t - h; by[k].ttc += t;
  }
  return { ttc, ht, tva: ttc - ht, by: Object.values(by) };
}
// la ligne principale suit la durée (qté = heures)
export const syncMain = (lines, dm) =>
  lines.map((l, i) => (i === 0 && l.main ? { ...l, qty: Math.round((dm / 60) * 100) / 100 } : l));
export const bookingAmt = b => totals(b.lines).ttc;

// ===================== Données de démonstration =====================
// [thérapeute, début (h), durée (h), client, quartier, km, soin, paiement]
const T0 = [
  ['alb', 8, 2, 'c7', 'Ivandry', '4,2 km', 'Massage relaxant', 'orange'],
  ['alb', 15, 2, 'c4', 'Isoraka', '2,1 km', 'Massage thérapeutique', null],
  ['bea', 9, 1, 'c10', 'Isoraka', '2,3 km', 'Réflexologie', 'airtel'],
  ['bea', 14, 2, 'c2', 'Ambatobe', '7,8 km', 'Massage relaxant', 'visa'],
  ['cel', 10, 3, 'c3', 'Alarobia', '5,6 km', 'Pierres chaudes', 'mvola'],
  ['den', 11.5, 1, 'c1', 'Analakely', '1,4 km', 'Massage relaxant', null],
  ['den', 18, 3, 'c1', 'Analakely', '1,4 km', 'Massage suédois', null],
  ['eli', 8, 1, 'c8', 'Antaninarenina', '1,9 km', 'Massage relaxant', 'cash'],
  ['eli', 12, 2, 'c4', 'Tsaralalana', '1,2 km', 'Deep tissue', null],
  ['far', 9, 2, 'c9', 'Ivandry', '4,3 km', 'Massage relaxant', 'mvola'],
  ['far', 14, 1, 'c3', 'Alarobia', '5,5 km', 'Massage sportif', 'mvola'],
  ['gis', 13, 1, 'c5', 'Ambohimanarina', '6,9 km', 'Massage relaxant', 'visa'],
  ['gis', 17, 2, 'c6', 'Behoririka', '2,8 km', 'Réflexologie', null],
  ['hen', 10, 1, 'c10', 'Mahamasina', '3,4 km', 'Massage prénatal', 'airtel'],
  ['ire', 9, 2, 'c9', 'Ankorondrano', '5,0 km', 'Massage relaxant', 'airtel'],
  ['ire', 15, 3, 'c7', 'Ivandry', '4,2 km', 'Pierres chaudes', 'orange'],
  ['jea', 8, 1, 'c6', 'Isotry', '2,6 km', 'Massage relaxant', 'cash'],
  ['jea', 16, 1, 'c2', 'Ambatobe', '7,8 km', 'Massage thérapeutique', null]
];
// réservations pour les thérapeutes ajoutées (générées de façon déterministe)
const QUARTS = ['Ivandry', 'Isoraka', 'Analakely', 'Ambatobe', 'Ankorondrano', 'Mahamasina', 'Behoririka', 'Alarobia', 'Tsaralalana', 'Ambohimanarina'];
const KMS = ['2,2 km', '3,5 km', '4,8 km', '5,1 km', '6,3 km', '1,7 km', '7,0 km'];
const SOINS = ['Massage relaxant', 'Massage thérapeutique', 'Réflexologie', 'Pierres chaudes', 'Massage suédois', 'Deep tissue', 'Massage sportif', 'Massage Californien'];
const PAYS = ['orange', 'mvola', null, 'airtel', 'visa', null, 'cash'];
const EXTRA = [];
TH0.slice(11).filter(t => t.ok).forEach((t, j) => {
  const st = [8, 9, 10, 11, 13, 14, 15, 16][(j * 3) % 8], d = 1 + (j % 2);
  EXTRA.push([t.id, st, d, CL[(j * 3 + 1) % 10].id, QUARTS[(j * 3) % 10], KMS[j % 7], SOINS[(j * 2) % 8], PAYS[j % 7]]);
  if (j % 2 === 0) EXTRA.push([t.id, st + d + 2, 1, CL[(j * 3 + 4) % 10].id, QUARTS[(j * 3 + 2) % 10], KMS[(j + 3) % 7], SOINS[(j * 2 + 1) % 8], PAYS[(j + 2) % 7]]);
});
const T = [...T0, ...EXTRA];
const OKIDS = TH0.filter(t => t.ok).map(t => t.id);

export const newId = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function mainLine(label, dm, lvl = 0) {
  const pr = CATALOG0.find(p => p.label === label) || CATALOG0[0];
  return { ...lineFields(pr, lvl, TVA0), lvl, qty: Math.round((dm / 60) * 100) / 100, disc: 0, main: true };
}

export function seedDb(todayIso, nowMin) {
  const bks = [];
  for (let i = 0; i < 15; i++) {
    const off = i - 7, date = addDays(todayIso, off);
    T.forEach((t, idx) => {
      if (off !== 0 && (idx + i) % 3 === 0) return;                    // jours ≠ aujourd'hui : un peu moins de réservations
      const th = off === 0 ? t[0] : OKIDS[(OKIDS.indexOf(t[0]) + i) % OKIDS.length];
      const cl = off === 0 ? t[3] : CL[(CL.findIndex(c => c.id === t[3]) + i) % CL.length].id;
      const sm = Math.round(t[1] * 60), dm = Math.round(t[2] * 60);
      let st = 'res';
      if (off < 0) st = 'done';
      else if (off === 0) st = nowMin >= sm + dm ? 'done' : nowMin >= sm ? 'arr' : 'res';
      let pay = t[7];
      if (st === 'done' && !pay) pay = 'cash';
      if (st === 'res' && pay) st = 'pay';
      bks.push({
<<<<<<< HEAD
        id: newId() + idx + i, no: bks.length + 1, noYear: +todayIso.slice(0, 4), date, th, sm, dm, cl, q: t[4], km: t[5],
=======
        id: newId() + idx + i, no: bks.length + 1, date, th, sm, dm, cl, q: t[4], km: t[5],
>>>>>>> c116fd41cecd95769f066f0bba5d4fdcce717e03
        st, pay, payNo: '', txn: '', tk: null, tkYear: null, fct: null, fctYear: null, fctAt: '',
        mode: 'det', lines: [mainLine(t[6], dm)]
      });
    });
  }
  return {
    v: 4, bks, clients: CL.map((c) => ({ ...c })), journal: [], th: TH0.map(t => ({ ...t })), catalog: CATALOG0.map(p => ({ ...p, prices: [...p.prices] })),
    tva: TVA0.map(t => ({ ...t })), levels: [...LEVELS0], settings: JSON.parse(JSON.stringify(SETTINGS0)),
<<<<<<< HEAD
    counters: { tk: 0, fct: 0, res: bks.length }
=======
    counters: { res: bks.length }
>>>>>>> c116fd41cecd95769f066f0bba5d4fdcce717e03
  };
}
