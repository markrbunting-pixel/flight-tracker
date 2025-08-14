// app.js

// Airport database (assume this is in a separate file, airports.js)
const airports = {
  "LHR": { lat: 51.4700, lon: -0.4543 },
  "LGW": { lat: 51.1537, lon: -0.1821 },
  "CDG": { lat: 49.0097, lon: 2.5479 },
  "ORY": { lat: 48.7262, lon: 2.3652 },
  "AMS": { lat: 52.3105, lon: 4.7683 },
  "JFK": { lat: 40.6413, lon: -73.7781 },
  "LAX": { lat: 33.9416, lon: -118.4085 },
  "MIA": { lat: 25.7959, lon: -80.2871 },
  "ORD": { lat: 41.9742, lon: -87.9073 },
  "SFO": { lat: 37.6213, lon: -122.3790 },
  "MCO": { lat: 28.4294, lon: -81.3089 },
  "HND": { lat: 35.5494, lon: 139.7798 },
  "NRT": { lat: 35.7647, lon: 140.3860 },
  "KIX": { lat: 34.4273, lon: 135.2440 },
  "ITM": { lat: 34.7855, lon: 135.4382 },
  "FUK": { lat: 33.5859, lon: 130.4500 },
  "CTS": { lat: 42.7752, lon: 141.6923 },
  "OKA": { lat: 26.1958, lon: 127.6459 },
  "KOJ": { lat: 31.8033, lon: 130.7169 },
  "NGS": { lat: 32.9169, lon: 129.9140 },
  "HIJ": { lat: 34.4361, lon: 132.9194 },
  "SDJ": { lat: 38.1397, lon: 140.9170 },
  "KUH": { lat: 43.0410, lon: 144.1920 },
  // ... rest of the airports from the original file
};

// Airline color map for a cleaner lookup
const airlineColors = {
  "AA": "#FF0000", "DL": "#003366", "UA": "#663300", "WN": "#FF9900",
  "BA": "#0000FF", "LH": "#800080", "AF": "#00008B", "KL": "#FFA500",
  "IB": "#FF6347", "VY": "#008000", "RY": "#FF1493", "TK": "#00CED1",
  "EK": "#008000", "QR": "#800000", "SQ": "#008080", "CX": "#006400",
  "NH": "#FFA500", "JL": "#DC143C", "HD": "#ADD8E6", "6J": "#FFC0CB",
  "AP": "#00FF00", "JW": "#EE82EE", "GK": "#FFD700", "MM": "#FF00FF",
  "NZ": "#90EE90", "QF": "#1E90FF", "VA": "#A52A2A", "FJ": "#00FA9A"
};

function getAirlineColor(flightNumber) {
  const prefix = flightNumber.substring(0, 2).toUpperCase();
  return airlineColors[prefix] || "#808080";
}

// Haversine distance function (unchanged)
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = x => x * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Global elements
const map = L.map('map').setView([20, 0], 2);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap contributors'
}).addTo(map);

const form = document.getElementById('flightForm');
const profilesContainer = document.getElementById('profilesContainer');
const grandTotalDistanceEl = document.getElementById('grandTotalDistance');
const profileSelect = document.getElementById('profileSelect');
const airportDatalist = document.getElementById('airportCodes');
const toastNotification = document.getElementById('toast-notification');

// Load or initialize profiles
let profiles = JSON.parse(localStorage.getItem('profiles')) || [
  { name: "Finn", flights: [] },
  { name: "Edwin", flights: [] },
  { name: "Robyn", flights: [] }
];

function showToast(message, duration = 3000) {
  toastNotification.innerText = message;
  toastNotification.style.display = 'block';
  setTimeout(() => {
    toastNotification.style.display = 'none';
  }, duration);
}

function populateAirportDatalist() {
  const fragment = document.createDocumentFragment();
  Object.keys(airports).forEach(code => {
    const option = document.createElement('option');
    option.value = code;
    fragment.appendChild(option);
  });
  airportDatalist.appendChild(fragment);
}

