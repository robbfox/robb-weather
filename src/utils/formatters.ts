import {
  HourlyPoint,
  PrecipUnit,
  TempUnit,
  TimeFormat,
  WindUnit,
} from '../types/weather';

export function convertTemp(celsius: number, unit: TempUnit): number {
  return unit === 'f' ? celsius * 1.8 + 32 : celsius;
}

export function formatTemp(celsius: number, unit: TempUnit, decimals = 0): string {
  const value = convertTemp(celsius, unit);
  return `${value.toFixed(decimals)}°`;
}

export function formatTempWithUnit(celsius: number, unit: TempUnit, decimals = 0): string {
  return `${formatTemp(celsius, unit, decimals)}${unit.toUpperCase()}`;
}

export function convertWind(kmh: number, unit: WindUnit): number {
  return unit === 'mph' ? kmh * 0.621371 : kmh;
}

export function formatWind(kmh: number, unit: WindUnit): string {
  const val = Math.round(convertWind(kmh, unit));
  return `${val} ${unit === 'mph' ? 'mph' : 'km/h'}`;
}

export function convertPrecip(mm: number, unit: PrecipUnit): number {
  return unit === 'in' ? mm / 25.4 : mm;
}

export function formatPrecip(mm: number, unit: PrecipUnit): string {
  if (mm <= 0.01) {
    return unit === 'in' ? '0 in' : '0 mm';
  }
  if (unit === 'in') {
    const val = convertPrecip(mm, unit);
    return `${val < 0.01 ? '<0.01' : val.toFixed(2)} in`;
  }
  return `${mm < 0.1 ? '<0.1' : mm.toFixed(1)} mm`;
}

export function windCompass(degrees: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16;
  return dirs[idx];
}

export function formatHourLabel(hour: number, format: TimeFormat): string {
  if (format === '24h') {
    return `${hour.toString().padStart(2, '0')}:00`;
  }
  if (hour === 0) return '12 AM';
  if (hour === 12) return '12 PM';
  return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
}

