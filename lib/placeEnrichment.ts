
export type PlaceEnrichment = {
  description: string;
  facts: string;
  image?: string;
  imageSource?: string;
  imageLicense?: string;
  imageAuthor?: string;
  articleUrl?: string;
  articleTitle?: string;
};

type EnrichmentInput = {
  id: string;
  name: string;
  category: string;
  latitude: number;
  longitude: number;
  description?: string;
  wikipedia?: string;
};

type WikiPage = {
  title?: string;
  extract?: string;
  fullurl?: string;
  thumbnail?: {
    source?: string;
  };
  coordinates?: {
    lat: number;
    lon: number;
  }[];
  missing?: string;
};

type CommonsPhoto = {
  image?: string;
  source?: string;
  license?: string;
  author?: string;
};

type CommonsPage = {
  title?: string;
  imageinfo?: {
    mime?: string;
    thumburl?: string;
    url?: string;
    descriptionurl?: string;
    extmetadata?: Record<string, { value?: string }>;
  }[];
  coordinates?: {
    lat: number;
    lon: number;
  }[];
};

const cache = new Map<string, PlaceEnrichment>();
const pendingRequests = new Map<string, Promise<PlaceEnrichment>>();

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function similarity(first: string, second: string): number {
  const a = normalize(first).split(' ').filter(word => word.length > 2);
  const b = normalize(second).split(' ').filter(word => word.length > 2);

  if (!a.length || !b.length) return 0;

  const matched = a.filter(word =>
    b.some(other =>
      word === other ||
      (word.length >= 5 && other.includes(word)) ||
      (other.length >= 5 && word.includes(other))
    )
  );

  return matched.length / Math.max(a.length, b.length);
}

function distanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const earthRadius = 6371000;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
    Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) ** 2;

  return earthRadius * 2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Ошибка загрузки данных: ${response.status}`);
  }

  return (await response.json()) as T;
}

function buildFallbackDescription(
  category: string,
  originalDescription?: string
): string {
  const description = originalDescription?.trim();

  if (
    description &&
    !description.toLowerCase().includes('дополнительная информация') &&
    !description.toLowerCase().includes('появится позже')
  ) {
    return description;
  }

  const normalizedCategory = normalize(category);

  if (normalizedCategory.includes('музей')) {
    return 'Музей, отмеченный на карте Алматы. Подтверждённое описание экспозиции пока не найдено.';
  }

  if (normalizedCategory.includes('истор')) {
    return 'Исторический объект Алматы. Подробные сведения об истории объекта пока не подтверждены.';
  }

  if (
    normalizedCategory.includes('природ') ||
    normalizedCategory.includes('парк') ||
    normalizedCategory.includes('площадк')
  ) {
    return 'Природная или прогулочная локация Алматы. Подробная информация о территории пока не найдена.';
  }

  if (
    normalizedCategory.includes('кафе') ||
    normalizedCategory.includes('ресторан')
  ) {
    return 'Заведение общественного питания в Алматы. Перед посещением проверьте актуальные часы работы.';
  }

  if (
    normalizedCategory.includes('театр') ||
    normalizedCategory.includes('кино') ||
    normalizedCategory.includes('культур')
  ) {
    return 'Культурное место Алматы. Актуальную информацию о мероприятиях стоит уточнить перед посещением.';
  }

  return `Место категории «${category}», отмеченное на карте Алматы. Подтверждённое описание пока не найдено.`;
}

function buildFallbackFacts(
  category: string,
  latitude: number,
  longitude: number
): string {
  return [
    `Категория в карте: ${category}.`,
    `Координаты: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}.`,
    'Расположение получено из OpenStreetMap.',
    'Дополнительные исторические факты пока не подтверждены.',
  ].join(' ');
}

function getWikipediaTag(
  wikipedia?: string
): { language: string; title: string } | null {
  if (!wikipedia?.trim()) return null;

  const value = wikipedia.trim();
  const separator = value.indexOf(':');

  const language = separator > 0 ? value.slice(0, separator) : 'ru';
  const title = separator > 0 ? value.slice(separator + 1) : value;

  if (!/^[a-z-]+$/i.test(language) || !title.trim()) {
    return null;
  }

  return { language, title: title.trim() };
}

async function getExactWikipediaPage(
  input: EnrichmentInput
): Promise<WikiPage | null> {
  const tag = getWikipediaTag(input.wikipedia);
  if (!tag) return null;

  const url =
    `https://${tag.language}.wikipedia.org/w/api.php` +
    '?action=query&format=json&origin=*' +
    `&titles=${encodeURIComponent(tag.title)}` +
    '&prop=extracts|pageimages|info' +
    '&exintro=1&explaintext=1' +
    '&piprop=thumbnail&pithumbsize=1200&inprop=url';

  try {
    const data = await fetchJson<{
      query?: { pages?: Record<string, WikiPage> };
    }>(url);

    const page = data.query?.pages
      ? Object.values(data.query.pages)[0]
      : null;

    if (page && !page.missing && page.extract?.trim()) {
      return page;
    }
  } catch (error) {
    console.log('Wikipedia exact article error:', error);
  }

  return null;
}