function populateProfileSelect() {
  profileSelect.innerHTML = '<option value="">Select Child</option>';
  profiles.forEach(p => {
    const option = document.createElement('option');
    option.value = p.name;
    option.innerText = p.name;
    profileSelect.appendChild(option);
  });
}

function plotFlight(flight) {
  const from = airports[flight.from];
  const to = airports[flight.to];
  if (!from || !to) return;

  const color = getAirlineColor(flight.flight);

  L.polyline.antPath([
    [from.lat, from.lon],
    [to.lat, to.lon]
  ], {
    paused: false,
    reverse: false,
    delay: 400,
    dashArray: [10, 20],
    weight: 4,
    color: color,
    pulseColor: '#FFFFFF'
  }).addTo(map);
}

function getProfileDistance(profile) {
  let total = 0;
  profile.flights.forEach(f => {
    const from = airports[f.from];
    const to = airports[f.to];
    if (from && to) total += haversineDistance(from.lat, from.lon, to.lat, to.lon);
  });
  return total;
}

function getGrandTotalDistance() {
  return profiles.reduce((sum, p) => sum + getProfileDistance(p), 0);
}

function displayProfiles() {
  profilesContainer.innerHTML = '';
  map.eachLayer(layer => {
    if (layer instanceof L.Polyline) map.removeLayer(layer);
  });

  profiles.forEach(profile => {
    const section = document.createElement('div');
    section.className = 'profile-section';
    const distanceKm = getProfileDistance(profile).toFixed(1);
    section.innerHTML = `<h3>${profile.name} — Total distance: ${distanceKm} km</h3>`;

    if (profile.flights.length === 0) {
      section.innerHTML += `<p><em>No flights recorded yet.</em></p>`;
    } else {
      profile.flights.forEach((flight, i) => {
        const card = document.createElement('div');
        card.className = 'flight-card';
        card.innerHTML = `
          <strong>${profile.name}</strong> flew from <strong>${flight.from}</strong> to <strong>${flight.to}</strong><br>
          Flight #: ${flight.flight} | Date: ${flight.date}<br>
          <button onclick="deleteFlight('${profile.name}', ${i})">Delete</button>
        `;
        section.appendChild(card);
        plotFlight(flight);
      });
    }
    profilesContainer.appendChild(section);
  });

  grandTotalDistanceEl.innerText = `Grand total distance flown: ${getGrandTotalDistance().toFixed(1)} km`;
}

function deleteFlight(profileName, index) {
  if (confirm("Delete this flight?")) {
    const profile = profiles.find(p => p.name === profileName);
    if (!profile) return;
    profile.flights.splice(index, 1);
    saveProfiles();
    displayProfiles();
    showToast("Flight deleted successfully.");
  }
}

function saveProfiles() {
  localStorage.setItem('profiles', JSON.stringify(profiles));
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const profileName = document.getElementById('profileSelect').value;
  const flightNumber = document.getElementById('flight').value.toUpperCase().trim();
  const from = document.getElementById('from').value.toUpperCase().trim();
  const to = document.getElementById('to').value.toUpperCase().trim();
  const date = document.getElementById('date').value;

  if (!airports[from] || !airports[to]) {
    showToast(`Unknown airport code for either ${from} or ${to}.`);
    return;
  }
  if (!profileName) {
    showToast("Please select a kid profile.");
    return;
  }

  const profile = profiles.find(p => p.name === profileName);
  if (!profile) {
    showToast("Profile not found!");
    return;
  }

  profile.flights.push({
    flight: flightNumber,
    from,
    to,
    date
  });

  saveProfiles();
  form.reset();
  displayProfiles();
  showToast("Flight added successfully!");
});

// Expose deleteFlight to the global scope for button onclick
window.deleteFlight = deleteFlight;

// Initial render
populateAirportDatalist();
populateProfileSelect();
displayProfiles();