export type WeatherBackdropKey =
  | 'clear-day'
  | 'partly-cloudy'
  | 'rain'
  | 'night'
  | 'snow';

export interface WeatherCodeInfo {
  label: string;
  shortLabel: string;
  icon:
    | 'sun'
    | 'moon'
    | 'cloud-sun'
    | 'cloud-moon'
    | 'cloud'
    | 'fog'
    | 'drizzle'
    | 'rain'
    | 'heavy-rain'
    | 'snow'
    | 'thunder';
  backdropDay: WeatherBackdropKey;
  backdropNight: WeatherBackdropKey;
  isWet: boolean;
}

const CODE_MAP: Record<number, WeatherCodeInfo> = {
  0: {
    label: 'Clear sky',
    shortLabel: 'Clear',
    icon: 'sun',
    backdropDay: 'clear-day',
    backdropNight: 'night',
    isWet: false,
  },
  1: {
    label: 'Mainly clear',
    shortLabel: 'Mostly clear',
    icon: 'sun',
    backdropDay: 'clear-day',
    backdropNight: 'night',
    isWet: false,
  },
  2: {
    label: 'Partly cloudy',
    shortLabel: 'Partly cloudy',
    icon: 'cloud-sun',
    backdropDay: 'partly-cloudy',
    backdropNight: 'night',
    isWet: false,
  },
  3: {
    label: 'Overcast',
    shortLabel: 'Overcast',
    icon: 'cloud',
    backdropDay: 'partly-cloudy',
    backdropNight: 'night',
    isWet: false,
  },
  45: {
    label: 'Foggy',
    shortLabel: 'Fog',
    icon: 'fog',
    backdropDay: 'partly-cloudy',
    backdropNight: 'night',
    isWet: false,
  },
  48: {
    label: 'Depositing rime fog',
    shortLabel: 'Rime fog',
    icon: 'fog',
    backdropDay: 'snow',
    backdropNight: 'night',
    isWet: false,
  },
  51: {
    label: 'Light drizzle',
    shortLabel: 'Drizzle',
    icon: 'drizzle',
    backdropDay: 'rain',
    backdropNight: 'rain',
    isWet: true,
  },
  53: {
    label: 'Moderate drizzle',
    shortLabel: 'Drizzle',
    icon: 'drizzle',
    backdropDay: 'rain',
    backdropNight: 'rain',
    isWet: true,
  },
  55: {
    label: 'Dense drizzle',
    shortLabel: 'Dense drizzle',
    icon: 'rain',
    backdropDay: 'rain',
    backdropNight: 'rain',
    isWet: true,
  },
  56: {
    label: 'Light freezing drizzle',
    shortLabel: 'Freezing drizzle',
    icon: 'snow',
    backdropDay: 'snow',
    backdropNight: 'snow',
    isWet: true,
  },
  57: {
    label: 'Dense freezing drizzle',
    shortLabel: 'Freezing drizzle',
    icon: 'snow',
    backdropDay: 'snow',
    backdropNight: 'snow',
    isWet: true,
  },
  61: {
    label: 'Light rain',
    shortLabel: 'Light rain',
    icon: 'rain',
    backdropDay: 'rain',
    backdropNight: 'rain',
    isWet: true,
  },
  63: {
    label: 'Moderate rain',
    shortLabel: 'Rain',
    icon: 'rain',
    backdropDay: 'rain',
    backdropNight: 'rain',
    isWet: true,
  },
  65: {
    label: 'Heavy rain',
    shortLabel: 'Heavy rain',
    icon: 'heavy-rain',
    backdropDay: 'rain',
    backdropNight: 'rain',
    isWet: true,
  },
  66: {
    label: 'Light freezing rain',
    shortLabel: 'Freezing rain',
    icon: 'snow',
    backdropDay: 'snow',
    backdropNight: 'snow',
    isWet: true,
  },
  67: {
    label: 'Heavy freezing rain',
    shortLabel: 'Freezing rain',
    icon: 'snow',
    backdropDay: 'snow',
    backdropNight: 'snow',
    isWet: true,
  },
  71: {
    label: 'Light snow',
    shortLabel: 'Light snow',
    icon: 'snow',
    backdropDay: 'snow',
    backdropNight: 'snow',
    isWet: true,
  },
  73: {
    label: 'Moderate snow',
    shortLabel: 'Snow',
    icon: 'snow',
    backdropDay: 'snow',
    backdropNight: 'snow',
    isWet: true,
  },
  75: {
    label: 'Heavy snow',
    shortLabel: 'Heavy snow',
    icon: 'snow',
    backdropDay: 'snow',
    backdropNight: 'snow',
    isWet: true,
  },
  77: {
    label: 'Snow grains',
    shortLabel: 'Snow grains',
    icon: 'snow',
    backdropDay: 'snow',
    backdropNight: 'snow',
    isWet: true,
  },
  80: {
    label: 'Light rain showers',
    shortLabel: 'Showers',
    icon: 'drizzle',
    backdropDay: 'rain',
    backdropNight: 'rain',
    isWet: true,
  },
  81: {
    label: 'Rain showers',
    shortLabel: 'Showers',
    icon: 'rain',
    backdropDay: 'rain',
    backdropNight: 'rain',
    isWet: true,
  },
  82: {
    label: 'Heavy rain showers',
    shortLabel: 'Heavy showers',
    icon: 'heavy-rain',
    backdropDay: 'rain',
    backdropNight: 'rain',
    isWet: true,
  },
  85: {
    label: 'Light snow showers',
    shortLabel: 'Snow showers',
    icon: 'snow',
    backdropDay: 'snow',
    backdropNight: 'snow',
    isWet: true,
  },
  86: {
    label: 'Heavy snow showers',
    shortLabel: 'Snow showers',
    icon: 'snow',
    backdropDay: 'snow',
    backdropNight: 'snow',
    isWet: true,
  },
  95: {
    label: 'Thunderstorm',
    shortLabel: 'Thunder',
    icon: 'thunder',
    backdropDay: 'rain',
    backdropNight: 'rain',
    isWet: true,
  },
  96: {
    label: 'Thunderstorm with hail',
    shortLabel: 'Hail storm',
    icon: 'thunder',
    backdropDay: 'rain',
    backdropNight: 'rain',
    isWet: true,
  },
  99: {
    label: 'Severe thunderstorm',
    shortLabel: 'Severe storm',
    icon: 'thunder',
    backdropDay: 'rain',
    backdropNight: 'rain',
    isWet: true,
  },
};

