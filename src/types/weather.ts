export type WeatherModel = 'weathernext3' | 'standard';

export type TempUnit = 'c' | 'f';
export type WindUnit = 'kmh' | 'mph';
export type PrecipUnit = 'mm' | 'in';
export type TimeFormat = '24h' | '12h';
export type ThemeMode = 'light' | 'dark';

export interface SavedLocation {
  id: string;
  name: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  isHome?: boolean;
}

export interface UserPreferences {
  tempUnit: TempUnit;
  windUnit: WindUnit;
  precipUnit: PrecipUnit;
  timeFormat: TimeFormat;
  theme: ThemeMode;
  model: WeatherModel;
}

export interface HourlyPoint {
  time: string; // ISO local timestamp e.g. "2026-12-28T14:00"
  dateKey: string; // "2026-12-28"
  hour: number; // 0-23
  isDay: boolean;
  temperature: number; // °C (active model)
  tempP10: number | null; // °C (WeatherNext 3 10th percentile)
  tempP90: number | null; // °C (WeatherNext 3 90th percentile)
  apparentTemperature: number; // °C
  standardTemperature: number; // °C (best_match baseline)
  weatherNextTemperature: number | null; // °C
  humidity: number; // %
  dewPoint: number; // °C
  precipitation: number; // mm
  rain: number; // mm
  snowfall: number; // cm
  precipitationProbability: number | null; // %
  weatherCode: number; // WMO code
  cloudCover: number; // %
  pressureMsl: number; // hPa
  windSpeed: number; // km/h
  windDirection: number; // degrees
  windGusts: number | null; // km/h
  uvIndex: number | null;
  visibility: number | null; // meters
}

export interface DailySummary {
  dateKey: string; // "2026-12-28"
  label: string; // "Today", "Tomorrow", or weekday name
  shortDate: string; // "Dec 28"
  weatherCode: number;
  tempMin: number; // °C
  tempMax: number; // °C
  precipTotal: number; // mm
  precipProbMax: number; // %
  windMax: number; // km/h
  gustMax: number | null; // km/h
  uvMax: number | null;
  humidityAvg: number; // %
  sunrise: string | null; // ISO local timestamp
  sunset: string | null; // ISO local timestamp
  hours: HourlyPoint[];
}

export interface ForecastPayload {
  location: SavedLocation;
  timezone: string;
  timezoneAbbreviation: string;
  utcOffsetSeconds: number;
  elevation: number;
  fetchedAt: string;
  currentLocalIso: string; // Current hour key at location
  weathernextAvailable: boolean;
  hourly: HourlyPoint[];
  daily: DailySummary[];
  /** Raw model arrays stored so toggling between WeatherNext 3 and Standard is instant */
  hourlyByModel: {
    weathernext3: HourlyPoint[];
    standard: HourlyPoint[];
  };
}

export interface GeocodingResult {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  country_code?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  population?: number;
}
