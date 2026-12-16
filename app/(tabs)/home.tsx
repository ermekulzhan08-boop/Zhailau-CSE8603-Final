import {useLocalized , matchesPlace} from '@/lib/localize';

import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {initialPlaces} from '@/lib/places';
import {placeParams} from '@/lib/catalog';
import {category as classify} from '@/lib/planner';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

const categories = [
  { name: 'Природа', icon: '🏔️' },
  { name: 'История', icon: '🏛️' },
  { name: 'Кафе', icon: '☕' },
  { name: 'Культура', icon: '🎨' },
  { name: 'Отели', icon: '🏨' },
  { name: 'Другое', icon: '📍' },
];

const labels: Record<string,string> = {nature:'Природа',history:'История',culture:'Культура',cafe:'Кафе',hotel:'Отели',attraction:'Другое'};
const places = initialPlaces.map(p=>({...p, label:labels[classify(p)] || 'Другое'}));

export default function HomeScreen() {
  const {L, nameOf}=useLocalized();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filteredPlaces = places.filter((place) => {
    const matchesSearch = matchesPlace(place, search);

    const matchesCategory =
      selectedCategory === null || place.label === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
    >
      <StatusBar style="dark" />

      <View style={[styles.container, isDesktop && styles.desktopContainer]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{L("Добро пожаловать!")}</Text>
            <Text style={styles.logo}>Zhailau</Text>
            <Text style={styles.subtitle}>{L("Открывай места. Создавай истории.")}</Text>
          </View>
          <Pressable onPress={()=>router.push('/(tabs)/explore')}><Text style={styles.avatar}>🌿</Text></Pressable>
        </View>

        <View style={styles.search}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={L("Куда отправимся сегодня?")}
            placeholderTextColor="#8B8B7C"
            style={styles.input}
          />
        </View>

        <Pressable
          style={styles.aiCard}
          onPress={() => router.push('/planner')}
        >
          <Text style={styles.aiLabel}>{L("ТВОЙ AI-ПУТЕВОДИТЕЛЬ")}</Text>
          <Text style={styles.aiTitle}>{L("Куда отправимся?")}</Text>
          <Text style={styles.aiDescription}>{L("Подберём путешествие по твоему бюджету и интересам.")}</Text>
          <View style={styles.aiButton}>
            <Text style={styles.aiButtonText}>{L("Создать маршрут  →")}</Text>
          </View>
          <Text style={styles.mountain}>🏔️</Text>
        </Pressable>

        <Text style={styles.sectionTitle}>{L("Исследуй по интересам")}</Text>

        <View style={styles.categories}>
          {categories.map((item) => {
            const isSelected = selectedCategory === item.name;

            return (
              <Pressable
                key={item.name}
                onPress={() =>
                  setSelectedCategory(isSelected ? null : item.name)
                }
                style={[
                  styles.category,
                  isSelected && styles.categorySelected,
                ]}
              >
                <Text style={styles.categoryText}>
                  {item.icon} {L(item.name)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.placesHeader}>
          <View>
            <Text style={styles.sectionTitle}>{L("Открывай Алматы")}</Text>
            <Text style={styles.description}>
              {filteredPlaces.length}{" "}{L("мест · локальный каталог")}</Text>
          </View>

          {selectedCategory !== null && (
            <Pressable onPress={() => setSelectedCategory(null)}>
              <Text style={styles.resetText}>{L("Сбросить")}</Text>
            </Pressable>
          )}
        </View>

        <View style={[styles.placesGrid, isDesktop && styles.desktopGrid]}>
          {filteredPlaces.map((place) => (
            <Pressable
              key={place.id}
              style={[styles.placeCard, isDesktop && styles.desktopCard]}
              onPress={() => router.push({pathname:'/places/[id]',params:placeParams(place)})}
            >
              <View style={styles.placeImage}>
                <Text style={styles.placeIcon}>{place.emoji}</Text>
              </View>

              <View style={styles.placeInfo}>
                <Text style={styles.placeCategory}>{L(place.label)}</Text>
                <Text style={styles.placeName}>{nameOf(place)}</Text>
                <Text style={styles.placeDescription} numberOfLines={3}>
                  {L(place.description)}
                </Text>
                <Text style={styles.placeLocation}>📍 {L(place.address || 'Алматы')}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        {filteredPlaces.length === 0 && (
          <Text style={styles.emptyText}>{L("Ничего не найдено. Попробуй другой запрос.")}</Text>
        )}

        <Text style={styles.footer}>Zhailau · Discover Kazakhstan</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7F5EC',
  },
  content: {
    paddingHorizontal: 22,
    paddingTop: 55,
    paddingBottom: 40,
    flexGrow: 1,
  },
  container: {
    width: '100%',
    alignSelf: 'center',
  },
  desktopContainer: {
    maxWidth: 1180,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  greeting: {
    fontSize: 15,
    color: '#777A63',
  },
  logo: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#46543C',
    marginTop: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#777A63',
    marginTop: 5,
  },
  avatar: {
    fontSize: 34,
  },
  search: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  searchIcon: {
    fontSize: 25,
    color: '#657052',
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#33382D',
  },
  aiCard: {
    backgroundColor: '#68765A',
    borderRadius: 26,
    padding: 24,
    marginBottom: 36,
    overflow: 'hidden',
  },
  aiLabel: {
    color: '#E5E8D9',
    fontSize: 11,
    letterSpacing: 3,
  },
  aiTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 18,
  },
  aiDescription: {
    color: '#F0F0E7',
    fontSize: 15,
    lineHeight: 23,
    marginTop: 10,
    maxWidth: 320,
  },
  aiButton: {
    backgroundColor: '#F7F5EC',
    borderRadius: 14,
    padding: 15,
    alignSelf: 'flex-start',
    marginTop: 22,
  },
  aiButtonText: {
    color: '#46543C',
    fontWeight: '600',
    fontSize: 14,
  },
  mountain: {
    position: 'absolute',
    right: 15,
    bottom: 12,
    fontSize: 65,
    opacity: 0.8,
  },
  sectionTitle: {
    color: '#343D2E',
    fontSize: 23,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 36,
  },
  category: {
    backgroundColor: '#E9EBDD',
    paddingVertical: 14,
    paddingHorizontal: 17,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categorySelected: {
    backgroundColor: '#D5DDC9',
    borderColor: '#68765A',
  },
  categoryText: {
    color: '#4B5940',
    fontSize: 14,
    fontWeight: '500',
  },
  placesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  description: {
    color: '#777A63',
    fontSize: 14,
  },
  resetText: {
    color: '#68765A',
    fontWeight: '600',
  },
  placesGrid: {
    gap: 16,
  },
  desktopGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  placeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EAE9DF',
  },
  desktopCard: {
    width: '48%',
  },
  placeImage: {
    height: 135,
    backgroundColor: '#E9EBDD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeIcon: {
    fontSize: 65,
  },
  placeInfo: {
    padding: 17,
  },
  placeCategory: {
    color: '#9A7959',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  placeName: {
    color: '#35432F',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 6,
  },
  placeDescription: {
    color: '#777A63',
    fontSize: 13,
    marginTop: 6,
  },
  placeLocation: {
    color: '#68765A',
    fontSize: 12,
    marginTop: 12,
  },
  emptyText: {
    color: '#777A63',
    textAlign: 'center',
    padding: 25,
  },
  footer: {
    color: '#999989',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 35,
  },
});
