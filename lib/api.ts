import Constants from 'expo-constants';
import {Platform} from 'react-native';
const host=Constants.expoConfig?.hostUri?.split(':')[0];
export const apiBase=(process.env.EXPO_PUBLIC_API_URL||`http://${Platform.OS==='web'?'localhost':host||'localhost'}:8787/api`).replace(/\/$/,'');
export async function api<T=unknown>(path:string,options:{method?:string;token?:string|null;body?:unknown}={}):Promise<T>{
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),35000);
 try{const res=await fetch(apiBase+path,{method:options.method||'GET',headers:{'Content-Type':'application/json',...(options.token?{Authorization:`Bearer ${options.token}`}:{})},body:options.body===undefined?undefined:JSON.stringify(options.body),signal:controller.signal});
 const data=res.status===204?undefined:await res.json().catch(()=>undefined);if(!res.ok)throw Object.assign(new Error(data?.error||`HTTP ${res.status}`),{status:res.status});return data as T;
 }catch(e){if(e instanceof Error&&(e.name==='AbortError'||e.message==='Network request failed'||e.message==='Failed to fetch'))throw new Error('Сервер Zhailau недоступен. Проверьте запуск сервера и адрес API.');throw e;}finally{clearTimeout(timer);}
}
export type User={id:string;name:string;email:string};
export type Session={token:string;user:User};
