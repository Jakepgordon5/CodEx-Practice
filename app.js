const map = L.map('map').setView([40.742, -73.98], 12);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

const state = {
  restaurants: [],
  markers: [],
};

const boroughFilter = document.getElementById('boroughFilter');
const providerFilter = document.getElementById('providerFilter');
const openOnly = document.getElementById('openOnly');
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
    direct: '#facc15'
  }[provider] || '#93c5fd';
}

function providerLabel(provider) {
  return {
    resy: 'Resy',
    opentable: 'OpenTable',
    tock: 'Tock',
    direct: 'Website'
  }[provider] || 'Reservation site';
}

function buildReservationUrl(restaurant) {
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

function applyFilters() {
  const borough = boroughFilter.value;
  const provider = providerFilter.value;
  const onlyOpen = openOnly.checked;

  const filtered = state.restaurants.filter((r) => {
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
      ${r.neighborhood}, ${r.borough}<br />
      Provider: ${providerLabel(r.provider)}<br />
      <a href="${reservationUrl}" target="_blank" rel="noopener noreferrer">${bookingLabel}</a>
    `);

    state.markers.push(dot);

    const li = document.createElement('li');
    li.innerHTML = `
      <h3>${r.name}</h3>
      <p>${r.neighborhood}, ${r.borough}</p>
      <p>${isOpenNow(r.availability) ? 'Open now' : 'Closed now'} · ${providerLabel(r.provider)}</p>
      <a href="${reservationUrl}" target="_blank" rel="noopener noreferrer">${bookingLabel}</a>
    `;
    results.appendChild(li);
  });

  status.textContent = `${filtered.length} of ${state.restaurants.length} spots match current filters.`;
}

async function init() {
  const response = await fetch('data/reservations.json');
  const data = await response.json();
  state.restaurants = data.restaurants;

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

  applyFilters();
}

init().catch((err) => {
  status.textContent = 'Failed to load reservations data.';
  console.error(err);
});
