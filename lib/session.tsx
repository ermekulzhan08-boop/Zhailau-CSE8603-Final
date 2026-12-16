import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext,useContext,useEffect,useState, type ReactNode } from 'react';
import {api,type Session,type User} from './api';
const key='zhailau.session.v1';
const C=createContext<{session:Session|null;ready:boolean;login:(email:string,password:string)=>Promise<void>;register:(name:string,email:string,password:string)=>Promise<void>;logout:()=>Promise<void> }|null>(null);
export function SessionProvider({children}:{children:ReactNode}){const [session,setSession]=useState<Session|null>(null);const [ready,setReady]=useState(false);
 useEffect(()=>{let active=true;(async()=>{try{const raw=await AsyncStorage.getItem(key);if(raw){const old:Session=JSON.parse(raw);try{const user=await api<User>('/auth/me',{token:old.token});if(active)setSession({...old,user});}catch(e){if((e as {status?:number}).status===401)await AsyncStorage.removeItem(key);}}}catch{}finally{if(active)setReady(true);}})();return()=>{active=false;};},[]);
 async function accept(s:Session){await AsyncStorage.setItem(key,JSON.stringify(s));setSession(s);}
 return <C.Provider value={{session,ready,login:async(email,password)=>accept(await api<Session>('/auth/login',{method:'POST',body:{email,password}})),register:async(name,email,password)=>accept(await api<Session>('/auth/register',{method:'POST',body:{name,email,password}})),logout:async()=>{if(session)await api('/auth/logout',{method:'POST',token:session.token}).catch(()=>{});await AsyncStorage.removeItem(key);setSession(null);}}}>{children}</C.Provider>;
}
export function useSession(){const c=useContext(C);if(!c)throw new Error('SessionProvider missing');return c;}
