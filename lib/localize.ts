import {getAppLanguage, useAppLanguage, type AppLanguage} from '@/i18n';
import dictionary from '@/i18n/locales/extra-en.json';
import type {Place} from './places';
const en:Record<string,string> = dictionary;
export const isEnglish = () => getAppLanguage() === 'en';
export function useLocale(){return useAppLanguage() === 'en';}
export function L(text:string, language:AppLanguage=getAppLanguage()):string {
 if(language !== 'en') return text;
 const key=text.trim().replace(/\s+/g,' ');
 return en[text] ?? en[key] ?? text;
}
export function message(text:string, language:AppLanguage=getAppLanguage()):string {
 if(language !== 'en') return text;
 const exact=L(text,language); if(exact!==text)return exact;
 // Translate the application's own compound status strings; do not pass user posts through here.
 const patterns:[RegExp,string][]=[[/^Каталог: (\d+) мест$/,'Catalog: $1 places'],[/^(\d+) точек · посещай по порядку номеров$/,'$1 stops · follow the numbered order'],[/^(\d+) мест · каталог Zhailau$/,'$1 places · Zhailau catalog'],[/^Мест: (\d+) · ищем дополнительные…$/,'Places: $1 · searching for more…'],[/^Найдено мест: (\d+)$/,'Places found: $1']];
 for(const [pattern,replacement] of patterns)if(pattern.test(text))return text.replace(pattern,replacement);
 let out=text;
 for(const key of Object.keys(en).filter(k=>k.length>25).sort((a,b)=>b.length-a.length)) if(out.includes(key))out=out.split(key).join(en[key]);
 return out;
}
export function nameOf(p:Pick<Place,'name'>, language:AppLanguage=getAppLanguage()){return L(p.name,language);}
export function matchesPlace(p:Place,q:string){const query=q.trim().toLowerCase();return [p.name,p.description,p.address||'',en[p.name]||p.name,en[p.description]||p.description,en[p.address||'']||p.address||''].some(v=>v.toLowerCase().includes(query));}

// Bind translations to the reactive snapshot, rather than reading hidden mutable state.
export function useLocalized(){
 const language=useAppLanguage();
 return {language,english:language==='en',L:(text:string)=>L(text,language),message:(text:string)=>message(text,language),nameOf:(p:Pick<Place,'name'>)=>nameOf(p,language)};
}
