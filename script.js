
const $ = (id) => document.getElementById(id);

let direction = "arrival";
let currentCallout = "";

const airlines = [
  "Air Canada",
  "Air Canada Rouge",
  "Air Canada Express",
  "WestJet",
  "WestJet Encore",
  "Porter Airlines",
  "Flair Airlines",
  "Air Transat",
  "Sunwing Airlines",
  "Lufthansa",
  "British Airways",
  "American Airlines",
  "United Airlines",
  "Delta Air Lines",
  "KLM",
  "Air France",
  "Emirates",
  "Qatar Airways",
  "Turkish Airlines",
  "Swiss International Air Lines",
  "Cathay Pacific",
  "Japan Airlines",
  "ANA",
  "Korean Air",
  "EVA Air",
  "China Airlines",
  "Air China",
  "Singapore Airlines",
  "Etihad Airways",
  "Aer Lingus",
  "Icelandair",
  "Alaska Airlines",
  "JetBlue",
  "Southwest Airlines",
  "Spirit Airlines",
  "Avianca",
  "Copa Airlines",
  "LATAM Airlines",
  "TAP Air Portugal",
  "LOT Polish Airlines",
  "Finnair",
  "SAS",
  "Qantas",
  "Air New Zealand",
  "Cargojet",
  "FedEx Express",
  "UPS Airlines",
  "DHL Aviation"
];

const aircraft = [
  "Airbus A220-100",
  "Airbus A220-300",
  "Airbus A300-600",
  "Airbus A310",
  "Airbus A319",
  "Airbus A320",
  "Airbus A320neo",
  "Airbus A321",
  "Airbus A321neo",
  "Airbus A321XLR",
  "Airbus A330-200",
  "Airbus A330-300",
  "Airbus A330-900neo",
  "Airbus A340-300",
  "Airbus A350-900",
  "Airbus A350-1000",
  "Airbus A380-800",
  "ATR 42",
  "ATR 72",
  "Boeing 717",
  "Boeing 737-700",
  "Boeing 737-800",
  "Boeing 737-900",
  "Boeing 737 MAX 8",
  "Boeing 737 MAX 9",
  "Boeing 737 MAX 10",
  "Boeing 747-400",
  "Boeing 747-8",
  "Boeing 757-200",
  "Boeing 757-300",
  "Boeing 767-300",
  "Boeing 767-400",
  "Boeing 777-200",
  "Boeing 777-300ER",
  "Boeing 777-9",
  "Boeing 787-8",
  "Boeing 787-9",
  "Boeing 787-10",
  "Bombardier CRJ-200",
  "Bombardier CRJ-700",
  "Bombardier CRJ-900",
  "De Havilland Dash 8-100",
  "De Havilland Dash 8-300",
  "De Havilland Dash 8-400",
  "Embraer E170",
  "Embraer E175",
  "Embraer E190",
  "Embraer E195",
  "Embraer E195-E2",
  "Embraer ERJ-145",
  "Pilatus PC-12",
  "Cessna 208 Caravan",
  "Beechcraft King Air 350",
  "Gulfstream G650",
  "Bombardier Global 7500",
  "McDonnell Douglas MD-11",
  "McDonnell Douglas MD-80"
];

const airports = [
  "Toronto Pearson (YYZ)",
  "Toronto Billy Bishop (YTZ)",
  "Montreal Trudeau (YUL)",
  "Vancouver International (YVR)",
  "Calgary International (YYC)",
  "Edmonton International (YEG)",
  "Ottawa International (YOW)",
  "Halifax Stanfield (YHZ)",
  "Winnipeg Richardson (YWG)",
  "Quebec City (YQB)",
  "St. John's International (YYT)",
  "Moncton International (YQM)",
  "Fredericton International (YFC)",
  "Charlottetown (YYG)",
  "Hamilton International (YHM)",
  "Kelowna International (YLW)",
  "Victoria International (YYJ)",
  "Thunder Bay (YQT)",
  "London International (YXU)",
  "New York JFK (JFK)",
  "Newark Liberty (EWR)",
  "Chicago O'Hare (ORD)",
  "Los Angeles International (LAX)",
  "San Francisco International (SFO)",
  "Miami International (MIA)",
  "Orlando International (MCO)",
  "Atlanta Hartsfield-Jackson (ATL)",
  "Dallas/Fort Worth (DFW)",
  "Boston Logan (BOS)",
  "Washington Dulles (IAD)",
  "Seattle-Tacoma (SEA)",
  "Denver International (DEN)",
  "London Heathrow (LHR)",
  "London Gatwick (LGW)",
  "Paris Charles de Gaulle (CDG)",
  "Frankfurt Airport (FRA)",
  "Amsterdam Schiphol (AMS)",
  "Munich Airport (MUC)",
  "Dubai International (DXB)",
  "Tokyo Haneda (HND)",
  "Tokyo Narita (NRT)",
  "Hong Kong International (HKG)",
  "Singapore Changi (SIN)",
  "Doha Hamad (DOH)",
  "Seoul Incheon (ICN)",
  "Sydney Airport (SYD)",
  "Auckland Airport (AKL)",
  "Rome Fiumicino (FCO)",
  "Madrid Barajas (MAD)",
  "Lisbon Airport (LIS)"
];

