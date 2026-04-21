const API_BASE_URL = 'https://api.weatherapi.com/v1';

function getApiKey() {
  const apiKey =
    import.meta.env.VITE_WEATHERAPI_MCP_KEY ||
    import.meta.env.VITE_WEATHERAPI_KEY;

  if (!apiKey) {
    throw new Error('Missing API key. Add VITE_WEATHERAPI_MCP_KEY to your .env file.');
  }

  return apiKey;
}

function buildWeatherQuery(location) {
  if (typeof location === 'string') {
    return location.trim();
  }

  if (location && typeof location === 'object') {
    const { latitude, longitude, city } = location;

    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      return `${latitude},${longitude}`;
    }

    if (typeof city === 'string') {
      return city.trim();
    }
  }

  return '';
}

async function fetchJson(url) {
  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok) {
    const message = data?.error?.message || data?.message || 'Unable to fetch weather data.';
    throw new Error(message);
  }

  return data;
}

function getDateStringForPreviousDay(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().split('T')[0];
}

function calculateSubIndex(cp, breakpoints) {
  if (cp === null || cp === undefined) {
    return null;
  }

  for (const bp of breakpoints) {
    if (cp >= bp.cLow && cp <= bp.cHigh) {
      return Math.round(
        ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (cp - bp.cLow) + bp.iLow
      );
    }
  }

  return null;
}

function calculateAqiFromPm25(pm25) {
  const breakpoints = [
    { cLow: 0.0, cHigh: 12.0, iLow: 0, iHigh: 50 },
    { cLow: 12.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
    { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
    { cLow: 55.5, cHigh: 150.4, iLow: 151, iHigh: 200 },
    { cLow: 150.5, cHigh: 250.4, iLow: 201, iHigh: 300 },
    { cLow: 250.5, cHigh: 500.4, iLow: 301, iHigh: 500 },
  ];

  return calculateSubIndex(pm25, breakpoints);
}

function calculateAqiFromPm10(pm10) {
  const breakpoints = [
    { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
    { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
    { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
    { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
    { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
    { cLow: 425, cHigh: 604, iLow: 301, iHigh: 500 },
  ];

  return calculateSubIndex(pm10, breakpoints);
}

function calculateOverallAqi(airQuality) {
  const pm25SubIndex = calculateAqiFromPm25(airQuality.pm2_5 ?? null);
  const pm10SubIndex = calculateAqiFromPm10(airQuality.pm10 ?? null);

  if (pm25SubIndex === null && pm10SubIndex === null) {
    return null;
  }

  return Math.max(pm25SubIndex ?? 0, pm10SubIndex ?? 0);
}

async function getCurrentWeather(location) {
  const apiKey = getApiKey();
  const query = buildWeatherQuery(location);

  if (!query) {
    throw new Error('Please provide a city name or valid coordinates.');
  }

  const encodedQuery = encodeURIComponent(query);
  const url = `${API_BASE_URL}/current.json?key=${apiKey}&q=${encodedQuery}&aqi=yes`;

  const data = await fetchJson(url);
  const airQuality = data.current?.air_quality || {};
  const calculatedAqi = calculateOverallAqi(airQuality);

  return {
    location: `${data.location.name}, ${data.location.country}`,
    city: data.location.name,
    temperature: Number(data.current.temp_c.toFixed(1)),
    feelsLike: Number(data.current.feelslike_c.toFixed(1)),
    humidity: data.current.humidity,
    pressure: data.current.pressure_mb,
    weather: data.current.condition?.text || 'Unknown',
    description: data.current.condition?.text || 'No description',
    windSpeed: Number(data.current.wind_kph.toFixed(1)),
    timestamp: data.location.localtime_epoch,
    aqi: {
      value: calculatedAqi,
      gbDefraIndex: airQuality['gb-defra-index'] ?? null,
      pm2_5: airQuality.pm2_5 ?? null,
      pm10: airQuality.pm10 ?? null,
      co: airQuality.co ?? null,
      no2: airQuality.no2 ?? null,
      o3: airQuality.o3 ?? null,
    },
  };
}

async function getHistoricalWeather(location, days = 5) {
  const apiKey = getApiKey();
  const query = buildWeatherQuery(location);

  if (!query) {
    throw new Error('Please provide a city name or valid coordinates.');
  }

  const requests = [];
  for (let i = days; i >= 1; i -= 1) {
    const date = getDateStringForPreviousDay(i);
    const url = `${API_BASE_URL}/history.json?key=${apiKey}&q=${encodeURIComponent(query)}&dt=${date}`;

    requests.push(
      fetchJson(url)
        .then((data) => {
          const day = data?.forecast?.forecastday?.[0];

          if (!day) {
            return {
              dt: null,
              temp: null,
              humidity: null,
            };
          }

          return {
            dt: day.date_epoch,
            temp: Number(day.day.avgtemp_c.toFixed(1)),
            humidity: Number(day.day.avghumidity.toFixed(0)),
          };
        })
        .catch(() => ({ dt: null, temp: null, humidity: null }))
    );
  }

  return Promise.all(requests);
}

export async function fetchWeatherBundle(location) {
  const current = await getCurrentWeather(location);
  const historical = await getHistoricalWeather(location, 5);

  return {
    location: current.location,
    current,
    historical,
  };
}
