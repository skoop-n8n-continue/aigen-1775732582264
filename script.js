const WEATHER_CODES = {
    0: { desc: 'Clear sky', icon: '☀️', bg: 'sunny' },
    1: { desc: 'Mainly clear', icon: '🌤️', bg: 'sunny' },
    2: { desc: 'Partly cloudy', icon: '⛅', bg: 'cloudy' },
    3: { desc: 'Overcast', icon: '☁️', bg: 'cloudy' },
    45: { desc: 'Fog', icon: '🌫️', bg: 'cloudy' },
    48: { desc: 'Depositing rime fog', icon: '🌫️', bg: 'cloudy' },
    51: { desc: 'Light drizzle', icon: '🌦️', bg: 'rainy' },
    53: { desc: 'Moderate drizzle', icon: '🌦️', bg: 'rainy' },
    55: { desc: 'Dense drizzle', icon: '🌦️', bg: 'rainy' },
    61: { desc: 'Slight rain', icon: '🌧️', bg: 'rainy' },
    63: { desc: 'Moderate rain', icon: '🌧️', bg: 'rainy' },
    65: { desc: 'Heavy rain', icon: '🌧️', bg: 'rainy' },
    71: { desc: 'Slight snow fall', icon: '❄️', bg: 'snowy' },
    73: { desc: 'Moderate snow fall', icon: '❄️', bg: 'snowy' },
    75: { desc: 'Heavy snow fall', icon: '❄️', bg: 'snowy' },
    95: { desc: 'Thunderstorm', icon: '⛈️', bg: 'rainy' },
};

const DEFAULT_LOCATION = { lat: 40.7128, lon: -74.0060, name: 'New York City' };

async function init() {
    updateTime();
    setInterval(updateTime, 1000);

    try {
        const position = await getPosition();
        const weatherData = await fetchWeather(position.lat, position.lon);
        const locationName = await getLocationName(position.lat, position.lon);
        updateUI(weatherData, locationName || 'Current Location');
    } catch (error) {
        console.error('Error initializing:', error);
        // Fallback to New York
        const weatherData = await fetchWeather(DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lon);
        updateUI(weatherData, DEFAULT_LOCATION.name);
    }

    // Refresh weather every 30 minutes
    setInterval(async () => {
        try {
            const position = await getPosition();
            const weatherData = await fetchWeather(position.lat, position.lon);
            const locationName = await getLocationName(position.lat, position.lon);
            updateUI(weatherData, locationName || 'Current Location');
        } catch (e) {
            console.error('Refresh failed:', e);
        }
    }, 1800000);
}

function updateTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    document.getElementById('current-time').textContent = timeString;
}

function getPosition() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject('Geolocation not supported');
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
            (err) => reject(err),
            { timeout: 10000 }
        );
    });
}

async function fetchWeather(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Weather fetch failed');
    return await response.json();
}

async function getLocationName(lat, lon) {
    try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10`;
        const response = await fetch(url, {
            headers: { 'Accept-Language': 'en' }
        });
        const data = await response.json();
        return data.address.city || data.address.town || data.address.village || data.address.state;
    } catch (e) {
        return null;
    }
}

function updateUI(data, locationName) {
    const current = data.current;
    const daily = data.daily;
    const code = current.weather_code;
    const weatherInfo = WEATHER_CODES[code] || { desc: 'Unknown', icon: '❓', bg: 'cloudy' };

    // Update current weather
    document.getElementById('location-name').textContent = locationName;
    document.getElementById('current-temp').textContent = Math.round(current.temperature_2m);
    document.getElementById('weather-icon').textContent = weatherInfo.icon;
    document.getElementById('weather-description').textContent = weatherInfo.desc;
    document.getElementById('humidity').textContent = `${current.relative_humidity_2m}%`;
    document.getElementById('wind-speed').textContent = `${current.wind_speed_10m} km/h`;
    document.getElementById('feels-like').textContent = `${Math.round(current.apparent_temperature)}°C`;

    // Update Background
    setBackground(weatherInfo.bg);

    // Update Forecast
    const forecastList = document.getElementById('forecast-list');
    forecastList.innerHTML = '';

    for (let i = 1; i < 6; i++) {
        const date = new Date(daily.time[i]);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const fCode = daily.weather_code[i];
        const fInfo = WEATHER_CODES[fCode] || { icon: '❓' };

        const item = document.createElement('div');
        item.className = 'forecast-item';
        item.innerHTML = `
            <span class="f-day">${dayName}</span>
            <span class="f-icon">${fInfo.icon}</span>
            <span class="f-temp">
                <span class="high">${Math.round(daily.temperature_2m_max[i])}°</span>
                <span class="low">${Math.round(daily.temperature_2m_min[i])}°</span>
            </span>
        `;
        forecastList.appendChild(item);
    }
}

function setBackground(type) {
    const app = document.getElementById('app');
    const images = {
        sunny: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80',
        cloudy: 'https://images.unsplash.com/photo-1483977399921-6cf381c85ac8?auto=format&fit=crop&w=1920&q=80',
        rainy: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=1920&q=80',
        snowy: 'https://images.unsplash.com/photo-1478265409131-1f65c88f965c?auto=format&fit=crop&w=1920&q=80',
        hero: 'https://skoop-dev-code-agent.s3.us-east-1.amazonaws.com/skoop-n8n-continue%2Faigen-1775732582264%2Fassets%2Fweather_app_hero-1775732665800.png'
    };

    const bgUrl = images[type] || images.hero;
    app.style.backgroundImage = `url('${bgUrl}')`;
}

init();
