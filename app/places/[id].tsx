import {useLocalized} from '@/lib/localize';
import {useSaved} from '@/lib/saved';
import {initialPlaces,type Place} from '@/lib/places';
import {category as classify} from '@/lib/planner';
import {directions} from '@/lib/transport';
import {Button} from '@/lib/ui';

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  enrichPlace,
  PlaceEnrichment,
} from '../../lib/placeEnrichment';

type PlaceInfo = {
  name: string;
  category: string;
  icon: string;
  location: string;
  description: string;
  about: string;
};

function getParam(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function getIcon(category: string) {
  const value = category.toLowerCase();

  if (value.includes('музей') || value.includes('культур')) return '🏛️';
  if (value.includes('истор')) return '🏰';
  if (value.includes('парк')) return '🌳';
  if (value.includes('природ') || value.includes('площад')) return '🏔️';
  if (value.includes('кафе') || value.includes('ресторан')) return '☕';
  if (value.includes('театр')) return '🎭';
  if (value.includes('зоопарк')) return '🦁';

  return '📍';
}

export default function PlaceDetailsScreen() {
  const {english, L}=useLocalized();
  const params = useLocalSearchParams<{
    id?: string | string[];
    name?: string | string[];
    placeName?: string | string[];
    category?: string | string[];
    latitude?: string | string[];
    longitude?: string | string[];
    description?: string | string[];
    wikipedia?: string | string[];
  }>();

  const placeId = getParam(params.id);
  const saved=useSaved();
  const known=initialPlaces.find(p=>p.id===placeId)||saved.data.favorites.find(p=>p.id===placeId);

  const passedName =
    getParam(params.placeName) || getParam(params.name);

  const category =
    getParam(params.category) || L("Интересное место");

  const latitude = Number(getParam(params.latitude) || known?.latitude);
  const longitude = Number(getParam(params.longitude) || known?.longitude);

  const passedDescription = getParam(params.description);

  const labels:Record<string,string>={nature:L("Природа"),history:L("История"),culture:L("Культура"),cafe:L("Кафе"),hotel:L("Отель"),attraction:L("Достопримечательность")};
  const place:PlaceInfo|undefined = known ? {
    name:known.name, category:labels[classify(known)] || known.category, icon:known.emoji,
    location:known.address || L("Алматы, Казахстан"), description:known.description, about:known.description,
  } : passedName ? {name:passedName, category, icon:getIcon(category),location:L("Алматы, Казахстан"),description:passedDescription || L("Интересное место в Алматы"),about:''} : undefined;
  const wikipedia = known?.wikipedia || getParam(params.wikipedia);

  const [details, setDetails] =
    useState<PlaceEnrichment | null>(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState(false);

  const detailsName = place?.name;
  const detailsCategory = place?.category;
  const detailsDescription = known?.description || passedDescription || place?.description;
  const skipWiki = known?.source === 'local' && !known.wikipedia;

  useEffect(() => {
    let cancelled = false;

    async function loadDetails() {
      if (
        !detailsName ||
        !detailsCategory ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude === 0 ||
        longitude === 0
      ) {
        setLoading(false);
        return;
      }

      // Local cafes and hotels already have descriptions; avoid unrelated Wiki photos.
      if (skipWiki) { setDetails(null); setLoading(false); return; }
      setLoading(true);
      setError(false);
      setDetails(null);

      try {
        const result = await enrichPlace({
          id: placeId || detailsName,
          name: detailsName,
          category: detailsCategory,
          latitude,
          longitude,
          description: detailsDescription || '',
          wikipedia,
        });

        if (!cancelled) {
          setDetails(result);
        }
      } catch (error) {
        console.log('Ошибка загрузки информации о месте:', error);

        if (!cancelled) {
          setError(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDetails();

    return () => {
      cancelled = true;
    };
  }, [
    placeId,
    detailsName,
    detailsCategory,
    latitude,
    longitude,
    wikipedia,
    detailsDescription,
    skipWiki,
  ]);

  function openMap() {
    if (!placeId) return;

    router.push({
      pathname: '/(tabs)/map',
      params: { placeId, routeIds:"", routeData: target ? JSON.stringify([target]) : "", filter:"all" },
    });
  }

  async function openArticle() {
    const url = details?.articleUrl;

    if (!url) return;

    try {
      await Linking.openURL(url);
    } catch (error) {
      console.log('Не удалось открыть статью:', error);
    }
  }

  if (!place) {
    return (
      <View style={styles.emptyScreen}>
        <Text style={styles.title}>{L("Место не найдено")}</Text>

        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>{L("← Вернуться назад")}</Text>
        </Pressable>
      </View>
    );
  }

  const target:Place|null=known || (placeId&&Number.isFinite(latitude)&&Number.isFinite(longitude)&&latitude!==0&&longitude!==0?{id:placeId,name:place.name,category:place.category,description:place.description,latitude,longitude,emoji:place.icon,source:"osm",wikipedia,availableForAI:true}:null);
  const image = details?.image;

  const description =
    known?.description || details?.description ||
    place.about ||
    place.description;

  const articleUrl = details?.articleUrl;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Pressable
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <Text style={styles.backText}>{L("← Назад")}</Text>
      </Pressable>

      <View style={styles.hero}>
        {image ? (
          <Image
            source={{ uri: image }}
            style={styles.heroImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.noImage}>
            <Text style={styles.heroIcon}>{place.icon}</Text>

            <Text style={styles.noImageText}>
              {loading
                ? L("Загружаем информацию...")
                : L("Фотографии путешественников появятся здесь")}
            </Text>
          </View>
        )}

        <View style={styles.heroLabelBox}>
          <Text style={styles.heroLabel}>
            ZHAILAU · ALMATY
          </Text>
        </View>
      </View>

      <Text style={styles.category}>{L(place.category)}</Text>

      <Text style={styles.title}>{L(place.name)}</Text>

      <Text style={styles.location}>
        📍 {L(place.location)}
      </Text>

      <Pressable
        style={styles.mapButton}
        onPress={openMap}
      >
        <Text style={styles.mapButtonText}>{L("◎ Найти на карте Zhailau")}</Text>
      </Pressable>

      {target&&<View style={{gap:8,marginBottom:12}}><Button title={saved.data.favorites.some(p=>p.id===target.id)?L("♥ Удалить из избранного"):L("♡ В избранное")} disabled={!saved.ready} onPress={()=>saved.toggle(target)}/><Button secondary title={L("Пеший маршрут")} onPress={()=>directions(target,"walk")}/><Button secondary title={L("Общественный транспорт")} onPress={()=>directions(target,"bus")}/><Button secondary title={L("Открыть сервис такси")} onPress={()=>directions(target,"taxi")}/></View>}
      <View style={styles.infoCard}>
        <Text style={styles.heading}>{L("О месте")}</Text>

        {loading && !known?.description ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color="#68765A" />

            <Text style={styles.loadingText}>{L("Загружаем информацию...")}</Text>
          </View>
        ) : (
          <Text style={styles.body}>{english && /[А-Яа-яЁё]/.test(L(description)) ? "Additional description is available in Russian. Switch language to read it." : L(description)}</Text>
        )}

        {error && (
          <Text style={styles.note}>{L("Не удалось загрузить дополнительные сведения. Основная информация о месте остаётся доступной.")}</Text>
        )}
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.heading}>{L("Интересное о месте")}</Text>

        <Text style={styles.body}>
          {english && /[А-Яа-яЁё]/.test(L(known?.facts || details?.facts || "")) ? "Additional facts are available in Russian. Switch language to read them." : L(known?.facts || details?.facts || "Проверенные дополнительные сведения пока отсутствуют.")}
        </Text>

        {known?.estimatedCost !== undefined && <Text style={styles.note}>{L("Ориентир для планирования: ~")}{known.estimatedCost.toLocaleString()} ₸ {known.category==='hotel'?L("за ночь"):L("на человека")}{L(". Это не актуальная цена; уточняйте перед визитом.")}</Text>}
        {known?.coordinateApproximate && <Text style={styles.note}>{L("Метка приблизительная. Проверьте адрес и точку входа перед поездкой.")}</Text>}
        {known?.sourceUrl && <Pressable style={styles.articleButton} onPress={()=>Linking.openURL(known.sourceUrl!).catch(()=>{})}><Text style={styles.articleTitle}>{L("Источник / справочная информация ↗")}</Text></Pressable>}
        {articleUrl ? (
          <Pressable
            style={styles.articleButton}
            onPress={openArticle}
          >
            <Text style={styles.articleIcon}>📖</Text>

            <View style={styles.articleTextBox}>
              <Text style={styles.articleTitle}>
                {english ? L("Подробнее о месте") : (details?.articleTitle || L("Подробнее о месте"))}
              </Text>

              <Text style={styles.articleSubtitle}>{L("Читать в Wikipedia")}</Text>
            </View>

            <Text style={styles.articleArrow}>↗</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.communityCard}>
        <Text style={styles.communityTitle}>{L("Опыт путешественников")}</Text>

        <Text style={styles.body}>{L("В тестовом сообществе можно делиться фотографиями, впечатлениями и полезными советами об этом месте.")}</Text>

        <Button title={L("Фото и комментарии")} onPress={()=>router.push({pathname:'/community',params:{placeId:placeId||'',placeName:place.name}})}/>
      </View>

      <Text style={styles.footer}>
        Zhailau · Discover Kazakhstan
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7F5EC',
  },
  emptyScreen: {
    flex: 1,
    backgroundColor: '#F7F5EC',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },
  content: {
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
    padding: 22,
    paddingTop: 55,
    paddingBottom: 40,
  },
  backButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#E9EBDD',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 14,
    marginBottom: 22,
  },
  backText: {
    color: '#46543C',
    fontSize: 15,
    fontWeight: '600',
  },
  hero: {
    height: 240,
    backgroundColor: '#E9EBDD',
    borderRadius: 24,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 25,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  noImage: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  heroIcon: {
    fontSize: 85,
  },
  noImageText: {
    color: '#68765A',
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
  },
  heroLabelBox: {
    position: 'absolute',
    bottom: 14,
    backgroundColor: 'rgba(247,245,236,0.92)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 12,
  },
  heroLabel: {
    color: '#68765A',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },
  category: {
    color: '#9A7959',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  title: {
    color: '#35432F',
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: 8,
  },
  location: {
    color: '#68765A',
    fontSize: 14,
    marginTop: 12,
  },
  mapButton: {
    backgroundColor: '#68765A',
    padding: 16,
    borderRadius: 15,
    alignItems: 'center',
    marginTop: 22,
  },
  mapButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    marginTop: 20,
  },
  heading: {
    color: '#35432F',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  body: {
    color: '#777A63',
    fontSize: 15,
    lineHeight: 24,
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#777A63',
    fontSize: 14,
    flex: 1,
  },
  note: {
    color: '#9A7959',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 12,
  },
  articleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F0E6',
    borderRadius: 15,
    padding: 15,
    marginTop: 18,
  },
  articleIcon: {
    fontSize: 25,
    marginRight: 12,
  },
  articleTextBox: {
    flex: 1,
  },
  articleTitle: {
    color: '#35432F',
    fontSize: 14,
    fontWeight: '700',
  },
  articleSubtitle: {
    color: '#68765A',
    fontSize: 12,
    marginTop: 5,
  },
  articleArrow: {
    color: '#68765A',
    fontSize: 22,
  },
  communityCard: {
    backgroundColor: '#E9EBDD',
    borderRadius: 20,
    padding: 22,
    marginTop: 20,
  },
  communityTitle: {
    color: '#35432F',
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  communityPlaceholder: {
    alignItems: 'center',
    backgroundColor: '#F7F5EC',
    borderRadius: 16,
    padding: 22,
    marginTop: 18,
  },
  communityEmoji: {
    fontSize: 35,
    marginBottom: 10,
  },
  communityPlaceholderTitle: {
    color: '#35432F',
    fontSize: 15,
    fontWeight: '700',
  },
  communityPlaceholderText: {
    color: '#777A63',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
  },
  addButton: {
    backgroundColor: '#68765A',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 15,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  communityHint: {
    color: '#777A63',
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 12,
  },
  footer: {
    color: '#999989',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 35,
  },
});
