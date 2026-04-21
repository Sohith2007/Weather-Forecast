import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Title,
  Tooltip,
  BarElement,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import '../App.css';
import { fetchWeatherBundle } from '../services/weatherService';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const lineOptions = {
  responsive: true,
  plugins: {
    legend: { position: 'top' },
    title: { display: true, text: 'Temperature Trend (5 Day History + Current)' },
  },
};

const barOptions = {
  responsive: true,
  plugins: {
    legend: { position: 'top' },
    title: { display: true, text: 'Humidity Comparison' },
  },
};

function formatLabelFromUnix(unixSeconds) {
  if (!unixSeconds) {
    return 'N/A';
  }

  return new Date(unixSeconds * 1000).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function WeatherDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [city, setCity] = useState('Hyderabad');
  const [locationNotice, setLocationNotice] = useState('');
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadWeather = useCallback(async (searchCity) => {
    setLoading(true);
    setError('');

    try {
      const data = await fetchWeatherBundle(searchCity);
      setWeatherData(data);
    } catch (loadError) {
      setWeatherData(null);
      setError(loadError.message || 'Failed to load weather data.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDefaultWeather = useCallback((message) => {
    if (message) {
      setLocationNotice(message);
    }

    setCity('Hyderabad');
    loadWeather('Hyderabad');
  }, [loadWeather]);

  const handleGeolocationSuccess = useCallback((position) => {
    const { latitude, longitude } = position.coords;
    const detectedLocation = { latitude, longitude };

    setLocationNotice('Using your current location.');
    loadWeather(detectedLocation);
  }, [loadWeather]);

  const handleGeolocationFailure = useCallback(() => {
    loadDefaultWeather('Location access was denied or unavailable. Showing Hyderabad instead.');
  }, [loadDefaultWeather]);

  function handleSubmit(event) {
    event.preventDefault();
    if (!city.trim()) {
      setError('Please enter a city name.');
      return;
    }
    loadWeather(city);
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  useEffect(() => {
    if (!navigator.geolocation) {
      handleGeolocationFailure();
      return;
    }

    navigator.geolocation.getCurrentPosition(handleGeolocationSuccess, handleGeolocationFailure, {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 300000,
    });
  }, [handleGeolocationFailure, handleGeolocationSuccess]);

  const chartData = useMemo(() => {
    if (!weatherData) {
      return null;
    }

    const historicalPoints = weatherData.historical.map((item) => ({
      label: formatLabelFromUnix(item.dt),
      temp: item.temp,
      humidity: item.humidity,
    }));

    const labels = [...historicalPoints.map((item) => item.label), 'Current'];

    const lineData = {
      labels,
      datasets: [
        {
          label: 'Temperature (deg C)',
          data: [
            ...historicalPoints.map((item) => item.temp),
            weatherData.current.temperature,
          ],
          borderColor: '#0077b6',
          backgroundColor: 'rgba(0, 119, 182, 0.25)',
          tension: 0.35,
          pointRadius: 4,
        },
      ],
    };

    const humidityData = {
      labels,
      datasets: [
        {
          label: 'Humidity (%)',
          data: [
            ...historicalPoints.map((item) => item.humidity),
            weatherData.current.humidity,
          ],
          backgroundColor: [
            '#90e0ef',
            '#48cae4',
            '#00b4d8',
            '#0096c7',
            '#0077b6',
            '#023e8a',
          ],
        },
      ],
    };

    return { lineData, humidityData };
  }, [weatherData]);

  return (
    <div className="weather-page">
      <div className="weather-card">
        <div className="dashboard-header">
          <div>
            <h1>Weather Dashboard</h1>
            <p className="subtitle">Current and historical weather from WeatherAPI MCP</p>
          </div>
          <div className="dashboard-actions">
            <span className="user-pill">{user?.name || user?.email}</span>
            <button type="button" className="logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="search-form">
          <input
            type="text"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="Enter city name"
            aria-label="City name"
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Loading...' : 'Get Weather'}
          </button>
        </form>

        {locationNotice ? <p className="location-note">{locationNotice}</p> : null}

        {error ? <p className="error-text">{error}</p> : null}

        {weatherData ? (
          <>
            <section className="current-weather">
              <h2>{weatherData.location}</h2>
              <div className="stats-grid">
                <article>
                  <h3>{weatherData.current.temperature} deg C</h3>
                  <p>Temperature</p>
                </article>
                <article>
                  <h3>{weatherData.current.feelsLike} deg C</h3>
                  <p>Feels Like</p>
                </article>
                <article>
                  <h3>{weatherData.current.humidity}%</h3>
                  <p>Humidity</p>
                </article>
                <article>
                  <h3>{weatherData.current.windSpeed} km/h</h3>
                  <p>Wind Speed</p>
                </article>
                <article>
                  <h3>{weatherData.current.aqi.value ?? 'N/A'}</h3>
                  <p>AQI (Calculated)</p>
                </article>
              </div>
              <p className="weather-summary">
                {weatherData.current.weather} - {weatherData.current.description}
              </p>
              <p className="weather-summary">
                PM2.5: {weatherData.current.aqi.pm2_5?.toFixed(1) ?? 'N/A'} ug/m3 | PM10:{' '}
                {weatherData.current.aqi.pm10?.toFixed(1) ?? 'N/A'} ug/m3 | O3:{' '}
                {weatherData.current.aqi.o3?.toFixed(1) ?? 'N/A'} ug/m3
              </p>
            </section>

            {chartData ? (
              <section className="charts-grid">
                <article className="chart-card">
                  <Line data={chartData.lineData} options={lineOptions} />
                </article>
                <article className="chart-card">
                  <Bar data={chartData.humidityData} options={barOptions} />
                </article>
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}

export default WeatherDashboard;