async function getNearbyWikipediaPage(
  input: EnrichmentInput
): Promise<WikiPage | null> {
  const url =
    'https://ru.wikipedia.org/w/api.php' +
    '?action=query&format=json&origin=*' +
    '&generator=geosearch' +
    `&ggscoord=${input.latitude}|${input.longitude}` +
    '&ggsradius=1000&ggslimit=20' +
    '&prop=extracts|pageimages|info|coordinates' +
    '&exintro=1&explaintext=1' +
    '&piprop=thumbnail&pithumbsize=1200&inprop=url';

  try {
    const data = await fetchJson<{
      query?: { pages?: Record<string, WikiPage> };
    }>(url);

    const pages = data.query?.pages;
    if (!pages) return null;

    const candidates = Object.values(pages)
      .map(page => {
        const coordinates = page.coordinates?.[0];

        const distance = coordinates
          ? distanceMeters(
              input.latitude,
              input.longitude,
              coordinates.lat,
              coordinates.lon
            )
          : Infinity;

        return {
          page,
          nameScore: similarity(input.name, page.title || ''),
          distance,
        };
      })
      .filter(item =>
        Boolean(item.page.extract?.trim()) &&
        item.nameScore >= 0.6 &&
        item.distance <= 1000
      )
      .sort((a, b) => {
        if (b.nameScore !== a.nameScore) {
          return b.nameScore - a.nameScore;
        }
        return a.distance - b.distance;
      });

    return candidates[0]?.page || null;
  } catch (error) {
    console.log('Wikipedia nearby search error:', error);
    return null;
  }
}

async function getWikipediaPage(
  input: EnrichmentInput
): Promise<WikiPage | null> {
  const exactPage = await getExactWikipediaPage(input);

  if (exactPage) return exactPage;

  return getNearbyWikipediaPage(input);
}

function cleanMetadata(value?: string): string {
  if (!value) return '';

  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

async function getCommonsPhoto(
  input: EnrichmentInput
): Promise<CommonsPhoto | null> {
  const url =
    'https://commons.wikimedia.org/w/api.php' +
    '?action=query&format=json&origin=*' +
    '&generator=geosearch' +
    `&ggscoord=${input.latitude}|${input.longitude}` +
    '&ggsradius=100&ggsnamespace=6&ggsprimary=all' +
    '&ggslimit=30' +
    '&prop=coordinates|imageinfo' +
    '&iiprop=url|extmetadata' +
    '&iiurlwidth=1200';

  try {
    const data = await fetchJson<{
      query?: { pages?: Record<string, CommonsPage> };
    }>(url);

    const pages = data.query?.pages;
    if (!pages) return null;

    const ranked = Object.values(pages)
      .map(page => {
        const info = page.imageinfo?.[0];
        const metadata = info?.extmetadata || {};

        const fileName = String(page.title || '')
          .replace(/^File:/, '');

        const description = cleanMetadata(
          metadata.ImageDescription?.value
        );

        const objectName = cleanMetadata(
          metadata.ObjectName?.value
        );

        const coordinates = page.coordinates?.[0];

        const distance = coordinates
          ? distanceMeters(
              input.latitude,
              input.longitude,
              coordinates.lat,
              coordinates.lon
            )
          : Infinity;

        const nameScore = Math.max(
          similarity(input.name, fileName),
          similarity(input.name, description),
          similarity(input.name, objectName)
        );

        const isImage =
          Boolean(info?.mime?.startsWith('image/')) &&
          Boolean(info?.thumburl || info?.url);

        return {
          info,
          metadata,
          distance,
          nameScore,
          isImage,
        };
      })
      .filter(item => {
        if (!item.isImage) return false;

        return item.nameScore >= 0.4 || item.distance <= 20;
      })
      .sort((a, b) => {
        const scoreA = a.nameScore * 100 - a.distance / 20;
        const scoreB = b.nameScore * 100 - b.distance / 20;

        return scoreB - scoreA;
      });

    const best = ranked[0];
    if (!best?.info) return null;

    const license = cleanMetadata(
      best.metadata.LicenseShortName?.value
    );

    const author = cleanMetadata(
      best.metadata.Artist?.value
    );

    return {
      image: best.info.thumburl || best.info.url,
      source: best.info.descriptionurl,
      license: license || undefined,
      author: author || undefined,
    };
  } catch (error) {
    console.log('Commons photo search error:', error);
    return null;
  }
}

function getFactsFromArticle(
  articleText: string,
  title?: string
): string {
  const cleaned = articleText.replace(/\s+/g, ' ').trim();

  const sentences =
    cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [cleaned];

  const shortExtract = sentences.slice(0, 3).join(' ').trim();

  return title
    ? `По статье «${title}»: ${shortExtract}`
    : shortExtract;
}

export async function enrichPlace(
  input: EnrichmentInput
): Promise<PlaceEnrichment> {
  const cacheKey = [
    input.id,
    input.name,
    input.latitude.toFixed(5),
    input.longitude.toFixed(5),
    input.wikipedia || '',
  ].join('|');

  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const pending = pendingRequests.get(cacheKey);
  if (pending) return pending;

  const request = (async (): Promise<PlaceEnrichment> => {
    const [wikiResult, commonsResult] = await Promise.all([
      getWikipediaPage(input),
      getCommonsPhoto(input),
    ]);

    const articleText = wikiResult?.extract?.trim();

    const result: PlaceEnrichment = {
      description:
        articleText ||
        buildFallbackDescription(input.category, input.description),

      facts: articleText
        ? getFactsFromArticle(articleText, wikiResult?.title)
        : buildFallbackFacts(
            input.category,
            input.latitude,
            input.longitude
          ),

      image: commonsResult?.image || wikiResult?.thumbnail?.source,

      imageSource: commonsResult?.image
        ? 'Wikimedia Commons'
        : wikiResult?.thumbnail?.source
          ? 'Wikipedia'
          : undefined,

      imageLicense: commonsResult?.license,
      imageAuthor: commonsResult?.author,

      articleUrl: wikiResult?.fullurl,
      articleTitle: wikiResult?.title,
    };

    cache.set(cacheKey, result);

    return result;
  })();

  pendingRequests.set(cacheKey, request);

  try {
    return await request;
  } finally {
    pendingRequests.delete(cacheKey);
  }
}
