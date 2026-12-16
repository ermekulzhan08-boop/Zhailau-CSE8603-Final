import {useLocalized} from '@/lib/localize';
import {useEffect,useRef,useState,type ComponentRef} from 'react';
import * as Location from 'expo-location';
import {ActivityIndicator,ScrollView,Text,TextInput,View} from 'react-native';
import {router} from 'expo-router';
import {Button,Card,ui} from '@/lib/ui';
import {cachedCatalog,placeParams} from '@/lib/catalog';
import {initialPlaces,type Place} from '@/lib/places';
import {buildPlan,candidates,estimate,type Plan,type Transport} from '@/lib/planner';
import {useSaved} from '@/lib/saved';
import {useSession} from '@/lib/session';
import {api} from '@/lib/api';
import {directions} from '@/lib/transport';
import {showPlan} from '@/lib/navigation';
export default function Planner(){
  const {L, message, nameOf}=useLocalized();const [places,setPlaces]=useState<Place[]>(initialPlaces),[request,setRequest]=useState(''),[budget,setBudget]=useState('10000'),[hours,setHours]=useState('5'),[transport,setTransport]=useState<Transport>('bus'),[plan,setPlan]=useState<Plan|null>(null),[busy,setBusy]=useState(false),[status,setStatus]=useState('Загружаем каталог…'),[ai,setAI]=useState(false),[error,setError]=useState(''),[locationError,setLocationError]=useState('');const scrollRef=useRef<ComponentRef<typeof ScrollView>>(null);const generating=useRef(false);const {session}=useSession();const saved=useSaved();const [start,setStart]=useState({latitude:43.2389,longitude:76.8897});const [localStart,setLocalStart]=useState(false);
 useEffect(()=>{let alive=true;cachedCatalog().then(p=>{if(alive){setPlaces(p);setStatus(`Каталог: ${p.length} мест`);}});api<{ai:boolean}>('/health').then(r=>{if(alive)setAI(r.ai)}).catch(()=>{});return()=>{alive=false};},[]);
 async function generate(){
  if(generating.current)return;
  setError('');
  const parse=(value:string)=>value.trim()?Number(value.replace(/\s/g,'').replace(',','.')):NaN;
  const b=parse(budget),m=Math.round(parse(hours)*60),query=request.trim()||'Прогулка по Алматы';
  if(!Number.isFinite(b)||b<0||b>10000000||!Number.isFinite(m)||m<30||m>720){
   setError('Укажи бюджет от 0 до 10 000 000 ₸ и время от 0,5 до 12 часов.');return;
  }
  generating.current=true;setBusy(true);setPlan(null);
  try{
   let result=buildPlan(query,b,m,transport,places.length?places:initialPlaces,undefined,start);
   if(ai&&session&&!/https?:\/\/|\b\S+@\S+\.\S+|(?:\+?\d[\s().-]*){7,}/.test(query)){
    try{
     const selected=await api<{ids:string[];note:string}>('/ai',{method:'POST',token:session.token,body:{request:query,budget:b,minutes:m,candidates:candidates(places,query).slice(0,80).map(p=>({...estimate(p),id:p.id,name:p.name,category:p.category}))}});
     const proposed=buildPlan(query,b,m,transport,places,selected.ids,start);
     if(proposed.stops.length)result=proposed;else result.note+=" ИИ не нашёл подходящий вариант; использован локальный алгоритм.";
    }catch{result.note+=" ИИ недоступен; использован локальный алгоритм.";}
   }
   setPlan(result);
  }catch(e){console.warn('Zhailau planner:',e);setError('Не удалось составить план. Попробуй ещё раз или измени бюджет и время.');}
  finally{generating.current=false;setBusy(false);}
 }

 return <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" style={ui.screen} contentContainerStyle={ui.content}><Button title={L("← Назад")} secondary onPress={()=>router.back()}/><Text style={ui.title}>{L("Твой путеводитель")}</Text><Text style={ui.note}>{message(status)} · {ai&&session?L("ИИ подключён"):L("Локальный алгоритм; генеративный ИИ не подключён")}</Text><Card><Text style={ui.heading}>{L("Как хочешь провести день?")}</Text><TextInput style={[ui.input,{minHeight:90}]} multiline value={request} onChangeText={setRequest} placeholder={L("Например: музей, парк и уютное кафе")} maxLength={1000}/><Text style={ui.note}>{L("Пожелания необязательны: если оставить поле пустым, подберём прогулку по Алматы.")}</Text><Text style={ui.note}>{L("Бюджет, ₸ на человека")}</Text><TextInput style={ui.input} keyboardType="numeric" value={budget} onChangeText={setBudget}/><Text style={ui.note}>{L("Доступное время, часов")}</Text><TextInput style={ui.input} keyboardType="decimal-pad" value={hours} onChangeText={setHours}/><Text style={ui.note}>{localStart?L("Старт: моё местоположение (расчёт на устройстве)"):L("Старт: центр Алматы")}{L(". Не вводите в запрос личные адреса или контакты.")}</Text><Button title={localStart?L("Вернуть старт в центр Алматы"):L("Использовать моё местоположение")} secondary onPress={async()=>{setLocationError('');if(localStart){setStart({latitude:43.2389,longitude:76.8897});setLocalStart(false);return;}try{const r=await Location.requestForegroundPermissionsAsync();if(r.status!=='granted')throw Error();const l=await Location.getCurrentPositionAsync({});setStart({latitude:l.coords.latitude,longitude:l.coords.longitude});setLocalStart(true);}catch{setLocationError('Не удалось определить местоположение. Можно продолжить со стартом в центре Алматы.');}}}/>{!!locationError&&<Text accessibilityRole="alert" style={[ui.note,{color:'#9A4433'}]}>{message(locationError)}</Text>}<View style={ui.row}>{(['walk','bus','taxi'] as const).map(t=><Button key={t} title={{walk:L("Пешком"),bus:L("Автобус"),taxi:L("Такси")}[t]} secondary={t!==transport} onPress={()=>setTransport(t)}/>)}</View><Button title={busy?L("Подбираем…"):L("Составить план")} disabled={busy} onPress={generate}/>{busy&&<View style={ui.row}><ActivityIndicator color="#68765A"/><Text style={ui.note}>{L("Подбираем места и рассчитываем расходы…")}</Text></View>}{!!error&&<Text accessibilityRole="alert" style={[ui.body,{color:'#9A4433'}]}>{message(error)}</Text>}</Card>{plan&&<View key={plan.id} onLayout={e=>scrollRef.current?.scrollTo({y:Math.max(0,e.nativeEvent.layout.y-12),animated:true})}><Card><Text style={ui.heading}>{plan.stops.length?L("Твой план готов"):L("Нет подходящих мест")} · {plan.total.toLocaleString()} ₸</Text><Text style={ui.note}>{plan.mode==='ai'?L("ИИ-подбор"):L("Алгоритмический подбор")} · {plan.request==='Прогулка по Алматы'?L(plan.request):plan.request}</Text><Text style={ui.body}>{L("Около")}{" "}{Math.floor(plan.duration/60)}{" "}{L("ч")}{" "}{plan.duration%60}{" "}{L("мин · осталось")}{" "}{plan.budget-plan.total} ₸</Text>{plan.stops.map((s,i)=><Card key={s.place.id}><Text style={ui.heading}>{i+1}. {s.place.emoji} {nameOf(s.place)}</Text><Text style={ui.note}>{L("Посещение: ~")}{s.cost} ₸ / {s.minutes}{" "}{L("мин; дорога: ~")}{s.travelCost} ₸ / {s.travelMinutes}{" "}{L("мин")}</Text><View style={ui.row}><Button title={L("Подробнее")} secondary onPress={()=>router.push({pathname:'/places/[id]',params:placeParams(s.place)})}/><Button title={L("Транспорт")} secondary onPress={()=>directions(s.place,transport)}/></View></Card>)}<Text style={ui.note}>{message(plan.note)}</Text>{plan.stops.length===0&&<Text style={ui.body}>{L("Попробуй увеличить бюджет или время, выбрать другой транспорт либо изменить пожелания.")}</Text>}{plan.stops.length>0&&<><Button title={L("Показать на карте")} onPress={()=>showPlan(plan)}/><Button title={saved.data.plans.some(p=>p.id===plan.id)?L("Сохранено"):L("Сохранить план")} disabled={!saved.ready||saved.data.plans.some(p=>p.id===plan.id)} secondary onPress={()=>saved.savePlan(plan)}/></>}</Card></View>}</ScrollView>;
}
