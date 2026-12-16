
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppTranslation, type AppLanguage, changeAppLanguage } from '@/i18n';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';


export default function WelcomeScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1000;

  const { language: currentLanguage } = useAppTranslation();

  const selectLanguage = async (language: AppLanguage) => {
    await changeAppLanguage(language);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scroll}>
      <StatusBar style="dark" />

      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.logo}>
            <Text style={styles.logoIcon}>⌁</Text>
            <Text style={styles.logoText}>Zhailau</Text>
          </View>

          <View style={styles.languageSwitch}>
            <Pressable
              style={[
                styles.languageButton,
                currentLanguage === 'ru' && styles.activeLanguage,
              ]}
              onPress={() => selectLanguage('ru')}
            >
              <Text style={[
                styles.languageText,
                currentLanguage === 'ru' && styles.activeLanguageText,
              ]}>
                RU
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.languageButton,
                currentLanguage === 'en' && styles.activeLanguage,
              ]}
              onPress={() => selectLanguage('en')}
            >
              <Text style={[
                styles.languageText,
                currentLanguage === 'en' && styles.activeLanguageText,
              ]}>
                EN
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.content, isDesktop && styles.desktopContent]}>
          <View style={[styles.textBlock, isDesktop && styles.desktopColumn]}>
            <Text style={styles.eyebrow}>
              {currentLanguage === 'ru'
                ? 'ОТКРЫВАЙ • ИССЛЕДУЙ • ПУТЕШЕСТВУЙ'
                : 'DISCOVER • EXPLORE • TRAVEL'}
            </Text>

            <Text style={[styles.title, !isDesktop && styles.mobileTitle, width < 380 && styles.compactTitle]}>
              {currentLanguage === 'ru' ? (
                <>
                  Твоё следующее{'\n'}приключение{'\n'}
                  <Text style={styles.titleAccent}>начинается здесь.</Text>
                </>
              ) : (
                <>
                  Your next{'\n'}adventure{'\n'}
                  <Text style={styles.titleAccent}>starts here.</Text>
                </>
              )}
            </Text>

            <Text style={styles.description}>
              {currentLanguage === 'ru'
                ? 'Открывай красивые места, создавай собственные маршруты и исследуй мир в своём ритме.'
                : 'Discover beautiful places, create your own routes and explore the world at your own pace.'}
            </Text>

            <Pressable
              style={styles.primaryButton}
              onPress={() => router.push('/auth/register')}
            >
              <Text style={styles.primaryButtonText}>
                {currentLanguage === 'ru'
                  ? 'Создать аккаунт'
                  : 'Create account'}
              </Text>
            </Pressable>

            <Pressable
              style={styles.secondaryButton}
              onPress={() => router.push('/auth/login')}
            >
              <Text style={styles.secondaryButtonText}>
                {currentLanguage === 'ru'
                  ? 'У меня уже есть аккаунт'
                  : 'I already have an account'}
              </Text>
            </Pressable>

            <Pressable onPress={() => router.replace('/(tabs)/home')}>
              <Text style={styles.guestText}>
                {currentLanguage === 'ru'
                  ? 'Продолжить как гость'
                  : 'Continue as a guest'}
              </Text>
            </Pressable>
          </View>

          <View style={[styles.visual, isDesktop && styles.desktopColumn, isDesktop && styles.desktopVisual]}>
            <Text style={styles.mountain}>🏔️</Text>

            <Text style={styles.visualTitle}>
              {currentLanguage === 'ru'
                ? 'Найди свой путь.'
                : 'Find your own way.'}
            </Text>

            <Text style={styles.visualSubtitle}>
              {currentLanguage === 'ru'
                ? 'Маленькие путешествия. Большие воспоминания.'
                : 'Little journeys. Big memories.'}
            </Text>
          </View>
        </View>

        <Text style={styles.footer}>
          {currentLanguage === 'ru'
            ? 'СОЗДАНО ДЛЯ ЛЮБОЗНАТЕЛЬНЫХ ПУТЕШЕСТВЕННИКОВ'
            : 'MADE FOR CURIOUS TRAVELERS'}
        </Text>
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
    paddingHorizontal: 28,
    paddingTop: 35,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoIcon: {
    fontSize: 35,
    color: '#657653',
  },
  logoText: {
    fontSize: 27,
    fontWeight: '700',
    color: '#38452F',
    letterSpacing: 1,
  },
  languageSwitch: {
    flexDirection: 'row',
    backgroundColor: '#E9EBDD',
    padding: 4,
    borderRadius: 12,
    gap: 4,
  },
  languageButton: {
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 9,
  },
  activeLanguage: {
    backgroundColor: '#657653',
  },
  languageText: {
    color: '#657653',
    fontWeight: '700',
    fontSize: 12,
  },
  activeLanguageText: {
    color: '#FFFFFF',
  },
  content: {
    flexGrow: 1,
    flexShrink: 0,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 35,
    paddingVertical: 45,
  },
  desktopContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 70,
  },
  textBlock: {
    flexShrink: 0,
    width: '100%',
    maxWidth: 520,
  },
  eyebrow: {
    color: '#A36F4E',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 22,
  },
  title: {
    color: '#35432F',
    fontSize: 48,
    lineHeight: 55,
    fontWeight: '700',
  },
  mobileTitle: { fontSize: 36, lineHeight: 43 },
  compactTitle: { fontSize: 30, lineHeight: 37 },
  titleAccent: {
    color: '#9A7959',
    fontStyle: 'italic',
  },
  description: {
    color: '#77796D',
    fontSize: 16,
    lineHeight: 25,
    marginTop: 20,
    marginBottom: 30,
  },
  primaryButton: {
    backgroundColor: '#657653',
    paddingVertical: 17,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#A9B19B',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  secondaryButtonText: {
    color: '#46543B',
    fontSize: 14,
    fontWeight: '600',
  },
  guestText: {
    color: '#858575',
    textAlign: 'center',
    marginTop: 20,
    fontSize: 13,
  },
  visual: {
    flexShrink: 0,
    minHeight: 300,
    maxWidth: 500,
    width: '100%',
    backgroundColor: '#E6E9DA',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },
  desktopVisual: { minHeight: 380 },
  mountain: {
    fontSize: 110,
  },
  visualTitle: {
    color: '#43513A',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 15,
  },
  visualSubtitle: {
    color: '#7C806F',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  footer: {
    color: '#999989',
    fontSize: 10,
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 20,
  },
});
