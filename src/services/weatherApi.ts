import {
  DailySummary,
  ForecastPayload,
  GeocodingResult,
  HourlyPoint,
  SavedLocation,
} from '../types/weather';
import { buildDayLabel } from '../utils/formatters';

interface OpenMeteoHourlyResponse {
  time: string[];
  temperature_2m?: (number | null)[];
  temperature_2m_p10?: (number | null)[];
  temperature_2m_p90?: (number | null)[];
  apparent_temperature?: (number | null)[];
  relative_humidity_2m?: (number | null)[];
  dew_point_2m?: (number | null)[];
  precipitation?: (number | null)[];
  rain?: (number | null)[];
  snowfall?: (number | null)[];
  precipitation_probability?: (number | null)[];
  weather_code?: (number | null)[];
  cloud_cover?: (number | null)[];
  pressure_msl?: (number | null)[];
  wind_speed_10m?: (number | null)[];
  wind_direction_10m?: (number | null)[];
  wind_gusts_10m?: (number | null)[];
  uv_index?: (number | null)[];
  visibility?: (number | null)[];
  is_day?: (number | null)[];
}

interface OpenMeteoForecastJson {
  latitude: number;
  longitude: number;
  elevation: number;
  utc_offset_seconds: number;
  timezone: string;
  timezone_abbreviation: string;
  hourly?: OpenMeteoHourlyResponse;
  daily?: {
    time: string[];
    weather_code?: (number | null)[];
    temperature_2m_max?: (number | null)[];
    temperature_2m_min?: (number | null)[];
    precipitation_sum?: (number | null)[];
    precipitation_probability_max?: (number | null)[];
    wind_speed_10m_max?: (number | null)[];
    wind_gusts_10m_max?: (number | null)[];
    uv_index_max?: (number | null)[];
    sunrise?: (string | null)[];
    sunset?: (string | null)[];
  };
}

