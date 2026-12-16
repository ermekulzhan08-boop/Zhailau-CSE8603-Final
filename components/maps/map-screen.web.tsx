import {useLocalized, matchesPlace, nameOf as localizedName, L as translate} from '@/lib/localize';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {ScrollView, Text, TextInput, View, Linking, Pressable} from 'react-native';
import * as Location from 'expo-location';
import {router, useLocalSearchParams} from 'expo-router';
import type * as Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {cachedCatalog, refreshCatalog, placeParams} from '@/lib/catalog';
import {initialPlaces, type Place} from '@/lib/places';
import {useSaved} from '@/lib/saved';
import {Button, Card, ui} from '@/lib/ui';
import {category} from '@/lib/planner';

type Point = {latitude:number;longitude:number};
const CITY:Point = {latitude:43.226,longitude:76.947};
const point = (p:Point):Leaflet.LatLngTuple => [p.latitude,p.longitude];
const valid = (p:Point) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && Math.abs(p.latitude)<=90 && Math.abs(p.longitude)<=180;
const colors = {green:'#68765A', terracotta:'#B67856', blue:'#346FA8'};
function single(v:string|string[]|undefined){return Array.isArray(v)?v[0]||'':v||'';}

function MapCanvas({places, route, selected, location, focus, onSelect, onStatus}:{places:Place[];route:Place[];selected:Place|null;location:Point|null;focus:{point:Point;sequence:number}|null;onSelect:(p:Place)=>void;onStatus:(s:string)=>void}){
  const {language, L:tr}=useLocalized();
  const host=useRef<HTMLDivElement|null>(null);
  const map=useRef<Leaflet.Map|null>(null);
  const layer=useRef<Leaflet.LayerGroup|null>(null);
  const person=useRef<Leaflet.LayerGroup|null>(null);
  const lib=useRef<typeof Leaflet|null>(null);
  const [ready,setReady]=useState(false);
  const handler=useRef(onSelect);
  const status=useRef(onStatus);
  useEffect(()=>{handler.current=onSelect;},[onSelect]);
  useEffect(()=>{status.current=onStatus;},[onStatus]);
  const lastFit=useRef('');
  useEffect(()=>{
    let active=true; let observer:ResizeObserver|undefined; let instance:Leaflet.Map|undefined;
    import('leaflet').then(L=>{
      if(!active||!host.current)return;
      lib.current=L;
      instance=L.map(host.current,{zoomControl:true,scrollWheelZoom:false,attributionControl:true}).setView(point(CITY),12);
      map.current=instance;
      instance.attributionControl.setPrefix(false);
      const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(instance);
      tiles.on('tileerror',()=>{if(active)status.current('Подложка карты временно недоступна. Точки плана сохранены.');});
      tiles.on('load',()=>{if(active)status.current('');});
      layer.current=L.layerGroup().addTo(instance);
      person.current=L.layerGroup().addTo(instance);
      if(typeof ResizeObserver!=='undefined'){
        observer=new ResizeObserver(()=>instance?.invalidateSize({pan:false}));
        observer.observe(host.current);
      }
      instance.invalidateSize({pan:false});
      setReady(true);
    }).catch(()=>{if(active)status.current('Не удалось открыть карту. Проверьте установку Leaflet и интернет.');});
    return ()=>{active=false;observer?.disconnect();instance?.remove();map.current=null;layer.current=null;person.current=null;lib.current=null;lastFit.current='';};
  },[]);
  useEffect(()=>{
    const L=lib.current,m=map.current,g=layer.current;
    if(!ready||!L||!m||!g)return;
    g.clearLayers();
    const shown=(route.length?route:places).filter(valid);
    if(route.length>1) L.polyline(route.map(point),{color:colors.terracotta,weight:4,opacity:.9,dashArray:'8 7'}).addTo(g);
    shown.forEach((p,i)=>{
      const numbered=route.length>0;
      const iconNode=document.createElement('div');
      iconNode.textContent=numbered?String(i+1):category(p)==='cafe'?'☕':category(p)==='hotel'?'H':'•';
      Object.assign(iconNode.style,{width:numbered?'34px':'26px',height:numbered?'34px':'26px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',background:numbered?colors.terracotta:colors.green,color:'white',border:selected?.id===p.id?'3px solid #35432F':'2px solid white',fontSize:numbered?'16px':'15px',fontWeight:'700',boxSizing:'border-box',boxShadow:'0 2px 6px #0004'});
      const size=numbered?34:26;
      const marker=L.marker(point(p),{icon:L.divIcon({html:iconNode,className:'zhailau-marker',iconSize:[size,size],iconAnchor:[size/2,size/2]}),title:localizedName(p,language),alt:localizedName(p,language),keyboard:true,zIndexOffset:selected?.id===p.id?1000:0}).addTo(g);
      const label=document.createElement('span');label.textContent=numbered?`${i+1}. ${localizedName(p,language)}`:localizedName(p,language);
      marker.bindTooltip(label,{direction:'top',offset:[0,-size/2],permanent:false});
      marker.on('click',()=>handler.current(p));
    });
    // Refit only when the set/order of points changes, not when a marker is tapped.
    const key=JSON.stringify([route.length>0,shown.map(p=>[p.id,p.latitude,p.longitude])]);
    if(lastFit.current!==key){lastFit.current=key;if(shown.length===1)m.setView(point(shown[0]),15);else if(shown.length>1)m.fitBounds(L.latLngBounds(shown.map(point)),{padding:[30,30],maxZoom:15});else m.setView(point(CITY),12);}
  },[ready,places,route,selected,language]);
  useEffect(()=>{
    const L=lib.current,g=person.current;if(!ready||!L||!g)return;g.clearLayers();
    if(location&&valid(location))L.circleMarker(point(location),{radius:8,color:'white',weight:3,fillColor:colors.blue,fillOpacity:1}).bindTooltip(translate("Моё местоположение",language)).addTo(g);
  },[ready,location,language]);
  useEffect(()=>{if(ready&&focus&&valid(focus.point))map.current?.setView(point(focus.point),15);},[ready,focus]);
  return React.createElement('div',{ref:host,role:'region','aria-label':tr("Интерактивная карта Zhailau"),style:{width:'100%',height:'clamp(330px, 55dvh, 520px)',minHeight:330,background:'#E9EBDD',borderRadius:16,overflow:'hidden',position:'relative',isolation:'isolate',zIndex:0}});
}

