import {useLocalized} from '@/lib/localize';
import {router} from 'expo-router';
import {Button,Card,ui} from '@/lib/ui';
import {useSession} from '@/lib/session';
import {useSaved} from '@/lib/saved';
import {placeParams} from '@/lib/catalog';
import {showPlan} from '@/lib/navigation';

import { useAppTranslation, type AppLanguage, changeAppLanguage } from '@/i18n';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  Alert,
  StyleSheet,
  Text,
  View,
} from 'react-native';


export default function ExploreScreen() {

  const {session,logout}=useSession();
  const saved=useSaved();
  const { t, language: currentLanguage } = useAppTranslation();
  const {L, nameOf,message}=useLocalized();


  const selectLanguage = async (language: AppLanguage) => {
    await changeAppLanguage(language);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={[styles.content,{flexGrow:1,paddingBottom:30}]}>
        <Text style={styles.subtitle}>ZHAILAU</Text>

        <Text style={styles.title}>{L("Профиль")}</Text>

        <Text style={styles.description}>
          {currentLanguage === 'ru'
            ? 'Настрой приложение под себя'
            : 'Customize your app experience'}
        </Text>

        <Card><Text style={ui.heading}>{session?session.user.name:L("Гость")}</Text><Text style={ui.note}>{session?L("Выполнен вход в тестовый аккаунт"):L("Избранное и планы гостя сохраняются на этом устройстве.")}</Text>{session?<Button title={L("Выйти")} secondary onPress={async()=>{try{await logout();router.replace('/auth/welcome');}catch{Alert.alert(L("Ошибка"),L("Не удалось завершить сессию."));}}}/>:<><Button title={L("Войти")} onPress={()=>router.push('/auth/login')}/><Button title={L("Регистрация")} secondary onPress={()=>router.push('/auth/register')}/></>}</Card>
        <View style={{height:12}}/><Card><Text style={ui.heading}>{L("♥ Избранное")}</Text>{saved.error?<><Text style={ui.note}>{message(saved.error)}</Text><Button title={L("Повторить")} secondary onPress={saved.retry}/></>:!saved.ready&&session?<Text style={ui.note}>{L("Загрузка…")}</Text>:null}{saved.ready&&!saved.data.favorites.length&&<Text style={ui.note}>{L("Пока ничего не сохранено")}</Text>}{saved.data.favorites.map(p=><View key={p.id} style={ui.row}><Button title={p.emoji+' '+nameOf(p)} secondary onPress={()=>router.push({pathname:'/places/[id]',params:placeParams(p)})}/><Button title={L("Удалить")} secondary disabled={!saved.ready} onPress={()=>saved.toggle(p)}/></View>)}</Card>
        <View style={{height:12}}/><Card><Text style={ui.heading}>{L("Сохранённые планы")}</Text>{saved.ready&&!saved.data.plans.length&&<Text style={ui.note}>{L("Пока нет планов")}</Text>}{saved.data.plans.map(p=><View key={p.id} style={{gap:6}}><Text style={ui.body}>{p.request==='Прогулка по Алматы'?L(p.request):p.request} · {p.total} ₸</Text><Text style={ui.note}>{p.stops.map(s=>nameOf(s.place)).join(' → ')}</Text><View style={ui.row}><Button title={L("На карте")} secondary onPress={()=>showPlan(p)}/><Button title={L("Удалить")} secondary disabled={!saved.ready} onPress={()=>saved.removePlan(p.id)}/></View></View>)}<Button title={L("Создать план")} onPress={()=>router.push('/planner')}/></Card>
        <View style={{height:12}}/><Button title={L("Сообщество")} onPress={()=>router.push('/community')}/><View style={{height:12}}/>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {t('common.language')}
          </Text>

          <Text style={styles.hint}>
            {currentLanguage === 'ru'
              ? 'Выбери язык приложения'
              : 'Choose your app language'}
          </Text>

          <Pressable
            style={[
              styles.languageOption,
              currentLanguage === 'ru' && styles.selectedOption,
            ]}
            accessibilityRole="radio"
            accessibilityState={{checked: currentLanguage === 'ru'}}
            onPress={() => selectLanguage('ru')}
          >
            <View style={styles.languageInfo}>
              <Text style={styles.flag}>🇷🇺</Text>
              <Text style={styles.languageName}>
                Русский
              </Text>
            </View>

            <Text style={styles.radio}>
              {currentLanguage === 'ru' ? '●' : '○'}
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.languageOption,
              currentLanguage === 'en' && styles.selectedOption,
            ]}
            accessibilityRole="radio"
            accessibilityState={{checked: currentLanguage === 'en'}}
            onPress={() => selectLanguage('en')}
          >
            <View style={styles.languageInfo}>
              <Text style={styles.flag}>🇬🇧</Text>
              <Text style={styles.languageName}>
                English
              </Text>
            </View>

            <Text style={styles.radio}>
              {currentLanguage === 'en' ? '●' : '○'}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.footer}>
          Zhailau · Discover Almaty
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F4EA',
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 35,
  },
  subtitle: {
    color: '#8A9065',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 3,
  },
  title: {
    color: '#333D2D',
    fontSize: 32,
    fontWeight: '700',
    marginTop: 12,
  },
  description: {
    color: '#858578',
    fontSize: 15,
    marginTop: 8,
    marginBottom: 30,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: '#EAE7DC',
  },
  sectionTitle: {
    color: '#333D2D',
    fontSize: 20,
    fontWeight: '700',
  },
  hint: {
    color: '#858578',
    fontSize: 14,
    marginTop: 7,
    marginBottom: 20,
  },
  languageOption: {
    minHeight: 62,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EAE7DC',
    paddingHorizontal: 15,
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedOption: {
    backgroundColor: '#F0F1E7',
    borderColor: '#89936A',
  },
  languageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  flag: {
    fontSize: 24,
  },
  languageName: {
    color: '#333D2D',
    fontSize: 16,
    fontWeight: '600',
  },
  radio: {
    color: '#89936A',
    fontSize: 22,
  },
  footer: {
    color: '#A09F91',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 35,
  },
});
