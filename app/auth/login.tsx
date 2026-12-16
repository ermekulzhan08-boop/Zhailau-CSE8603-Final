import {demoMode} from '@/lib/demo-api';
import {useLocalized} from '@/lib/localize';
import {useSession} from '@/lib/session';

import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    useWindowDimensions,
    View,
} from 'react-native';

export default function LoginScreen() {
  const {L, message, english}=useLocalized();
  const [error,setError]=useState('');
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1000;

  const {login}=useSession();
  const [busy,setBusy]=useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function handleLogin() {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError(L("Введите почту и пароль."));
      return;
    }

    if(busy)return;
    setBusy(true);
    try {await login(email,password);router.replace('/(tabs)/home');}
    catch(e){setError(e instanceof Error?(demoMode&&e.message.includes(" / ")?e.message.split(" / ")[english?0:1]:message(e.message)):L("Ошибка"));}
    finally{setBusy(false);}
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={styles.screen} contentContainerStyle={styles.scroll}>
      <StatusBar style="dark" />

      <View style={styles.container}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>{L("← Назад")}</Text>
        </Pressable>

        <View style={[styles.content, isDesktop && styles.desktopContent]}>
          <View style={[styles.intro, isDesktop && styles.desktopColumn]}>
            <Text style={styles.logo}>Zhailau</Text>
            <Text style={styles.title}>{L("С возвращением.")}</Text>
            <Text style={styles.description}>{L("Следующее приключение ждёт тебя. Войди и продолжай исследовать.")}</Text>
            <Text style={styles.mountain}>🏔️</Text>
          </View>

          <View style={[styles.form, isDesktop && styles.desktopColumn]}>
            <Text style={styles.formTitle}>{L("Войти")}</Text>
            <Text style={styles.formSubtitle}>{demoMode ? (english ? "Demo only: use a fictional nickname, name@example.test and a test password. Saved in this browser only." : "Демо: используйте вымышленный никнейм, name@example.test и тестовый пароль. Данные только в этом браузере.") : L("Тестовый аккаунт · используйте вымышленные данные")}</Text>

            <Text style={styles.label}>{L("Электронная почта")}</Text>
            <TextInput
              style={styles.input}
              placeholder={demoMode?"traveler@example.test":"example@email.com"}
              placeholderTextColor="#999989"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={styles.label}>{L("Пароль")}</Text>
            <TextInput
              style={styles.input}
              placeholder={L("Введите пароль")}
              placeholderTextColor="#999989"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <Pressable
              onPress={() =>
                Alert.alert(
                  L("Восстановление пароля"),
                  L("В тестовой версии восстановление по почте не настроено. Используйте тестовый аккаунт.")
                )
              }
            >
              <Text style={styles.forgot}>{L("Забыли пароль?")}</Text>
            </Pressable>

            <Pressable style={styles.button} disabled={busy} onPress={handleLogin}>
              <Text style={styles.buttonText}>{busy ? L("Выполняется вход...") : L("Войти")}</Text>
            </Pressable>
            {!!error && <Text accessibilityRole="alert" style={{color:'#9A4433',marginTop:12}}>{error}</Text>}

            <View style={styles.registerRow}>
              <Text style={styles.registerText}>{L("Впервые в Zhailau?")}</Text>
              <Pressable onPress={() => router.push('/auth/register')}>
                <Text style={styles.registerLink}>{L("Создать аккаунт")}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F7F5EC' },
  desktopColumn: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 },
  scroll: {
    flexGrow: 1,
    backgroundColor: '#F7F5EC',
  },
  container: {
    flexGrow: 1,
    flexShrink: 0,
    width: '100%',
    maxWidth: 1250,
    alignSelf: 'center',
    padding: 28,
  },
  back: {
    color: '#657653',
    fontSize: 15,
    marginBottom: 25,
  },
  content: {
    flexGrow: 1,
    flexShrink: 0,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 35,
    paddingVertical: 25,
  },
  desktopContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 70,
  },
  intro: {
    flexShrink: 0,
    width: '100%',
    maxWidth: 480,
  },
  logo: {
    color: '#657653',
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 35,
  },
  title: {
    color: '#35432F',
    fontSize: 38,
    fontWeight: '700',
  },
  description: {
    color: '#77796D',
    fontSize: 16,
    lineHeight: 25,
    marginTop: 15,
  },
  mountain: {
    fontSize: 95,
    marginTop: 25,
  },
  form: {
    flexShrink: 0,
    width: '100%',
    maxWidth: 470,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    padding: 28,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E8E7DC',
  },
  formTitle: {
    color: '#35432F',
    fontSize: 27,
    fontWeight: '700',
  },
  formSubtitle: {
    color: '#88897D',
    fontSize: 14,
    marginTop: 8,
    marginBottom: 25,
  },
  label: {
    color: '#46543B',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 14,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#DADDD0',
    borderRadius: 11,
    paddingHorizontal: 14,
    color: '#35432F',
    backgroundColor: '#FAFAF6',
    fontSize: 14,
  },
  forgot: {
    color: '#657653',
    textAlign: 'right',
    fontSize: 13,
    marginTop: 14,
  },
  button: {
    backgroundColor: '#657653',
    padding: 17,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 25,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 22,
  },
  registerText: {
    color: '#88897D',
    fontSize: 13,
  },
  registerLink: {
    color: '#657653',
    fontSize: 13,
    fontWeight: '700',
  },
});