export function formatIsoTime(iso: string | null, format: TimeFormat): string {
  if (!iso || !iso.includes('T')) return '—';
  const timePart = iso.split('T')[1];
  const [hStr, mStr] = timePart.split(':');
  const h = parseInt(hStr, 10);
  const m = mStr?.slice(0, 2) ?? '00';
  if (Number.isNaN(h)) return '—';
  if (format === '24h') {
    return `${h.toString().padStart(2, '0')}:${m}`;
  }
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix}`;
}

export function formatCoordinates(lat: number, lon: number): string {
  const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
  return `${latStr}, ${lonStr}`;
}

export function getUvLabel(uv: number | null): string {
  if (uv === null) return '—';
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very high';
  return 'Extreme';
}

export function getVisibilityLabel(meters: number | null): string {
  if (meters === null) return '—';
  if (meters >= 1000) return `${(meters / 1000).toFixed(meters >= 10000 ? 0 : 1)} km`;
  return `${Math.round(meters)} m`;
}

export function buildDayLabel(dateKey: string, index: number): { label: string; shortDate: string } {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dateObj = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const shortDate = dateObj.toLocaleDateString('en-GB', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  if (index === 0) return { label: 'Today', shortDate };
  if (index === 1) return { label: 'Tomorrow', shortDate };
  const weekday = dateObj.toLocaleDateString('en-GB', {
    weekday: 'long',
    timeZone: 'UTC',
  });
  return { label: weekday, shortDate };
}

export interface SmartInsight {
  id: string;
  title: string;
  window: string;
  detail: string;
  tone: 'sky' | 'amber' | 'teal' | 'slate';
}

/**
 * Generates plain-language practical windows from upcoming hourly forecast data.
 */
export function computeSmartWindows(
  upcomingHours: HourlyPoint[],
  tempUnit: TempUnit,
  windUnit: WindUnit,
  precipUnit: PrecipUnit,
  timeFormat: TimeFormat
): SmartInsight[] {
  if (upcomingHours.length === 0) return [];

  const insights: SmartInsight[] = [];

  // 1. Best dry daytime window (08:00 - 20:00)
  const daytimeHours = upcomingHours.filter((h) => h.hour >= 8 && h.hour <= 20 && h.precipitation < 0.1);
  if (daytimeHours.length > 0) {
    let bestHour = daytimeHours[0];
    let bestScore = -999;
    for (const h of daytimeHours) {
      const score =
        h.apparentTemperature -
        Math.abs(h.windSpeed - 8) * 0.25 -
        h.cloudCover * 0.04 -
        (h.precipitationProbability ?? 0) * 0.08;
      if (score > bestScore) {
        bestScore = score;
        bestHour = h;
      }
    }
    const startH = Math.max(bestHour.hour, 0);
    const endH = (startH + 2) % 24;
    insights.push({
      id: 'best-window',
      title: 'Best outdoor window',
      window: `${formatHourLabel(startH, timeFormat)}–${formatHourLabel(endH, timeFormat)}`,
      detail: `Feels like ${formatTempWithUnit(bestHour.apparentTemperature, tempUnit)} with ${formatWind(bestHour.windSpeed, windUnit)} wind`,
      tone: 'teal',
    });
  }

  // 2. Next rain window
  const nextRain = upcomingHours.find((h) => h.precipitation >= 0.15 || (h.precipitationProbability ?? 0) >= 55);
  if (nextRain) {
    const rainEnd = upcomingHours
      .slice(upcomingHours.indexOf(nextRain))
      .find((h, i) => i > 0 && h.precipitation < 0.05 && (h.precipitationProbability ?? 0) < 35);
    const windowStr = rainEnd
      ? `${formatHourLabel(nextRain.hour, timeFormat)}–${formatHourLabel(rainEnd.hour, timeFormat)}`
      : `From ${formatHourLabel(nextRain.hour, timeFormat)}`;
    insights.push({
      id: 'rain-window',
      title: 'Next rain expected',
      window: windowStr,
      detail: `${formatPrecip(nextRain.precipitation, precipUnit)}/hr${
        nextRain.precipitationProbability !== null ? ` · ${nextRain.precipitationProbability}% chance` : ''
      }`,
      tone: 'sky',
    });
  } else {
    insights.push({
      id: 'rain-window',
      title: 'Precipitation outlook',
      window: 'Mostly dry',
      detail: 'No significant rain forecast across this period',
      tone: 'sky',
    });
  }

  // 3. Peak wind
  let peakWind = upcomingHours[0];
  for (const h of upcomingHours) {
    const curVal = h.windGusts ?? h.windSpeed;
    const maxVal = peakWind.windGusts ?? peakWind.windSpeed;
    if (curVal > maxVal) peakWind = h;
  }
  insights.push({
    id: 'peak-wind',
    title: 'Strongest wind',
    window: `${formatHourLabel(peakWind.hour, timeFormat)} · ${windCompass(peakWind.windDirection)}`,
    detail: `${formatWind(peakWind.windSpeed, windUnit)}${
      peakWind.windGusts !== null ? ` · gusts ${formatWind(peakWind.windGusts, windUnit)}` : ''
    }`,
    tone: 'slate',
  });

  // 4. Coldest hour
  let coldest = upcomingHours[0];
  for (const h of upcomingHours) {
    if (h.temperature < coldest.temperature) coldest = h;
  }
  insights.push({
    id: 'coldest-hour',
    title: 'Coldest hour',
    window: `${formatHourLabel(coldest.hour, timeFormat)}`,
    detail: `${formatTempWithUnit(coldest.temperature, tempUnit)} · feels like ${formatTempWithUnit(coldest.apparentTemperature, tempUnit)}`,
    tone: 'amber',
  });

  return insights;
}

export function buildForecastSummary(hours: HourlyPoint[], tempUnit: TempUnit, precipUnit: PrecipUnit): string {
  if (hours.length === 0) return '';
  const temps = hours.map((h) => h.temperature);
  const minT = Math.min(...temps);
  const maxT = Math.max(...temps);
  const totalRain = hours.reduce((acc, h) => acc + h.precipitation, 0);
  const peakWind = Math.max(...hours.map((h) => h.windSpeed));
  const avgCloud = hours.reduce((acc, h) => acc + h.cloudCover, 0) / hours.length;

  const skyPhrase =
    avgCloud < 25 ? 'Mostly clear skies' : avgCloud < 65 ? 'Variable cloud cover' : 'Mostly cloudy skies';
  const rainPhrase =
    totalRain >= 1
      ? `with around ${formatPrecip(totalRain, precipUnit)} of rain expected`
      : totalRain >= 0.2
      ? 'with light passing drizzle possible'
      : 'and largely dry conditions';
  const windPhrase = peakWind >= 35 ? 'Breezy gusts at times.' : peakWind >= 20 ? 'Moderate breeze.' : 'Light winds.';

  return `${skyPhrase} ${rainPhrase}, ranging from ${formatTempWithUnit(minT, tempUnit)} to ${formatTempWithUnit(maxT, tempUnit)}. ${windPhrase}`;
}