export default function WebMap(){
  const {L:tr, message, nameOf}=useLocalized();
  const params=useLocalSearchParams<{placeId?:string;routeIds?:string;routeData?:string;filter?:string}>();
  const saved=useSaved();
  const [places,setPlaces]=useState<Place[]>(initialPlaces),[search,setSearch]=useState(''),[filter,setFilter]=useState('all');
  const [selected,setSelected]=useState<Place|null>(null),[location,setLocation]=useState<Point|null>(null),[focus,setFocus]=useState<{point:Point;sequence:number}|null>(null);
  const [note,setNote]=useState(''),[mapNote,setMapNote]=useState(''),[busy,setBusy]=useState(false),[locBusy,setLocBusy]=useState(false);
  const rawIds=single(params.routeIds), rawData=single(params.routeData), placeId=single(params.placeId), incomingFilter=single(params.filter);
  const ids=useMemo(()=>rawIds.split(',').filter(Boolean),[rawIds]);
  const routeData=useMemo<Place[]>(()=>{try{const x=JSON.parse(rawData);return Array.isArray(x)?x.filter(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&valid(p)):[];}catch{return []; }},[rawData]);
  const all=useMemo(()=>[...new Map([...places,...saved.data.favorites,...routeData].filter(valid).map(p=>[p.id,p])).values()],[places,saved.data.favorites,routeData]);
  // Preserve the planner's stop order, not the catalogue order.
  const route=useMemo(()=>ids.map(id=>all.find(p=>p.id===id)).filter((p):p is Place=>!!p),[ids,all]);
  const isRoute=ids.length>0;
  const visible=useMemo(()=>isRoute?route:all.filter(p=>(!search.trim()||matchesPlace(p,search))&&(filter==='all'||(filter==='attraction'?!['hotel','cafe'].includes(category(p)):category(p)===filter))).slice(0,300),[isRoute,route,all,filter,search]);
  // Route changes are input changes, not external side effects.
  const requested = !isRoute && placeId ? all.find(p => p.id === placeId) ?? null : null;
  const navigationKey = JSON.stringify([rawIds, rawData, placeId, incomingFilter, requested?.id, requested?.latitude, requested?.longitude]);
  const [previousNavigation, setPreviousNavigation] = useState('');
  if (previousNavigation !== navigationKey) {
    setPreviousNavigation(navigationKey);
    setSearch('');
    setFilter(isRoute ? 'all' : incomingFilter || 'all');
    setSelected(requested);
    setFocus(requested ? {point:requested,sequence:0} : null);
  }
  function moveTo(p:Point){setFocus(previous=>({point:p,sequence:(previous?.sequence ?? 0)+1}));}
  useEffect(()=>{let active=true;cachedCatalog().then(p=>{if(active)setPlaces(p);}).catch(()=>{if(active)setNote('Используется встроенный каталог.');});return()=>{active=false;};},[]);
  async function refresh(){setBusy(true);setNote('Поиск дополнительных мест…');try{setPlaces(await refreshCatalog(true));setNote('Дополнительные места загружены.');}catch{setNote('Онлайн-запрос не выполнен; каталог доступен.');}finally{setBusy(false);}}
  async function locate(){setLocBusy(true);try{const p=await Location.requestForegroundPermissionsAsync();if(p.status!=='granted')throw Error();const l=await Location.getCurrentPositionAsync({});const coords={latitude:l.coords.latitude,longitude:l.coords.longitude};setLocation(coords);setSelected(null);moveTo(coords);setNote('Местоположение показано на карте.');}catch{setNote('Не удалось определить местоположение. Проверьте разрешение браузера и HTTPS.');}finally{setLocBusy(false);}}
  function reset(f='all'){router.setParams({routeIds:'',routeData:'',placeId:'',filter:f});setFilter(f);setSearch('');setSelected(null);setFocus(null);}
  function choose(p:Place){setSelected(p);if(!isRoute)moveTo(p);}
  async function navigate(p:Place){try{const url=`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${p.latitude},${p.longitude}`)}`;await Linking.openURL(url);}catch{setNote('Не удалось открыть навигатор.');}}
  return <ScrollView style={ui.screen} contentContainerStyle={[ui.content,{paddingHorizontal:16,paddingTop:22,paddingBottom:44,gap:10}]}>
    <Text style={ui.title}>{isRoute?tr("Твой маршрут"):tr("Карта Zhailau")}</Text>
    <Text style={ui.note}>{message(isRoute?`${route.length} точек · посещай по порядку номеров`:`${visible.length} мест · каталог Zhailau`)}</Text>
    {isRoute?<Button title={tr("Показать все места")} secondary onPress={()=>reset()}/>:<><TextInput style={ui.input} value={search} onChangeText={setSearch} placeholder={tr("Поиск места")}/><View style={ui.row}>{['all','attraction','cafe','hotel'].map(f=><Button key={f} title={({all:tr("Все"),attraction:tr("Места"),cafe:tr("Кафе"),hotel:tr("Отели")} as Record<string,string>)[f]} secondary={filter!==f} onPress={()=>reset(f)}/>)}</View></>}
    <MapCanvas places={visible} route={route} selected={selected} location={location} focus={focus} onSelect={choose} onStatus={setMapNote}/>
    {isRoute&&<Text style={ui.note}>{tr("Пунктир показывает последовательность точек, а не точный маршрут по улицам. Для дороги используй кнопку «Как добраться».")}</Text>}
    {!!mapNote&&<Text style={ui.note}>{message(mapNote)}</Text>}
    <View style={ui.row}><Button title={locBusy?tr("Определяем…"):tr("◎ Моё местоположение")} disabled={locBusy} secondary onPress={locate}/>{!isRoute&&<Button title={busy?tr("Загружаем…"):tr("Дополнительные места онлайн")} secondary disabled={busy} onPress={refresh}/>}</View>
    {!!note&&<Text style={ui.note}>{message(note)}</Text>}
    {selected&&<Card><View style={[ui.row,{justifyContent:'space-between'}]}><Text style={[ui.heading,{flex:1}]}>{nameOf(selected)}</Text><Pressable accessibilityRole="button" accessibilityLabel={tr("Закрыть карточку")} onPress={()=>setSelected(null)}><Text style={ui.heading}>×</Text></Pressable></View><Text style={ui.body}>{tr(selected.description)}</Text>{selected.coordinateApproximate&&<Text style={ui.note}>{tr("Метка приблизительная; проверьте адрес.")}</Text>}<Button title={tr("Подробнее")} onPress={()=>router.push({pathname:'/places/[id]',params:placeParams(selected)})}/><Button title={tr("Как добраться")} secondary onPress={()=>navigate(selected)}/><Button title={saved.data.favorites.some(p=>p.id===selected.id)?tr("♥ Удалить"):tr("♡ В избранное")} disabled={!saved.ready} secondary onPress={()=>saved.toggle(selected)}/></Card>}
    <Text style={ui.heading}>{isRoute?tr("Порядок посещения"):tr("Места")} ({visible.length})</Text>
    {isRoute&&route.length<ids.length&&<Text style={ui.note}>{tr("Некоторые точки пока не найдены в каталоге.")}</Text>}
    {visible.map((p,i)=><View key={p.id} style={[ui.row,{flexWrap:'nowrap'}]}><Button style={{flex:1}} title={`${isRoute?`${i+1}. `:''}${p.emoji} ${nameOf(p)}`} secondary onPress={()=>choose(p)}/>{isRoute&&<Button title={tr("Как добраться")} secondary onPress={()=>navigate(p)}/>}</View>)}
  </ScrollView>;
}
