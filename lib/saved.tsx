import {createContext,useContext,useEffect,useState,useRef,type ReactNode} from 'react';
import {Alert} from 'react-native';
import {useSession} from './session';
import {api} from './api';
import type {Place} from './places';
import type {Plan} from './planner';
type Saved={favorites:Place[];plans:Plan[]};const empty:Saved={favorites:[],plans:[]};
const C=createContext<{data:Saved;ready:boolean;error:string;retry:()=>void;toggle:(p:Place)=>void;savePlan:(p:Plan)=>void;removePlan:(id:string)=>void}|null>(null);
export function SavedProvider({children}:{children:ReactNode}){
 const {session}=useSession();const token=session?.token;const [state,setState]=useState<{token:string;data:Saved}|null>(null);const [error,setError]=useState('');const [loading,setLoading]=useState(false);const [revision,setRevision]=useState(0);const busy=useRef(false);const activeToken=useRef(token);activeToken.current=token;
 useEffect(()=>{let active=true;setState(null);setError('');setLoading(!!token);if(token)api<Saved>('/saved',{token}).then(data=>{if(active)setState({token,data});}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[token,revision]);
 const data=state?.token===token&&state?state.data:empty;
 async function change(kind:'favorites'|'plans',id:string,method:'PUT'|'DELETE',body?:Place|Plan){if(!token||busy.current||!state||state.token!==token)return;busy.current=true;setLoading(true);setError('');try{await api('/saved/'+kind+'/'+encodeURIComponent(id),{token,method,body});const fresh=await api<Saved>('/saved',{token});if(activeToken.current===token)setState({token,data:fresh});}catch(e){if(activeToken.current===token){const msg=e instanceof Error?e.message:'Ошибка';setError(msg);Alert.alert('Zhailau',msg);}}finally{busy.current=false;if(activeToken.current===token)setLoading(false);}}
 return <C.Provider value={{data,ready:!!token&&state?.token===token&&!loading,error,retry:()=>setRevision(x=>x+1),toggle:p=>{void change('favorites',p.id,data.favorites.some(x=>x.id===p.id)?'DELETE':'PUT',data.favorites.some(x=>x.id===p.id)?undefined:p);},savePlan:p=>{void change('plans',p.id,'PUT',p);},removePlan:id=>{void change('plans',id,'DELETE');}}}>{children}</C.Provider>;
}
export function useSaved(){const c=useContext(C);if(!c)throw Error('SavedProvider missing');return c;}
