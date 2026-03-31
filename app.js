const map = L.map('map').setView([40.742, -73.98], 12);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

const state = {
  restaurants: [],
  markers: [],
  usingGooglePlaces: false,
  google: {
    loaded: false,
    loading: false,
    placesService: null,
  }
};

const boroughFilter = document.getElementById('boroughFilter');
const providerFilter = document.getElementById('providerFilter');
const openOnly = document.getElementById('openOnly');
const googleApiKey = document.getElementById('googleApiKey');
const loadGoogleBtn = document.getElementById('loadGoogleBtn');
const results = document.getElementById('results');
const status = document.getElementById('status');

function getCurrentETWeekdayAndMinutes() {
  const now = new Date();
  const dayName = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    timeZone: 'America/New_York'
  }).format(now).toLowerCase();

  const hm = new Intl.DateTimeFormat('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/New_York'
  }).format(now);

  const [hour, minute] = hm.split(':').map(Number);
  return { dayName, minutes: hour * 60 + minute };
}

function parseMinutes(v) {
  const [h, m] = v.split(':').map(Number);
  return h * 60 + m;
}

function isOpenNow(restaurant) {
  if (state.usingGooglePlaces) {
    return Boolean(restaurant.openNow);
  }

  const { dayName, minutes } = getCurrentETWeekdayAndMinutes();
  const today = restaurant.availability?.[dayName];
function isOpenNow(availability) {
  const { dayName, minutes } = getCurrentETWeekdayAndMinutes();
  const today = availability[dayName];
  if (!today || !today.open || !today.close) {
    return false;
  }

  return minutes >= parseMinutes(today.open) && minutes <= parseMinutes(today.close);
}

function markerColor(provider) {
  return {
    resy: '#2dc4b2',
    opentable: '#f97316',
    tock: '#a78bfa',
    direct: '#facc15',
    google: '#65a8ff'
    direct: '#facc15'
  }[provider] || '#93c5fd';
}

function providerLabel(provider) {
  return {
    resy: 'Resy',
    opentable: 'OpenTable',
    tock: 'Tock',
    direct: 'Website',
    google: 'Google Maps'
    direct: 'Website'
  }[provider] || 'Reservation site';
}

function buildReservationUrl(restaurant) {
  if (restaurant.provider === 'direct' || restaurant.provider === 'google') {
  if (restaurant.provider === 'direct') {
    return restaurant.url;
  }

  const query = encodeURIComponent(`${restaurant.name} ${restaurant.neighborhood} NYC`);
  const searchUrls = {
    resy: `https://resy.com/cities/new-york-ny/search?query=${query}`,
    opentable: `https://www.opentable.com/s?term=${query}`,
    tock: `https://www.exploretock.com/search?city=New%20York&query=${query}`
  };

  return searchUrls[restaurant.provider] || restaurant.url;
}

function clearMarkers() {
  state.markers.forEach((m) => m.remove());
  state.markers = [];
}

function refreshBoroughOptions() {
  boroughFilter.innerHTML = '<option value="all">All boroughs</option>';
  const boroughs = [...new Set(state.restaurants.map((r) => r.borough || 'Other'))].sort();
  boroughs.forEach((b) => {
    const opt = document.createElement('option');
    opt.value = b;
    opt.textContent = b;
    boroughFilter.appendChild(opt);
  });
}

function applyFilters() {
  const borough = boroughFilter.value;
  const provider = providerFilter.value;
  const onlyOpen = openOnly.checked;

  const filtered = state.restaurants.filter((r) => {
    if (borough !== 'all' && (r.borough || 'Other') !== borough) return false;
    if (provider !== 'all' && r.provider !== provider) return false;
    if (onlyOpen && !isOpenNow(r)) return false;
    if (borough !== 'all' && r.borough !== borough) return false;
    if (provider !== 'all' && r.provider !== provider) return false;
    if (onlyOpen && !isOpenNow(r.availability)) return false;
    return true;
  });

  clearMarkers();
  results.innerHTML = '';

  filtered.forEach((r) => {
    const reservationUrl = buildReservationUrl(r);
    const bookingLabel = `View on ${providerLabel(r.provider)}`;

    const dot = L.circleMarker([r.lat, r.lng], {
      radius: 8,
      color: markerColor(r.provider),
      fillOpacity: 0.9,
      weight: 2
    }).addTo(map);

    dot.bindPopup(`
      <strong>${r.name}</strong><br />
      ${(r.neighborhood || 'Unknown area')}, ${(r.borough || 'Other')}<br />
      ${r.neighborhood}, ${r.borough}<br />
      Provider: ${providerLabel(r.provider)}<br />
      <a href="${reservationUrl}" target="_blank" rel="noopener noreferrer">${bookingLabel}</a>
    `);

    state.markers.push(dot);

    const li = document.createElement('li');
    li.innerHTML = `
      <h3>${r.name}</h3>
      <p>${r.neighborhood || 'Unknown area'}, ${r.borough || 'Other'}</p>
      <p>${isOpenNow(r) ? 'Open now' : 'Closed now'} · ${providerLabel(r.provider)}</p>
      <p>${r.neighborhood}, ${r.borough}</p>
      <p>${isOpenNow(r.availability) ? 'Open now' : 'Closed now'} · ${providerLabel(r.provider)}</p>
      <a href="${reservationUrl}" target="_blank" rel="noopener noreferrer">${bookingLabel}</a>
    `;
    results.appendChild(li);
  });

  status.textContent = `${filtered.length} of ${state.restaurants.length} spots match current filters.`;
}

function loadGoogleScript(apiKey) {
  if (state.google.loaded) {
    return Promise.resolve();
  }

  if (state.google.loading) {
    return new Promise((resolve) => {
      const checkLoaded = setInterval(() => {
        if (state.google.loaded) {
          clearInterval(checkLoaded);
          resolve();
        }
      }, 150);
    });
  }

  state.google.loading = true;

  return new Promise((resolve, reject) => {
    window.__googlePlacesInit = () => {
      state.google.loaded = true;
      state.google.loading = false;
      resolve();
    };

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places&callback=__googlePlacesInit`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      state.google.loading = false;
      reject(new Error('Failed to load Google Maps script.'));
    };

    document.head.appendChild(script);
  });
}

function inferBorough(vicinity = '') {
  const v = vicinity.toLowerCase();
  if (v.includes('manhattan')) return 'Manhattan';
  if (v.includes('brooklyn')) return 'Brooklyn';
  if (v.includes('queens')) return 'Queens';
  if (v.includes('bronx')) return 'Bronx';
  if (v.includes('staten island')) return 'Staten Island';
  return 'Other';
}

function latLngToGoogleLatLng(latlng) {
  return new google.maps.LatLng(latlng.lat, latlng.lng);
}

function fetchNearbyPlacesAllPages(request) {
  return new Promise((resolve, reject) => {
    const collected = [];

    const runSearch = (isNextPage = false) => {
      const callback = (resultsPage, status, pagination) => {
        if (
          status !== google.maps.places.PlacesServiceStatus.OK &&
          status !== google.maps.places.PlacesServiceStatus.ZERO_RESULTS
        ) {
          reject(new Error(`Google Places failed with status: ${status}`));
          return;
        }

        if (resultsPage && resultsPage.length) {
          collected.push(...resultsPage);
        }

        if (pagination && pagination.hasNextPage) {
          setTimeout(() => pagination.nextPage(), 2200);
          return;
        }

        resolve(collected);
      };

      if (isNextPage) {
        return;
      }

      state.google.placesService.nearbySearch(request, callback);
    };

    runSearch();
  });
}

async function loadGooglePlacesForViewport() {
  const bounds = map.getBounds();
  const center = bounds.getCenter();

  const radiusMeters = Math.min(
    center.distanceTo(bounds.getNorthEast()),
    50000
  );

  const request = {
    location: latLngToGoogleLatLng(center),
    radius: Math.max(radiusMeters, 500),
    type: 'restaurant'
  };

  const collected = await fetchNearbyPlacesAllPages(request);

  state.restaurants = collected
    .filter((p) => p.geometry?.location)
    .slice(0, 180)
    .map((p) => ({
      name: p.name,
      borough: inferBorough(p.vicinity),
      neighborhood: p.vicinity || 'NYC',
      provider: 'google',
      url: `https://www.google.com/maps/place/?q=place_id:${p.place_id}`,
      lat: p.geometry.location.lat(),
      lng: p.geometry.location.lng(),
      openNow: p.opening_hours?.open_now ?? false
    }));

  state.usingGooglePlaces = true;
  refreshBoroughOptions();
  applyFilters();
}

async function handleLoadGoogleClick() {
  const apiKey = googleApiKey.value.trim();
  if (!apiKey) {
    status.textContent = 'Enter a Google API key first.';
    return;
  }

  loadGoogleBtn.disabled = true;
  status.textContent = 'Loading Google Places API and fetching restaurants in current map view...';

  try {
    await loadGoogleScript(apiKey);

    if (!state.google.placesService) {
      const tempContainer = document.createElement('div');
      state.google.placesService = new google.maps.places.PlacesService(tempContainer);
    }

    await loadGooglePlacesForViewport();
    status.textContent = `Loaded ${state.restaurants.length} places from Google Maps in this viewport.`;
  } catch (err) {
    status.textContent = err.message;
    console.error(err);
  } finally {
    loadGoogleBtn.disabled = false;
  }
}

async function init() {
  const response = await fetch('data/reservations.json');
  const data = await response.json();
  state.restaurants = data.restaurants;

  refreshBoroughOptions();
  const boroughs = [...new Set(state.restaurants.map((r) => r.borough))].sort();
  boroughs.forEach((b) => {
    const opt = document.createElement('option');
    opt.value = b;
    opt.textContent = b;
    boroughFilter.appendChild(opt);
  });

  boroughFilter.addEventListener('change', applyFilters);
  providerFilter.addEventListener('change', applyFilters);
  openOnly.addEventListener('change', applyFilters);
  loadGoogleBtn.addEventListener('click', handleLoadGoogleClick);

  applyFilters();
}

init().catch((err) => {
  status.textContent = 'Failed to load reservations data.';
  console.error(err);
});
