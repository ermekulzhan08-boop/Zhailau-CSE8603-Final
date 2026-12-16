import {demoMode} from '@/lib/demo-api';
import {useLocalized} from '@/lib/localize';
import {useSession} from '@/lib/session';

import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    useWindowDimensions,
    View,
} from 'react-native';

export default function RegisterScreen() {
  const {L, message, english}=useLocalized();
  const [error,setError]=useState('');
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1000;

  const [name, setName] = useState('');
  const {register}=useSession();
  const [busy,setBusy]=useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function handleRegister() {
    setError('');
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError(L("Заполните все поля."));
      return;
    }

    if (!email.includes('@') || !email.includes('.')) {
      setError(L("Введите корректный адрес электронной почты."));
      return;
    }

    if (password.length < 8) {
      setError(L("Используйте минимум 8 символов."));
      return;
    }

    if(busy)return;
    setBusy(true);
    try {await register(name,email,password);router.replace('/(tabs)/home');}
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
            <Text style={styles.title}>{L("Начни путешествие.")}</Text>
            <Text style={styles.description}>{L("Создай аккаунт и сохрани любимые места и маршруты в одном месте.")}</Text>
            <Text style={styles.mountain}>🏔️</Text>
          </View>

          <View style={[styles.form, isDesktop && styles.desktopColumn]}>
            <Text style={styles.formTitle}>{L("Создать аккаунт")}</Text>
            <Text style={styles.formSubtitle}>{demoMode ? (english ? "Demo only: use a fictional nickname, name@example.test and a test password. Saved in this browser only." : "Демо: используйте вымышленный никнейм, name@example.test и тестовый пароль. Данные только в этом браузере.") : L("Тестовый аккаунт · используйте вымышленные данные")}</Text>

            <Text style={styles.label}>{L("Никнейм (вымышленный)")}</Text>
            <TextInput
              style={styles.input}
              placeholder={L("Введите никнейм")}
              placeholderTextColor="#999989"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />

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
              placeholder={L("Минимум 8 символов")}
              placeholderTextColor="#999989"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <Pressable style={styles.button} disabled={busy} onPress={handleRegister}>
              <Text style={styles.buttonText}>{busy ? L("Создаём аккаунт...") : L("Создать аккаунт")}</Text>
            </Pressable>
            {!!error && <Text accessibilityRole="alert" style={{color:'#9A4433',marginTop:12}}>{error}</Text>}

            <View style={styles.loginRow}>
              <Text style={styles.loginText}>{L("Уже есть аккаунт?")}</Text>
              <Pressable onPress={() => router.push('/auth/login')}>
                <Text style={styles.loginLink}>{L("Войти")}</Text>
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
  button: {
    backgroundColor: '#657653',
    padding: 17,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 28,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 22,
  },
  loginText: {
    color: '#88897D',
    fontSize: 13,
  },
  loginLink: {
    color: '#657653',
    fontSize: 13,
    fontWeight: '700',
  },
});