function getCurrentLocalHourIso(utcOffsetSeconds: number): string {
  const nowUtcMs = Date.now();
  const localMs = nowUtcMs + utcOffsetSeconds * 1000;
  const localDate = new Date(localMs);
  const y = localDate.getUTCFullYear();
  const m = String(localDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(localDate.getUTCDate()).padStart(2, '0');
  const h = String(localDate.getUTCHours()).padStart(2, '0');
  return `${y}-${m}-${d}T${h}:00`;
}

function pickNumber(arr: (number | null)[] | undefined, idx: number, fallback = 0): number {
  const val = arr?.[idx];
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function pickNullable(arr: (number | null)[] | undefined, idx: number): number | null {
  const val = arr?.[idx];
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

function isHourWithinDaylight(
  isoTime: string,
  sunriseMap: Map<string, string | null>,
  sunsetMap: Map<string, string | null>,
  fallbackIsDay: number | null | undefined
): boolean {
  if (typeof fallbackIsDay === 'number') {
    return fallbackIsDay === 1;
  }
  const dateKey = isoTime.slice(0, 10);
  const sr = sunriseMap.get(dateKey);
  const ss = sunsetMap.get(dateKey);
  if (sr && ss) {
    return isoTime >= sr.slice(0, 16) && isoTime < ss.slice(0, 16);
  }
  const hour = parseInt(isoTime.slice(11, 13), 10);
  return hour >= 7 && hour < 19;
}

function buildDailySummaries(
  hours: HourlyPoint[],
  stdDaily: OpenMeteoForecastJson['daily'] | undefined
): DailySummary[] {
  const grouped = new Map<string, HourlyPoint[]>();
  for (const h of hours) {
    const list = grouped.get(h.dateKey) ?? [];
    list.push(h);
    grouped.set(h.dateKey, list);
  }

  const dailyList: DailySummary[] = [];
  let idx = 0;
  for (const [dateKey, dayHours] of grouped.entries()) {
    if (idx >= 3) break;
    const stdIdx = stdDaily?.time.indexOf(dateKey) ?? -1;
    const { label, shortDate } = buildDayLabel(dateKey, idx);
    const temps = dayHours.map((h) => h.temperature);
    const tempMin = Math.min(...temps);
    const tempMax = Math.max(...temps);
    const precipTotal = dayHours.reduce((sum, h) => sum + h.precipitation, 0);
    const probVals = dayHours
      .map((h) => h.precipitationProbability)
      .filter((v): v is number => v !== null);
    const precipProbMax =
      probVals.length > 0
        ? Math.max(...probVals)
        : stdIdx >= 0
        ? pickNumber(stdDaily?.precipitation_probability_max, stdIdx, 0)
        : 0;
    const windMax = Math.max(...dayHours.map((h) => h.windSpeed));
    const gustVals = dayHours.map((h) => h.windGusts).filter((v): v is number => v !== null);
    const gustMax = gustVals.length > 0 ? Math.max(...gustVals) : null;
    const uvVals = dayHours.map((h) => h.uvIndex).filter((v): v is number => v !== null);
    const uvMax = uvVals.length > 0 ? Math.max(...uvVals) : null;
    const humidityAvg = Math.round(
      dayHours.reduce((sum, h) => sum + h.humidity, 0) / Math.max(1, dayHours.length)
    );

    // Choose representative daytime weather code (or worst precipitation code if wet day)
    const daytime = dayHours.filter((h) => h.hour >= 8 && h.hour <= 20);
    const sampleSet = daytime.length > 0 ? daytime : dayHours;
    const wettest = [...sampleSet].sort((a, b) => b.precipitation - a.precipitation)[0];
    const noonish = sampleSet.find((h) => h.hour === 12) ?? sampleSet[Math.floor(sampleSet.length / 2)];
    const weatherCode =
      wettest && wettest.precipitation >= 0.4
        ? wettest.weatherCode
        : noonish?.weatherCode ?? dayHours[0]?.weatherCode ?? 2;

    dailyList.push({
      dateKey,
      label,
      shortDate,
      weatherCode,
      tempMin,
      tempMax,
      precipTotal,
      precipProbMax,
      windMax,
      gustMax,
      uvMax,
      humidityAvg,
      sunrise: stdIdx >= 0 ? stdDaily?.sunrise?.[stdIdx] ?? null : null,
      sunset: stdIdx >= 0 ? stdDaily?.sunset?.[stdIdx] ?? null : null,
      hours: dayHours,
    });
    idx++;
  }
  return dailyList;
}

export function deriveDailyForModel(payload: ForecastPayload, model: 'weathernext3' | 'standard'): {
  hourly: HourlyPoint[];
  daily: DailySummary[];
} {
  const chosenHours =
    model === 'weathernext3' && payload.weathernextAvailable
      ? payload.hourlyByModel.weathernext3
      : payload.hourlyByModel.standard;

  const grouped = new Map<string, HourlyPoint[]>();
  for (const h of chosenHours) {
    const arr = grouped.get(h.dateKey) ?? [];
    arr.push(h);
    grouped.set(h.dateKey, arr);
  }

  const daily = payload.daily.map((existingDay) => {
    const dayHours = grouped.get(existingDay.dateKey) ?? existingDay.hours;
    const temps = dayHours.map((h) => h.temperature);
    const precipTotal = dayHours.reduce((sum, h) => sum + h.precipitation, 0);
    const windMax = Math.max(...dayHours.map((h) => h.windSpeed));
    const humidityAvg = Math.round(
      dayHours.reduce((sum, h) => sum + h.humidity, 0) / Math.max(1, dayHours.length)
    );
    const daytime = dayHours.filter((h) => h.hour >= 8 && h.hour <= 20);
    const sampleSet = daytime.length > 0 ? daytime : dayHours;
    const wettest = [...sampleSet].sort((a, b) => b.precipitation - a.precipitation)[0];
    const noonish = sampleSet.find((h) => h.hour === 12) ?? sampleSet[Math.floor(sampleSet.length / 2)];
    const weatherCode =
      wettest && wettest.precipitation >= 0.4
        ? wettest.weatherCode
        : noonish?.weatherCode ?? existingDay.weatherCode;

    return {
      ...existingDay,
      weatherCode,
      tempMin: temps.length ? Math.min(...temps) : existingDay.tempMin,
      tempMax: temps.length ? Math.max(...temps) : existingDay.tempMax,
      precipTotal,
      windMax,
      humidityAvg,
      hours: dayHours,
    };
  });

  return { hourly: chosenHours, daily };
}

export async function fetchForecast(location: SavedLocation): Promise<ForecastPayload> {
  const { latitude, longitude } = location;

  const wnParams = new URLSearchParams({
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    timezone: 'auto',
    forecast_days: '3',
    models: 'google_weathernext3_ensemble_mean',
    hourly: [
      'temperature_2m',
      'temperature_2m_p10',
      'temperature_2m_p90',
      'apparent_temperature',
      'relative_humidity_2m',
      'dew_point_2m',
      'precipitation',
      'rain',
      'snowfall',
      'weather_code',
      'cloud_cover',
      'pressure_msl',
      'wind_speed_10m',
      'wind_direction_10m',
    ].join(','),
  });

  const stdParams = new URLSearchParams({
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    timezone: 'auto',
    forecast_days: '3',
    hourly: [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'dew_point_2m',
      'precipitation',
      'rain',
      'snowfall',
      'precipitation_probability',
      'weather_code',
      'cloud_cover',
      'pressure_msl',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
      'uv_index',
      'visibility',
      'is_day',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
      'wind_gusts_10m_max',
      'uv_index_max',
      'sunrise',
      'sunset',
    ].join(','),
  });

  // Fetch WeatherNext 3 and standard best_match in parallel
  const [stdResult, wnResult] = await Promise.allSettled([
    fetch(`https://api.open-meteo.com/v1/forecast?${stdParams.toString()}`).then(async (res) => {
      if (!res.ok) throw new Error(`Standard forecast request failed (${res.status})`);
      return (await res.json()) as OpenMeteoForecastJson;
    }),
    fetch(`https://api.open-meteo.com/v1/forecast?${wnParams.toString()}`).then(async (res) => {
      if (!res.ok) throw new Error(`WeatherNext 3 request failed (${res.status})`);
      return (await res.json()) as OpenMeteoForecastJson;
    }),
  ]);

  if (stdResult.status !== 'fulfilled') {
    throw new Error('Unable to reach weather forecast service. Please check your connection and try again.');
  }

  const stdData = stdResult.value;
  const wnData = wnResult.status === 'fulfilled' ? wnResult.value : null;

  const stdHourly = stdData.hourly;
  if (!stdHourly || !stdHourly.time || stdHourly.time.length === 0) {
    throw new Error('Forecast response did not include hourly data.');
  }

  const sunriseMap = new Map<string, string | null>();
  const sunsetMap = new Map<string, string | null>();
  if (stdData.daily?.time) {
    stdData.daily.time.forEach((dateKey, i) => {
      sunriseMap.set(dateKey, stdData.daily?.sunrise?.[i] ?? null);
      sunsetMap.set(dateKey, stdData.daily?.sunset?.[i] ?? null);
    });
  }

  // Index WeatherNext 3 rows by ISO timestamp for exact alignment
  const wnHourly = wnData?.hourly;
  const wnIndexMap = new Map<string, number>();
  let wnHasValidTemps = false;
  if (wnHourly?.time) {
    wnHourly.time.forEach((t, i) => {
      wnIndexMap.set(t, i);
      if (typeof wnHourly.temperature_2m?.[i] === 'number') {
        wnHasValidTemps = true;
      }
    });
  }

  const standardHours: HourlyPoint[] = [];
  const weathernextHours: HourlyPoint[] = [];

  for (let i = 0; i < stdHourly.time.length; i++) {
    const time = stdHourly.time[i];
    const dateKey = time.slice(0, 10);
    const hour = parseInt(time.slice(11, 13), 10);
    const isDay = isHourWithinDaylight(time, sunriseMap, sunsetMap, stdHourly.is_day?.[i]);

    const stdTemp = pickNumber(stdHourly.temperature_2m, i);
    const wnIdx = wnIndexMap.get(time);
    const hasWn = wnHourly !== undefined && wnIdx !== undefined && wnHasValidTemps;

    const wnTemp = hasWn ? pickNullable(wnHourly.temperature_2m, wnIdx) : null;
    const wnP10 = hasWn ? pickNullable(wnHourly.temperature_2m_p10, wnIdx) : null;
    const wnP90 = hasWn ? pickNullable(wnHourly.temperature_2m_p90, wnIdx) : null;

    const stdPoint: HourlyPoint = {
      time,
      dateKey,
      hour,
      isDay,
      temperature: stdTemp,
      tempP10: wnP10,
      tempP90: wnP90,
      apparentTemperature: pickNumber(stdHourly.apparent_temperature, i, stdTemp),
      standardTemperature: stdTemp,
      weatherNextTemperature: wnTemp,
      humidity: Math.round(pickNumber(stdHourly.relative_humidity_2m, i)),
      dewPoint: pickNumber(stdHourly.dew_point_2m, i),
      precipitation: pickNumber(stdHourly.precipitation, i),
      rain: pickNumber(stdHourly.rain, i),
      snowfall: pickNumber(stdHourly.snowfall, i),
      precipitationProbability: pickNullable(stdHourly.precipitation_probability, i),
      weatherCode: Math.round(pickNumber(stdHourly.weather_code, i, 2)),
      cloudCover: Math.round(pickNumber(stdHourly.cloud_cover, i)),
      pressureMsl: pickNumber(stdHourly.pressure_msl, i, 1013),
      windSpeed: pickNumber(stdHourly.wind_speed_10m, i),
      windDirection: Math.round(pickNumber(stdHourly.wind_direction_10m, i)),
      windGusts: pickNullable(stdHourly.wind_gusts_10m, i),
      uvIndex: pickNullable(stdHourly.uv_index, i),
      visibility: pickNullable(stdHourly.visibility, i),
    };

    const wnPoint: HourlyPoint = hasWn
      ? {
          ...stdPoint,
          temperature: wnTemp ?? stdTemp,
          apparentTemperature: pickNumber(wnHourly.apparent_temperature, wnIdx, stdPoint.apparentTemperature),
          humidity: Math.round(pickNumber(wnHourly.relative_humidity_2m, wnIdx, stdPoint.humidity)),
          dewPoint: pickNumber(wnHourly.dew_point_2m, wnIdx, stdPoint.dewPoint),
          precipitation: pickNumber(wnHourly.precipitation, wnIdx, stdPoint.precipitation),
          rain: pickNumber(wnHourly.rain, wnIdx, stdPoint.rain),
          snowfall: pickNumber(wnHourly.snowfall, wnIdx, stdPoint.snowfall),
          weatherCode: Math.round(pickNumber(wnHourly.weather_code, wnIdx, stdPoint.weatherCode)),
          cloudCover: Math.round(pickNumber(wnHourly.cloud_cover, wnIdx, stdPoint.cloudCover)),
          pressureMsl: pickNumber(wnHourly.pressure_msl, wnIdx, stdPoint.pressureMsl),
          windSpeed: pickNumber(wnHourly.wind_speed_10m, wnIdx, stdPoint.windSpeed),
          windDirection: Math.round(pickNumber(wnHourly.wind_direction_10m, wnIdx, stdPoint.windDirection)),
        }
      : stdPoint;

    standardHours.push(stdPoint);
    weathernextHours.push(wnPoint);
  }

  const activeHours = wnHasValidTemps ? weathernextHours : standardHours;
  const daily = buildDailySummaries(activeHours, stdData.daily);

  return {
    location: {
      ...location,
      timezone: stdData.timezone || location.timezone,
    },
    timezone: stdData.timezone,
    timezoneAbbreviation: stdData.timezone_abbreviation,
    utcOffsetSeconds: stdData.utc_offset_seconds,
    elevation: stdData.elevation,
    fetchedAt: new Date().toISOString(),
    currentLocalIso: getCurrentLocalHourIso(stdData.utc_offset_seconds),
    weathernextAvailable: wnHasValidTemps,
    hourly: activeHours,
    daily,
    hourlyByModel: {
      weathernext3: weathernextHours,
      standard: standardHours,
    },
  };
}

export async function searchLocations(query: string): Promise<GeocodingResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const params = new URLSearchParams({
    name: trimmed,
    count: '8',
    language: 'en',
    format: 'json',
  });
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Location search failed. Please try again.');
  }
  const data = (await res.json()) as { results?: GeocodingResult[] };
  return data.results ?? [];
}

export async function reverseGeocodeLocation(lat: number, lon: number): Promise<SavedLocation> {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        city?: string;
        locality?: string;
        principalSubdivision?: string;
        countryName?: string;
      };
      const name = data.city || data.locality || data.principalSubdivision || 'Current location';
      return {
        id: `geo-${lat.toFixed(3)}-${lon.toFixed(3)}`,
        name,
        region: data.principalSubdivision || undefined,
        country: data.countryName || undefined,
        latitude: lat,
        longitude: lon,
        timezone: 'auto',
      };
    }
  } catch {
    // Graceful coordinate fallback below
  }
  return {
    id: `geo-${lat.toFixed(3)}-${lon.toFixed(3)}`,
    name: `My Location`,
    region: `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
    latitude: lat,
    longitude: lon,
    timezone: 'auto',
  };
}
