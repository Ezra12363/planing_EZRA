export const FLAGS = {
  MG:{n:'Madagascar',lab:'Gasy',bg:'linear-gradient(90deg,#fff 0 33%,transparent 33%),linear-gradient(180deg,#FC3D32 0 50%,#007E3A 50% 100%)'},
  FR:{n:'France',lab:'Vazaha (France)',bg:'linear-gradient(90deg,#0055A4 0 33.3%,#fff 33.3% 66.6%,#EF4135 66.6%)'},
  CN:{n:'Chine',lab:'Sinoa',bg:'radial-gradient(circle at 24% 34%,#FFDE00 0 20%,transparent 22%),#DE2910'},
  IN:{n:'Inde',lab:'Karana',bg:'radial-gradient(circle at 50% 50%,#000080 0 14%,transparent 16%),linear-gradient(180deg,#FF9933 0 33.3%,#fff 33.3% 66.6%,#138808 66.6%)'},
  ZA:{n:'Afrique du Sud',lab:'Afrikana Atsimo',bg:'linear-gradient(115deg,#000 0 20%,transparent 20%),linear-gradient(180deg,#DE3831 0 38%,#fff 38% 42%,#007A4D 42% 58%,#fff 58% 62%,#002395 62%)'},
  KM:{n:'Comores',lab:'Comores',bg:'linear-gradient(110deg,#3D8E33 0 30%,transparent 30%),linear-gradient(180deg,#FFC61E 0 25%,#fff 25% 50%,#CE1126 50% 75%,#3A75C4 75%)'}
};
export const PAY = {
  mvola:{t:'MV',c:'mv',n:'MVola'}, orange:{t:'OM',c:'om',n:'Orange Money'}, airtel:{t:'AT',c:'at',n:'Airtel Money'},
  visa:{t:'VISA',c:'vs',n:'Carte Visa'}, cash:{t:'Ar',c:'ca',n:'Espèces'}
};
export const TH = [
  {id:'alb',name:'Albertine',age:34,fl:'MG',ok:true,ca:2640000,n:31},
  {id:'bea',name:'Béatrice',age:28,fl:'MG',ok:true,ca:1180000,n:14},
  {id:'cel',name:'Céline',age:41,fl:'FR',ok:true,ca:4320000,n:46},
  {id:'den',name:'Denise',age:25,fl:'MG',ok:true,ca:2050000,n:24},
  {id:'eli',name:'Eliane',age:37,fl:'MG',ok:true,ca:3760000,n:40},
  {id:'far',name:'Faratiana',age:30,fl:'MG',ok:true,ca:1520000,n:18},
  {id:'gis',name:'Gisèle',age:33,fl:'CN',ok:true,ca:2980000,n:33},
  {id:'hen',name:'Henriette',age:45,fl:'MG',ok:true,ca:830000,n:10},
  {id:'ire',name:'Irène',age:29,fl:'IN',ok:true,ca:4110000,n:43},
  {id:'jea',name:'Jeanne',age:31,fl:'MG',ok:true,ca:2310000,n:26},
  {id:'kal',name:'Kala',age:38,fl:'MG',ok:false,ca:0,n:0}
];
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
export const BK = [
  {id:'b1',th:'alb',s:8,d:2,cl:'c7',q:'Ivandry',km:'4,2 km',type:'Massage relaxant',st:'done',pay:'orange'},
  {id:'b2',th:'alb',s:15,d:2,cl:'c4',q:'Isoraka',km:'2,1 km',type:'Massage thérapeutique',st:'res',pay:null},
  {id:'b3',th:'bea',s:9,d:1,cl:'c10',q:'Isoraka',km:'2,3 km',type:'Réflexologie',st:'paid',pay:'airtel'},
  {id:'b4',th:'bea',s:14,d:2,cl:'c2',q:'Ambatobe',km:'7,8 km',type:'Massage relaxant',st:'paid',pay:'visa'},
  {id:'b5',th:'cel',s:10,d:3,cl:'c3',q:'Alarobia',km:'5,6 km',type:'Pierres chaudes',st:'paid',pay:'mvola'},
  {id:'b6',th:'den',s:11.5,d:1,cl:'c1',q:'Analakely',km:'1,4 km',type:'Massage relaxant',st:'res',pay:null},
  {id:'b7',th:'den',s:18,d:3,cl:'c1',q:'Analakely',km:'1,4 km',type:'Massage suédois',st:'res',pay:null},
  {id:'b8',th:'eli',s:8,d:1,cl:'c8',q:'Antaninarenina',km:'1,9 km',type:'Massage relaxant',st:'done',pay:'cash'},
  {id:'b9',th:'eli',s:12,d:2,cl:'c4',q:'Tsaralalana',km:'1,2 km',type:'Deep tissue',st:'res',pay:null},
  {id:'b10',th:'far',s:9,d:2,cl:'c9',q:'Ivandry',km:'4,3 km',type:'Massage relaxant',st:'paid',pay:'mvola'},
  {id:'b11',th:'far',s:14,d:1,cl:'c3',q:'Alarobia',km:'5,5 km',type:'Massage sportif',st:'paid',pay:'mvola'},
  {id:'b12',th:'gis',s:13,d:1,cl:'c5',q:'Ambohimanarina',km:'6,9 km',type:'Massage relaxant',st:'paid',pay:'visa'},
  {id:'b13',th:'gis',s:17,d:2,cl:'c6',q:'Behoririka',km:'2,8 km',type:'Réflexologie',st:'res',pay:null},
  {id:'b14',th:'hen',s:10,d:1,cl:'c10',q:'Mahamasina',km:'3,4 km',type:'Massage prénatal',st:'paid',pay:'airtel'},
  {id:'b15',th:'ire',s:9,d:2,cl:'c9',q:'Ankorondrano',km:'5,0 km',type:'Massage relaxant',st:'paid',pay:'airtel'},
  {id:'b16',th:'ire',s:15,d:3,cl:'c7',q:'Ivandry',km:'4,2 km',type:'Pierres chaudes',st:'paid',pay:'orange'},
  {id:'b17',th:'jea',s:8,d:1,cl:'c6',q:'Isotry',km:'2,6 km',type:'Massage relaxant',st:'done',pay:'cash'},
  {id:'b18',th:'jea',s:16,d:1,cl:'c2',q:'Ambatobe',km:'7,8 km',type:'Massage thérapeutique',st:'res',pay:null}
];
export const START = 8, NH = 14, RATE_H = 100000, NOW = 10.5;
export const TIERS = [
  {label:'Palier 1',from:0,rate:10,prime:0,seuil:'0 – 2 M'},
  {label:'Palier 2',from:2000000,rate:8.5,prime:0,seuil:'≥ 2 M'},
  {label:'Palier 3',from:4000000,rate:7,prime:150000,seuil:'≥ 4 M'}
];
export const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
export const ar = n => fmt(n) + '\u00a0Ar';
export const pct = r => String(r).replace('.', ',') + '\u00a0%';
export const hh = h => { const H = Math.floor(h), m = Math.round((h - H) * 60); return String(H).padStart(2, '0') + 'H' + (m ? String(m).padStart(2, '0') : ''); };
export const tierOf = ca => ca >= 4000000 ? 2 : ca >= 2000000 ? 1 : 0;
export const levelOf = ca => ca >= 3000000 ? 3 : ca >= 1500000 ? 2 : ca >= 500000 ? 1 : 0;
export const LV = [
  {n:'Classique',c:'l0',next:500000,adv:'Carte Classique : 10 tampons = 1 massage à −50 %.'},
  {n:'Argent',c:'l1',next:1500000,adv:'Argent : −5 % sur chaque réservation.'},
  {n:'Or',c:'l2',next:3000000,adv:'Or : −8 % et thérapeute au choix en priorité.'},
  {n:'VIP',c:'l3',next:null,adv:'VIP : −10 %, priorité absolue et massage anniversaire offert.'}
];
export const DAYS = [['Mer.','16/12'],['Jeu.','17/12'],['Ven.','18/12'],['Sam.','19/12'],['Dim.','20/12'],['Lun.','21/12'],['Mar.','22/12']];
export const DAYCOUNT = [14, null, 11, 16, 15, 9, 10];

