import {useLocalized , matchesPlace} from '@/lib/localize';

import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView, { Marker, Polyline, type Region } from 'react-native-maps';
import {cachedCatalog,refreshCatalog} from '@/lib/catalog';
import {useSaved} from '@/lib/saved';

import {
  initialPlaces,
  type Place,
} from '../../lib/places';

type FilterType = 'all' | 'attraction' | 'cafe' | 'hotel';
const initialRegion:Region={latitude:43.226,longitude:76.947,latitudeDelta:0.23,longitudeDelta:0.23};
function getFilterCategory(place: Place): FilterType {
  if (place.category === 'cafe' || place.category === 'Кафе') return 'cafe';
  if (place.category === 'hotel' || place.category === 'Отель') return 'hotel';

  return 'attraction';
}

export default function MapScreen() {
  const {L, message, nameOf}=useLocalized();
  const params = useLocalSearchParams<{
    placeId?: string | string[];
    routeIds?: string;
    filter?: string;
    routeData?: string;
  }>();

  const selectedId = Array.isArray(params.placeId)
    ? params.placeId[0]
    : params.placeId;

  const saved=useSaved();
  const {data}=saved;
  const routeIds=typeof params.routeIds==='string'?params.routeIds.split(',').filter(Boolean):[];
  let routeData:Place[]=[];try{if(typeof params.routeData==='string'){const parsed=JSON.parse(params.routeData);if(Array.isArray(parsed))routeData=parsed;}}catch{}
  const [region, setRegion] = useState(initialRegion);
  const [places, setPlaces] = useState<Place[]>(initialPlaces);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [search,setSearch]=useState('');
  const [locationGranted,setLocationGranted]=useState(false);
  const [loading, setLoading] = useState(false);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState(false);

  async function getPlaces() {
    try {
      setPlacesLoading(true);
      setPlacesError(false);
      const downloadedPlaces = await refreshCatalog(true);
      setPlaces(downloadedPlaces);
      setPlacesError(false);
    } catch (error) {
      console.log('Ошибка загрузки мест:', error);
      setPlacesError(true);
    } finally {
      setPlacesLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function loadPlacesOnStart() {
      const cached = await cachedCatalog();
      if (active) setPlaces(cached);
    }

    loadPlacesOnStart();

    return () => {
      active = false;
    };
  }, []);

  async function showMyLocation() {
    try {
      setLoading(true);

      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert(
          L("Доступ запрещён"),
          L("Разреши доступ к геолокации в настройках телефона.")
        );
        return;
      }

      setLocationGranted(true);
      const location = await Location.getCurrentPositionAsync({});

      setRegion({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      });

      setSelectedPlace(null);
    } catch {
      Alert.alert(L("Ошибка"), L("Не удалось определить местоположение."));
    } finally {
      setLoading(false);
    }
  }

  function openPlaceDetails(place: Place) {
    router.push({
      pathname: '/places/[id]',
      params: {
        id: place.id,
        placeName: place.name,
        category: place.category,
        latitude: String(place.latitude),
        longitude: String(place.longitude),
        description: place.description,
        wikipedia: place.wikipedia || '',
      },
    });
  }

  const allPlaces=[...new Map([...data.favorites,...routeData,...places].map(p=>[p.id,p])).values()];
  const routePlaces=routeIds.map(id=>allPlaces.find(p=>p.id===id)).filter((p):p is Place=>!!p);
  // Adjust the map state only when a navigation request (or its resolved points) changes.
  const requested = selectedId ? allPlaces.find(p => p.id === selectedId) : undefined;
  const navigationKey = JSON.stringify([params.filter, selectedId, params.routeIds, params.routeData,
    requested && [requested.id, requested.latitude, requested.longitude],
    routePlaces.map(p=>[p.id,p.latitude,p.longitude])]);
  const [previousNavigation, setPreviousNavigation] = useState('');
  if (previousNavigation !== navigationKey) {
    setPreviousNavigation(navigationKey);
    if(params.filter==='cafe'||params.filter==='hotel'||params.filter==='attraction'||params.filter==='all') {
      setFilter(params.filter);
    }
    if (routePlaces.length) {
      const lats=routePlaces.map(p=>p.latitude), lons=routePlaces.map(p=>p.longitude);
      setSelectedPlace(null);
      setFilter('all');
      setRegion({
        latitude:(Math.min(...lats)+Math.max(...lats))/2,
        longitude:(Math.min(...lons)+Math.max(...lons))/2,
        latitudeDelta:Math.max(.025,(Math.max(...lats)-Math.min(...lats))*1.5),
        longitudeDelta:Math.max(.025,(Math.max(...lons)-Math.min(...lons))*1.5),
      });
    } else if (requested) {
      setSelectedPlace(requested);
      setRegion({latitude:requested.latitude,longitude:requested.longitude,latitudeDelta:.025,longitudeDelta:.025});
    }
  }
  const visiblePlaces = allPlaces.filter((place) => {
    if(routeIds.length)return routeIds.includes(place.id);
    if(search.trim()&&!matchesPlace(place,search))return false;
    if (filter === 'all') return true;
    return getFilterCategory(place) === filter;
  });
  const markerPlaces=routeIds.length||search.trim()?visiblePlaces.slice(0,300):visiblePlaces.filter(p=>Math.abs(p.latitude-region.latitude)<region.latitudeDelta*.7&&Math.abs(p.longitude-region.longitude)<region.longitudeDelta*.7).slice(0,300);

  const filterOptions: { label: string; value: FilterType }[] = [
    { label: L("Все"), value: 'all' },
    { label: L("Достопримечательности"), value: 'attraction' },
    { label: L("Кафе"), value: 'cafe' },
    { label: L("Отели"), value: 'hotel' },
  ];

  return (
    <View style={styles.container}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        region={region}
        onRegionChangeComplete={setRegion}
        showsUserLocation={locationGranted}
        showsMyLocationButton={false}
      >
        {routePlaces.length>1&&<Polyline coordinates={routePlaces} strokeColor="#B67856" strokeWidth={3} lineDashPattern={[6,5]}/>}
        {markerPlaces.map((place) => (
          <Marker
            key={place.id}
            coordinate={{
              latitude: place.latitude,
              longitude: place.longitude,
            }}
            onPress={() => setSelectedPlace(place)}
            title={nameOf(place)}
            description={place.category}
            pinColor={routeIds.includes(place.id)?"#B67856":undefined}
          />
        ))}
      </MapView>

      <View pointerEvents="box-none" style={styles.topPanel}>
      <View style={styles.header}>
        <Text style={styles.logo}>Zhailau</Text>
        <Text style={styles.subtitle}>{routeIds.length?L("Точки плана (пунктир — не дорожный маршрут)"):L("Исследуй Алматы")}</Text>
        {routeIds.length>0&&<Pressable onPress={()=>router.setParams({routeIds:"",routeData:"",placeId:""})}><Text style={styles.count}>{L("Показать все места")}</Text></Pressable>}
        <Text style={styles.count}>
          {message(placesLoading
            ? `Мест: ${visiblePlaces.length} · ищем дополнительные…`
            : `Найдено мест: ${visiblePlaces.length}`)}
        </Text>
        <TextInput value={search} onChangeText={setSearch} placeholder={L("Поиск на карте")} placeholderTextColor="#777A63" style={{backgroundColor:"#fff",padding:7,borderRadius:8,marginTop:5,color:"#333"}}/>
        <Pressable disabled={placesLoading} onPress={getPlaces}><Text style={styles.count}>{placesLoading ? L("Обновление…") : L("Найти дополнительные места онлайн ↻")}</Text></Pressable>
        <Text style={styles.attribution}>
          © OpenStreetMap contributors
        </Text>
      </View>

      <View style={styles.filters}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {filterOptions.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => {
                router.setParams({routeIds:"",routeData:"",placeId:"",filter:option.value});
                setFilter(option.value);
                setSelectedPlace(null);
              }}
              style={[
                styles.filterButton,
                filter === option.value && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === option.value && styles.activeFilterText,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View style={styles.locationButton}>
        <Pressable
          onPress={showMyLocation}
          style={styles.button}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>{L("◎ Моё местоположение")}</Text>
          )}
        </Pressable>
      </View>

      {placesError && (
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>{L("Дополнительные места пока недоступны")}</Text>
          <Text style={styles.errorText}>{L("Онлайн-запрос не выполнен. Каталог Zhailau и сохранённые места остаются доступными.")}</Text>
          <Pressable style={styles.retryButton} onPress={() => setPlacesError(false)}>
            <Text style={styles.retryText}>{L("Продолжить с каталогом")}</Text>
          </Pressable>
        </View>
      )}

      </View>
      {selectedPlace && (
        <View style={styles.bottomCard}>
          <View style={styles.placeHeader}>
            <Text style={styles.emoji}>{selectedPlace.emoji}</Text>

            <View style={styles.placeInfo}>
              <Text style={styles.category}>{selectedPlace.category}</Text>
              <Text style={styles.cardTitle}>{nameOf(selectedPlace)}</Text>
            </View>

            <Pressable
              onPress={() => setSelectedPlace(null)}
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <Text numberOfLines={3} style={styles.cardDescription}>
            {L(selectedPlace.description)}{selectedPlace.coordinateApproximate ? ("\n"+L("Метка приблизительная; проверьте адрес.")) : ''}
          </Text>

          <Pressable
            style={styles.detailsButton}
            onPress={() => openPlaceDetails(selectedPlace)}
          >
            <Text style={styles.detailsButtonText}>{L("Подробнее о месте →")}</Text>
          </Pressable>

          <Pressable disabled={!saved.ready} onPress={()=>saved.toggle(selectedPlace)}><Text style={{color:"#46543C",fontWeight:"600",paddingTop:8}}>{data.favorites.some(p=>p.id===selectedPlace.id)?L("♥ Удалить из избранного"):L("♡ В избранное")}</Text></Pressable>
          <Text style={styles.sourceText}>{L("Источник:")}{' '}
            {selectedPlace.source === 'local' ? 'Zhailau' : 'OpenStreetMap'}
          </Text>
        </View>
      )}

      {!selectedPlace && (
        <View style={styles.hint}>
          <Text style={styles.hintText}>{L("Нажми на метку, чтобы узнать о месте")}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F5EC',
  },
  topPanel: {position:'absolute',top:48,left:12,right:12,gap:8},
  header: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 16,
  },
  logo: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#46543C',
  },
  subtitle: {
    fontSize: 13,
    color: '#777A63',
    marginTop: 3,
  },
  count: {
    fontSize: 12,
    color: '#68765A',
    marginTop: 7,
    fontWeight: '600',
  },
  attribution: {
    fontSize: 10,
    color: '#888888',
    marginTop: 4,
  },
  filters: {},
  filterButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 18,
    marginRight: 8,
    elevation: 3,
  },
  activeFilter: {
    backgroundColor: '#68765A',
  },
  filterText: {
    color: '#46543C',
    fontSize: 12,
    fontWeight: '600',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  locationButton: {alignSelf:'flex-end'},
  button: {
    backgroundColor: '#68765A',
    paddingVertical: 13,
    paddingHorizontal: 17,
    borderRadius: 16,
    elevation: 4,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  bottomCard: {
    position: 'absolute',
    bottom: 18,
    left: 12,
    right: 12,
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 24,
    elevation: 8,
  },
  placeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 38,
    marginRight: 13,
  },
  placeInfo: {
    flex: 1,
  },
  category: {
    fontSize: 12,
    color: '#8A936F',
    marginBottom: 3,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#35432F',
  },
  cardDescription: {
    fontSize: 14,
    color: '#777A63',
    marginTop: 10,
    lineHeight: 21,
  },
  closeButton: {
    padding: 8,
  },
  closeText: {
    fontSize: 18,
    color: '#777A63',
  },
  detailsButton: {
    backgroundColor: '#68765A',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  detailsButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 15,
  },
  sourceText: {
    fontSize: 11,
    color: '#888888',
    marginTop: 10,
  },
  hint: {
    position: 'absolute',
    bottom: 18,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 16,
  },
  hintText: {
    color: '#46543C',
    fontSize: 14,
  },
  errorCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    elevation: 5,
  },
  errorTitle: {
    color: '#8A5B45',
    fontSize: 13,
    fontWeight: 'bold',
  },
  errorText: {
    color: '#777A63',
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },
  retryButton: {
    backgroundColor: '#68765A',
    padding: 11,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