function setDirection(value) {
  direction = value;

  $("arrivalMode").classList.toggle("active", value === "arrival");
  $("departureMode").classList.toggle("active", value === "departure");

  $("arrivalMode").setAttribute("aria-pressed", value === "arrival");
  $("departureMode").setAttribute("aria-pressed", value === "departure");

  $("originLabel").textContent =
    value === "arrival" ? "Origin Airport" : "Origin Airport (YYZ)";

  $("destinationLabel").textContent =
    value === "arrival" ? "Destination Airport (YYZ)" : "Destination Airport";

  $("origin").placeholder =
    value === "arrival" ? "Search departure airport..." : "Toronto Pearson (YYZ)";

  $("destination").placeholder =
    value === "arrival" ? "Toronto Pearson (YYZ)" : "Search arrival airport...";

  // Move YYZ to the correct side without replacing other airports.
  if (value === "arrival") {
    if (!$("origin").value.trim() || isYYZ($("origin").value)) {
      $("origin").value = "";
    }
    $("destination").value = "Toronto Pearson (YYZ)";
  } else {
    if (!$("destination").value.trim() || isYYZ($("destination").value)) {
      $("destination").value = "";
    }
    $("origin").value = "Toronto Pearson (YYZ)";
  }
}

function isYYZ(value) {
  return /YYZ|Toronto Pearson/i.test(value);
}

function setupSuggestions(inputId, listId, data) {
  const input = $(inputId);
  const list = $(listId);

  function hide() {
    list.classList.remove("show");
    list.innerHTML = "";
  }

  function showMatches() {
    const query = input.value.trim().toLowerCase();

    if (!query) {
      hide();
      return;
    }

    const matches = data
      .filter(item => item.toLowerCase().includes(query))
      .slice(0, 12);

    if (!matches.length) {
      hide();
      return;
    }

    list.innerHTML = "";

    matches.forEach(item => {
      const option = document.createElement("div");
      option.className = "suggestion-item";
      option.textContent = item;

      option.addEventListener("mousedown", event => {
        event.preventDefault();
        input.value = item;
        hide();
        input.focus();
      });

      list.appendChild(option);
    });

    list.classList.add("show");
  }

  input.addEventListener("input", showMatches);
  input.addEventListener("focus", showMatches);
  input.addEventListener("blur", () => {
    setTimeout(hide, 150);
  });
}

setupSuggestions("airline", "airlineSuggestions", airlines);
setupSuggestions("aircraft", "aircraftSuggestions", aircraft);
setupSuggestions("origin", "originSuggestions", airports);
setupSuggestions("destination", "destinationSuggestions", airports);

function formatCallout() {
  const airline = $("airline").value.trim();
  const flightNumber = $("flightNumber").value.trim();
  const aircraftType = $("aircraft").value.trim();
  const origin = $("origin").value.trim();
  const destination = $("destination").value.trim();
  const notes = $("notes").value.trim();

  if (!airline || !flightNumber || !aircraftType || !origin || !destination) {
    alert("Please fill in all required flight details.");
    return null;
  }

  const isArrival = direction === "arrival";
  const heading = isArrival ? "🛬 ARRIVAL" : "🛫 DEPARTURE";
  const airlineFlight = `${airline} ${flightNumber}`;
  const separator = "━━━━━━━━━━━━━━━━━━";

  let message = [
    `${heading} | ${airlineFlight}`,
    separator,
    `✈️ Aircraft: ${aircraftType}`,
    `📍 From: ${origin}`,
    `➡️ To: ${destination}`
  ];

  if (notes) {
    message.push(`📝 Info: ${notes}`);
  }

  return message.join("\n");
}

