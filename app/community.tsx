import {demoMode} from '@/lib/demo-api';
import {useLocalized} from '@/lib/localize';
import {useEffect,useState} from 'react';
import {Alert,Image,ScrollView,Text,TextInput,View} from 'react-native';
import {router,useLocalSearchParams} from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import {api} from '@/lib/api';
import {useSession} from '@/lib/session';
import {Button,Card,ui} from '@/lib/ui';
type Post={id:string;author:string;placeName:string;text:string;photo:boolean;mine:boolean;likes:number;liked:boolean;comments:{id:string;author:string;text:string;mine:boolean}[]};
function PostPhoto({id,token}:{id:string;token:string}){const {L}=useLocalized();const [uri,setUri]=useState('');useEffect(()=>{let active=true;api<{base64:string}>('/posts/'+id+'/photo?format=json',{token}).then(r=>{if(active)setUri('data:image/jpeg;base64,'+r.base64)}).catch(()=>{});return()=>{active=false;};},[id,token]);return uri?<Image style={{height:220,borderRadius:12}} resizeMode="contain" source={{uri}}/>:<Text style={ui.note}>{L("Фото загружается или недоступно.")}</Text>}
export default function Community(){
  const {L, message, english}=useLocalized();const {placeId,placeName}=useLocalSearchParams<{placeId?:string;placeName?:string}>();const {session}=useSession();const [text,setText]=useState(''),[photo,setPhoto]=useState<{uri:string;base64:string}|null>(null),[drafts,setDrafts]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[mutationError,setError]=useState(''),[editing,setEditing]=useState<string|null>(null),[editText,setEditText]=useState('');
 // Scope the response to the current account, place and refresh request.
 const token = session?.token;
 const [revision, setRevision] = useState(0);
 const [feed, setFeed] = useState<{key:string;posts:Post[];error:string}|null>(null);
 const feedKey = JSON.stringify([token, placeId, revision]);
 const currentFeed = feed?.key === feedKey ? feed : null;
 const posts = currentFeed?.posts ?? [];
 const loading = !!token && !currentFeed;
 const rawError = mutationError || currentFeed?.error || '';
 const error = demoMode && rawError.includes(' / ') ? rawError.split(' / ')[english ? 0 : 1] : message(rawError);
 useEffect(() => {
   if (!token) return;
   let active = true;
   api<Post[]>('/posts' + (placeId ? '?place=' + encodeURIComponent(placeId) : ''), {token})
     .then(posts => { if (active) setFeed({key:feedKey, posts, error:''}); })
     .catch(e => { if (active) setFeed({key:feedKey, posts:[], error:e instanceof Error ? e.message : 'Ошибка'}); });
   return () => { active = false; };
 }, [token, placeId, feedKey]);
 function load() {
   setError('');
   setRevision(previous => previous + 1);
 }
 async function pick(){try{const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,quality:0.55,base64:true,exif:false});if(!result.canceled){const asset=result.assets[0];if(!asset.base64||asset.base64.length>4_000_000){Alert.alert(L("Фото"),L("Выберите фото меньшего размера."));return;}setPhoto({uri:asset.uri,base64:asset.base64});}}catch(e){Alert.alert(L("Фото"),e instanceof Error?message(e.message):L("Не удалось выбрать фото"));}}
 async function mutate(path:string,method='POST',body?:unknown){if(!session||busy)return false;setBusy(true);try{await api(path,{method,body,token:session.token});load();return true;}catch(e){setError(e instanceof Error ? e.message : "Ошибка");return false;}finally{setBusy(false);}}
 return <ScrollView style={ui.screen} contentContainerStyle={ui.content}><Button title={L("← Назад")} secondary onPress={()=>router.back()}/><Text style={ui.title}>{L("Сообщество")}</Text>{placeName&&<Text style={ui.heading}>{L(placeName)}</Text>}<Text style={ui.note}>{demoMode?(english?"Demo feed, stored only in this browser. Use fictional names and place photos without people or personal data.":"Демонстрационная лента только в этом браузере. Используйте вымышленные имена и фотографии мест без людей и личных данных."):L("Закрытая тестовая лента на локальном сервере. Используйте вымышленные имена и фотографии мест без лиц, адресов и личных данных. Не публикуйте текущее местоположение.")}</Text>{!session?<Card><Text style={ui.body}>{L("Войдите в тестовый аккаунт, чтобы читать и публиковать.")}</Text><Button title={L("Войти")} onPress={()=>router.push('/auth/login')}/></Card>:<><Card><TextInput style={[ui.input,{minHeight:80}]} multiline value={text} onChangeText={setText} maxLength={1000} placeholder={L("Поделись впечатлением о месте")}/>{photo&&<><Image source={{uri:photo.uri}} style={{height:180,borderRadius:14}} resizeMode="contain"/><Button title={L("Убрать фото")} secondary onPress={()=>setPhoto(null)}/></>}<Button title={L("Выбрать фото")} secondary onPress={pick}/><Button title={L("Опубликовать")} disabled={busy||(!text.trim()&&!photo)} onPress={async()=>{if(await mutate('/posts','POST',{text,photo:photo?.base64,placeId,placeName})){setText('');setPhoto(null);}}}/></Card><Button title={L("Обновить ленту")} secondary onPress={load}/>{error?<Text style={ui.note}>{error}</Text>:null}{loading&&<Text style={ui.note}>{L("Загрузка…")}</Text>}{!loading&&!posts.length&&!error&&<Text style={ui.note}>{L("Пока нет публикаций.")}</Text>}{posts.map(p=><Card key={p.id}><Text style={ui.heading}>{p.author}</Text>{p.placeName&&<Text style={ui.note}>{L(p.placeName)}</Text>}{p.photo&&<PostPhoto id={p.id} token={session.token}/>}{editing===p.id?<><TextInput style={ui.input} value={editText} onChangeText={setEditText} maxLength={1000} multiline/><Button title={L("Сохранить изменения")} disabled={busy} onPress={async()=>{if(await mutate('/posts/'+p.id,'PATCH',{text:editText}))setEditing(null);}}/><Button title={L("Отмена")} secondary onPress={()=>setEditing(null)}/></>:<Text style={ui.body}>{p.text}</Text>}<View style={ui.row}><Button title={`${p.liked?'♥':'♡'} ${p.likes}`} secondary disabled={busy} onPress={()=>mutate('/posts/'+p.id+'/like')}/>{p.mine?<><Button title={L("Редактировать")} secondary disabled={busy} onPress={()=>{setEditing(p.id);setEditText(p.text);}}/><Button title={L("Удалить")} secondary disabled={busy} onPress={()=>mutate('/posts/'+p.id,'DELETE')}/></>:<Button title={L("Пожаловаться")} secondary disabled={busy} onPress={()=>mutate('/posts/'+p.id+'/report','POST',{})}/>}</View>{p.comments.map(c=><View key={c.id}><Text style={ui.body}>{c.author}: {c.text}</Text>{!c.mine&&<Button title={L("Пожаловаться на комментарий")} secondary disabled={busy} onPress={()=>mutate('/posts/'+p.id+'/report','POST',{commentId:c.id})}/>}</View>)}<TextInput style={ui.input} value={drafts[p.id]||''} onChangeText={v=>setDrafts(old=>({...old,[p.id]:v}))} placeholder={L("Комментарий")} maxLength={500}/><Button title={L("Отправить комментарий")} secondary disabled={busy||!drafts[p.id]?.trim()} onPress={async()=>{if(await mutate('/posts/'+p.id+'/comment','POST',{text:drafts[p.id]}))setDrafts(old=>({...old,[p.id]:''}));}}/></Card>)}</>}</ScrollView>;
}