const BACKDROP_URLS: Record<WeatherBackdropKey, string> = {
  'clear-day': '/src/assets/images/weather_clear_day_1798480617429.jpg',
  'partly-cloudy': '/src/assets/images/weather_partly_cloudy_1798480616751.jpg',
  rain: '/src/assets/images/weather_rain_overcast_1798480617795.jpg',
  night: '/src/assets/images/weather_clear_night_1798480617861.jpg',
  snow: '/src/assets/images/weather_snow_winter_1798480617703.jpg',
};

const BACKDROP_GRADIENTS: Record<WeatherBackdropKey, string> = {
  'clear-day': 'linear-gradient(135deg, #0b4a78 0%, #1d6fa5 50%, #3b82b6 100%)',
  'partly-cloudy': 'linear-gradient(135deg, #1f3347 0%, #334e68 55%, #486581 100%)',
  rain: 'linear-gradient(135deg, #1e293b 0%, #334155 55%, #1e3a5f 100%)',
  night: 'linear-gradient(135deg, #070d1b 0%, #0f1f3d 55%, #182b4d 100%)',
  snow: 'linear-gradient(135deg, #334155 0%, #475569 55%, #64748b 100%)',
};

export function getWeatherInfo(code: number, isDay = true): WeatherCodeInfo {
  const base = CODE_MAP[code] ?? CODE_MAP[2];
  if (!isDay && (base.icon === 'sun' || base.icon === 'cloud-sun')) {
    return {
      ...base,
      icon: base.icon === 'sun' ? 'moon' : 'cloud-moon',
    };
  }
  return base;
}

export function getBackdropImage(code: number, isDay: boolean): {
  url: string;
  fallbackGradient: string;
  key: WeatherBackdropKey;
} {
  const info = getWeatherInfo(code, isDay);
  const key = isDay ? info.backdropDay : info.backdropNight;
  return {
    url: BACKDROP_URLS[key],
    fallbackGradient: BACKDROP_GRADIENTS[key],
    key,
  };
}