function generateCallout(event) {
  event.preventDefault();

  const message = formatCallout();
  if (!message) return;

  currentCallout = message;

  $("calloutOutput").textContent = message;
  $("calloutOutput").hidden = false;
  $("emptyOutput").hidden = true;
  $("copyButton").disabled = false;
  $("copyStatus").textContent = "";

  saveHistory(message);
}

async function copyCallout() {
  if (!currentCallout) return;

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(currentCallout);
    } else {
      const textarea = document.createElement("textarea");
      textarea.value = currentCallout;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();

      const successful = document.execCommand("copy");
      textarea.remove();

      if (!successful) throw new Error("Copy failed");
    }

    $("copyStatus").textContent = "✓ Callout copied to clipboard!";
  } catch (error) {
    $("copyStatus").textContent = "Unable to copy. Please select and copy the text manually.";
  }
}

function clearOutput() {
  currentCallout = "";
  $("calloutOutput").textContent = "";
  $("calloutOutput").hidden = true;
  $("emptyOutput").hidden = false;
  $("copyButton").disabled = true;
  $("copyStatus").textContent = "";
}

function clearForm() {
  $("airline").value = "";
  $("flightNumber").value = "";
  $("aircraft").value = "";
  $("origin").value = "";
  $("destination").value = "";
  $("notes").value = "";

  // Keep the current arrival/departure selection.
  if (direction === "arrival") {
    $("destination").value = "Toronto Pearson (YYZ)";
  } else {
    $("origin").value = "Toronto Pearson (YYZ)";
  }

  clearOutput();
}

const HISTORY_KEY = "flightCalloutHistory";

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveHistory(message) {
  const history = getHistory();

  history.unshift({
    id: Date.now(),
    message,
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    }),
    date: new Date().toLocaleDateString()
  });

  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 30)));
  renderHistory();
}

function renderHistory() {
  const history = getHistory();
  const container = $("historyList");

  container.innerHTML = "";

  if (!history.length) {
    container.innerHTML =
      '<div class="history-empty">No callouts generated yet.</div>';
    return;
  }

  history.forEach(item => {
    const firstLine = item.message.split("\n")[0];
    const details = item.message.split("\n").slice(2).join(" · ");

    const entry = document.createElement("div");
    entry.className = "history-item";

    const info = document.createElement("div");
    info.className = "history-info";

    const title = document.createElement("div");
    title.className = "history-title";
    title.textContent = firstLine;

    const detail = document.createElement("div");
    detail.className = "history-details";
    detail.textContent = details;

    const time = document.createElement("div");
    time.className = "history-time";
    time.textContent = `${item.date} · ${item.time}`;

    info.append(title, detail);
    entry.append(info, time);

    entry.addEventListener("click", () => {
      currentCallout = item.message;
      $("calloutOutput").textContent = item.message;
      $("calloutOutput").hidden = false;
      $("emptyOutput").hidden = true;
      $("copyButton").disabled = false;
      $("copyStatus").textContent = "";
      window.scrollTo({
        top: $("calloutOutput").getBoundingClientRect().top + window.scrollY - 100,
        behavior: "smooth"
      });
    });

    entry.title = "Click to restore this callout";
    entry.style.cursor = "pointer";
    container.appendChild(entry);
  });
}

function clearHistory() {
  if (!getHistory().length) return;

  if (confirm("Are you sure you want to clear all callout history?")) {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
  }
}

$("arrivalMode").addEventListener("click", () => setDirection("arrival"));
$("departureMode").addEventListener("click", () => setDirection("departure"));
$("calloutForm").addEventListener("submit", generateCallout);
$("copyButton").addEventListener("click", copyCallout);
$("clearButton").addEventListener("click", clearForm);
$("clearOutputButton").addEventListener("click", clearOutput);
$("clearHistoryButton").addEventListener("click", clearHistory);

// Initial setup
setDirection("arrival");
renderHistory();

// Register offline support when hosted over HTTPS or localhost.
if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error => console.error("Service worker registration failed:", error));
  });
}
