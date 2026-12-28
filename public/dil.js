// Arayüz dili: seçilmişse o, yoksa sistemin dili. Metinler diller/<kod>.json içinde.
import { cevirici, dilBul } from './ceviri.js';
export const DILLER = document.querySelector('meta[name=diller]').content.split(',');
const kayitli = localStorage.getItem('defter.dil');
export const SECILI = DILLER.includes(kayitli) ? kayitli : '';                 // '' = sistem dili
export const DIL = SECILI || dilBul(navigator.languages, DILLER);
export const LOKAL = navigator.languages.find((x) => x.split('-')[0] === DIL) || DIL; // en-GB, en-US: tarih biçimi için
const metin = async (k) => (await fetch(`diller/${k}.json`)).json();
const [benim, ingilizce] = await Promise.all([metin(DIL), metin('en')]);
const bul = cevirici(DIL, benim, ingilizce), MAC = /Mac|iPhone|iPad/.test(navigator.platform);
export const cevir = (...a) => (MAC ? bul(...a) : bul(...a).replace(/⌘/g, 'Ctrl+'));   // kısayollar
export const dilSec = (k) => (k ? localStorage.setItem('defter.dil', k) : localStorage.removeItem('defter.dil'));
export const dilAdi = (k) => { const ad = new Intl.DisplayNames([k], { type: 'language' }).of(k); return ad.charAt(0).toLocaleUpperCase(k) + ad.slice(1); };
document.documentElement.lang = DIL;
document.querySelector('#cubuk').setAttribute('aria-label', cevir('toolbar'));
document.querySelector('#yan').setAttribute('aria-label', cevir('files'));
