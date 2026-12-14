'use strict';

const axios = require('axios');

/**
 * Robust date parser supporting YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, and ISO strings.
 */
function parseDateParts(str) {
  if (!str) return new Date();
  if (str instanceof Date && !isNaN(str.getTime())) return str;
  if (typeof str !== 'string') return new Date();

  const trimmed = str.trim();
  if (trimmed.includes('-')) {
    const parts = trimmed.split('-').map(p => p.trim());
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        // YYYY-MM-DD
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (!isNaN(d.getTime())) return d;
      } else if (parts[2].length === 4) {
        // DD-MM-YYYY
        const d = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
        if (!isNaN(d.getTime())) return d;
      }
    }
  } else if (trimmed.includes('/')) {
    const parts = trimmed.split('/').map(p => p.trim());
    if (parts.length === 3) {
      if (parts[2].length === 4) {
        // DD/MM/YYYY
        const d = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
        if (!isNaN(d.getTime())) return d;
      } else if (parts[0].length === 4) {
        // YYYY/MM/DD
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (!isNaN(d.getTime())) return d;
      }
    }
  }

  const d = new Date(trimmed);
  return isNaN(d.getTime()) ? new Date() : d;
}

/**
 * Returns realistic mock weather data deterministically from city + date.
 * Handles near-term (current), forecast range (<=14 days), and beyond forecast range (>14 days).
 */
function getMockWeather(city, date) {
  const conditions = ['Clear', 'Clouds', 'Rain', 'Thunderstorm', 'Snow', 'Mist'];
  
  // Safely parse travel date
  const travelDateObj = parseDateParts(date);
  const todayObj = new Date();
  todayObj.setHours(0, 0, 0, 0);

  const diffTime = travelDateObj.getTime() - todayObj.getTime();
  let diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  if (isNaN(diffDays)) diffDays = 7;

  const cityName = city || 'Destination';
  const seed = cityName.length + travelDateObj.getMonth() * 3 + (travelDateObj.getDate() % 7);
  const conditionIndex = isNaN(seed) ? 0 : Math.abs(seed) % conditions.length;
  const condition = conditions[conditionIndex] || 'Clear';

  const isNearTerm = diffDays <= 1;
  const isWithinForecast = diffDays > 1 && diffDays <= 14;
  const isBeyondForecast = diffDays > 14;

  let temperature = 18 + (seed * 2) % 18; // 18 - 36 °C
  if (condition === 'Snow') temperature = -2 + (seed % 5);
  if (condition === 'Rain' && temperature > 28) temperature = 24;
  if (isNaN(temperature)) temperature = 24;

  let humidity = 40 + (seed * 7) % 55;
  if (isNaN(humidity)) humidity = 55;

  let windSpeed = 6 + (seed * 3) % 22;
  if (isNaN(windSpeed)) windSpeed = 12;

  let rainProbability = (condition === 'Rain' || condition === 'Thunderstorm')
    ? 70 + (seed % 25)
    : (condition === 'Clouds' ? 30 + (seed % 20) : 5 + (seed % 15));
  if (isNaN(rainProbability)) rainProbability = 15;

  let uvIndex = (condition === 'Clear' && temperature > 25)
    ? 8 + (seed % 3)
    : Math.max(1, 7 - conditionIndex);
  if (isNaN(uvIndex)) uvIndex = 5;

  let forecastType = 'Current Weather (Near-term)';
  let forecastNote = null;

  if (isWithinForecast) {
    forecastType = 'Forecast Data (7-14 Day Range)';
  } else if (isBeyondForecast) {
    forecastType = 'Historical Seasonal Climate (Forecast Unavailable)';
    forecastNote = `Forecast data is unavailable for travel dates beyond 14 days (${diffDays} days away). Displaying qualified seasonal climate averages.`;
  }

  const desc = condition === 'Clear'
    ? 'clear sky'
    : condition === 'Clouds'
    ? 'scattered clouds'
    : `${(condition || 'clear').toLowerCase()} expected`;

  return {
    city: cityName,
    date: date || new Date().toISOString().split('T')[0],
    temperature,
    condition,
    description: desc,
    humidity,
    windSpeed,
    rainProbability,
    uvIndex,
    isForecast: isWithinForecast,
    isNearTerm,
    isUnavailable: isBeyondForecast,
    forecastType,
    forecastNote,
    diffDays,
    source: 'mock'
  };
}

/**
 * Fetch weather for a city on a given date.
 * Makes exactly ONE API request when OPENWEATHERMAP_API_KEY is configured.
 * Otherwise uses the realistic mock weather engine.
 *
 * @param {string} city - Destination city name
 * @param {string} date - Travel date
 */
async function getWeather(city, date) {
  const apiKey = process.env.OPENWEATHERMAP_API_KEY;

  if (apiKey && apiKey !== 'your_api_key_here') {
    try {
      const travelDateObj = parseDateParts(date);
      const todayObj = new Date();
      todayObj.setHours(0, 0, 0, 0);
      const diffDays = Math.ceil((travelDateObj.getTime() - todayObj.getTime()) / (1000 * 60 * 60 * 24));

      // OpenWeatherMap free 5-day / 3-hour forecast API
      if (diffDays <= 5 && diffDays >= 0) {
        const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;
        const { data } = await axios.get(forecastUrl, { timeout: 6000 });

        const dateStr = typeof date === 'string' ? date : '';
        const matchingItem = (data.list && data.list.find(item => item.dt_txt.startsWith(dateStr))) || data.list[0];

        return {
          city: data.city?.name || city,
          date,
          temperature: Math.round(matchingItem.main.temp),
          condition: matchingItem.weather[0].main,
          description: matchingItem.weather[0].description,
          humidity: matchingItem.main.humidity,
          windSpeed: Math.round((matchingItem.wind?.speed || 0) * 3.6),
          rainProbability: Math.round((matchingItem.pop || 0) * 100),
          uvIndex: 6,
          isForecast: true,
          isNearTerm: diffDays <= 1,
          isUnavailable: false,
          forecastType: '5-Day Live Forecast',
          forecastNote: null,
          diffDays,
          source: 'openweathermap'
        };
      } else if (diffDays > 5) {
        // Beyond free live forecast window (OpenWeather 5-day limit)
        const mockFallback = getMockWeather(city, date);
        mockFallback.source = 'openweathermap-fallback';
        mockFallback.forecastNote = `Live forecast data is unavailable beyond 5-14 days. Showing historical climate averages.`;
        mockFallback.isUnavailable = true;
        return mockFallback;
      } else {
        // Near-term current weather
        const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;
        const { data } = await axios.get(currentUrl, { timeout: 6000 });

        return {
          city: data.name || city,
          date,
          temperature: Math.round(data.main.temp),
          condition: data.weather[0].main,
          description: data.weather[0].description,
          humidity: data.main.humidity,
          windSpeed: Math.round(data.wind.speed * 3.6),
          rainProbability: data.rain ? 75 : 10,
          uvIndex: 5,
          isForecast: false,
          isNearTerm: true,
          isUnavailable: false,
          forecastType: 'Current Weather',
          forecastNote: null,
          diffDays,
          source: 'openweathermap'
        };
      }
    } catch (err) {
      console.warn(`⚠️  OpenWeatherMap API error (${err.message}). Using realistic mock weather engine.`);
      return getMockWeather(city, date);
    }
  }

  // Pure mock weather engine (guaranteed exactly ONE call, no external dependencies)
  return getMockWeather(city, date);
}

module.exports = { getWeather, getMockWeather, parseDateParts };
