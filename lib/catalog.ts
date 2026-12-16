import AsyncStorage from '@react-native-async-storage/async-storage';
import {initialPlaces,type Place} from './places';
type OsmElement = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: {
    lat: number;
    lon: number;
  };
  tags?: Record<string, string>;
};



const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

function getCategory(tags: Record<string, string>): string {
  if (tags.amenity === 'cafe' || tags.amenity === 'restaurant' || tags.amenity === 'fast_food') return 'Кафе';
  if (tags.tourism === 'hotel' || tags.tourism === 'hostel' || tags.tourism === 'guest_house') return 'Отель';
  if (tags.tourism === 'museum') return 'Музей';
  if (tags.tourism === 'viewpoint') return 'Смотровая площадка';
  if (tags.tourism === 'attraction') return 'Достопримечательность';
  if (tags.tourism === 'zoo') return 'Зоопарк';
  if (tags.tourism === 'theme_park') return 'Парк развлечений';
  if (tags.historic) return 'История';
  if (tags.leisure === 'park') return 'Парк';
  if (tags.amenity === 'theatre') return 'Театр';
  if (tags.amenity === 'cinema') return 'Кинотеатр';
  if (tags.amenity === 'arts_centre') return 'Культура';

  return 'Интересное место';
}

function getEmoji(category: string): string {
  if (category === 'Кафе') return '☕';
  if (category === 'Отель') return '🏨';
  if (category.includes('площадка')) return '🏔️';
  if (category.includes('Музей') || category.includes('Культура')) return '🏛️';
  if (category.includes('История')) return '🏰';
  if (category.includes('Парк')) return '🌳';
  if (category.includes('Театр') || category.includes('Кино')) return '🎭';
  if (category.includes('Зоопарк')) return '🦁';

  return '📍';
}

async function loadAlmatyPlaces(): Promise<Place[]> {
  const query = `
    [out:json][timeout:10];
    (
      nwr["name"]["tourism"~"attraction|museum|viewpoint|zoo|theme_park"]
        (43.17,76.82,43.31,77.08);
      nwr["name"]["amenity"~"cafe|restaurant|fast_food"](43.17,76.82,43.31,77.08);
      nwr["name"]["tourism"~"hotel|hostel|guest_house"](43.17,76.82,43.31,77.08);
      nwr["name"]["historic"]
        (43.17,76.82,43.31,77.08);
      nwr["name"]["leisure"="park"]
        (43.17,76.82,43.31,77.08);
      nwr["name"]["amenity"~"arts_centre|theatre|cinema"]
        (43.17,76.82,43.31,77.08);
    );
    out center 250;
  `;

  let lastError = 'Все серверы недоступны';

  for (const url of OVERPASS_URLS) {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    try {
      const controller = new AbortController();

      timeoutId = setTimeout(() => controller.abort(), 12000);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });

      if (!response.ok) {
        lastError = `Ошибка сервера: ${response.status}`;
        continue;
      }

      const data = await response.json();

      if (!Array.isArray(data.elements)) {
        lastError = 'Неправильный формат данных';
        continue;
      }

      const downloadedPlaces = (data.elements as OsmElement[])
        .map((element): Place | null => {
          const tags = element.tags || {};
          const name = tags['name:ru'] || tags.name;
          const latitude = element.lat ?? element.center?.lat;
          const longitude = element.lon ?? element.center?.lon;

          if (!name || latitude === undefined || longitude === undefined) {
            return null;
          }

          const category = getCategory(tags);

          return {
            id: `osm-${element.type}-${element.id}`,
            name,
            category,
            description:
              tags['description:ru'] ||
              tags.description ||
              'Место в Алматы. Дополнительная информация появится позже.',
            latitude,
            longitude,
            emoji: getEmoji(category),
            source: 'osm',
            wikipedia: tags.wikipedia || undefined,
            osmType: element.type,
            osmId: element.id,
            availableForAI: true,
          };
        })
        .filter((place): place is Place => place !== null);

      if (downloadedPlaces.length === 0) {
        lastError = 'Не найдено подходящих мест';
        continue;
      }

      return downloadedPlaces;
    } catch (error) {
      lastError = String(error);
      console.log('Ошибка подключения:', url, error);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  throw new Error(lastError);
}

function combinePlaces(downloadedPlaces: Place[]): Place[] {
  const knownNames = new Set(
    initialPlaces.map((place) => place.name.toLowerCase())
  );

  const newPlaces = downloadedPlaces.filter((place) => {
    const name = place.name.toLowerCase();

    if (knownNames.has(name)) return false;

    knownNames.add(name);
    return true;
  });

  return [...initialPlaces, ...newPlaces];
}


const CACHE='zhailau.catalog.v3';
let current=initialPlaces;let pending:Promise<Place[]>|null=null;
export function getCatalog(){return current;}
export async function cachedCatalog(){try{const r=await AsyncStorage.getItem(CACHE);if(r){const j=JSON.parse(r);if(Array.isArray(j.places))current=combinePlaces(j.places);}}catch{}return current;}
export async function refreshCatalog(force=false){if(pending)return pending;pending=(async()=>{await cachedCatalog();if(!force){try{const r=await AsyncStorage.getItem(CACHE);if(r&&Date.now()-JSON.parse(r).at<12*3600000)return current;}catch{}}const downloaded=await loadAlmatyPlaces();current=combinePlaces(downloaded);await AsyncStorage.setItem(CACHE,JSON.stringify({at:Date.now(),places:downloaded})).catch(()=>{});return current;})();try{return await pending;}finally{pending=null;}}
export function placeParams(p:Place){return {id:p.id,placeName:p.name,category:p.category,latitude:String(p.latitude),longitude:String(p.longitude),description:p.description,wikipedia:p.wikipedia||''};}
