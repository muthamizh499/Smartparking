const { useState, useEffect } = React;

function App() {
  const [places, setPlaces] = useState([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState(null);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState("overview");
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem("parkwiseDriver") !== null);
  const [driverName, setDriverName] = useState(() => localStorage.getItem("parkwiseDriver") || "");
  const [vehicleNumber, setVehicleNumber] = useState(() => localStorage.getItem("parkwiseVehicle") || "");
  const [loginError, setLoginError] = useState("");
  const [bookingMessage, setBookingMessage] = useState("");

  useEffect(() => {
    fetch("/api/parking")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load");
        }
        return response.json();
      })
      .then((data) => {
        setPlaces(data);
        const hashMatch = window.location.hash.match(/^#\/location\/([^/]+)$/);
        if (hashMatch) {
          setSelectedPlaceId(Number(hashMatch[1]) || hashMatch[1]);
        } else if (data.length > 0) {
          setSelectedPlaceId(data[0].id);
        }
      })
      .catch(() => {
        setError("Could not load parking data. Please try again later.");
      });

    const syncPageWithHash = () => {
      const hash = window.location.hash;
      const match = hash.match(/^#\/location\/([^/]+)$/);
      const loggedIn = localStorage.getItem("parkwiseDriver") !== null;

      if (!loggedIn) {
        setIsLoggedIn(false);
        setCurrentPage("login");
        window.history.replaceState(null, "", "#/login");
      } else if (match) {
        setIsLoggedIn(true);
        setSelectedPlaceId(Number(match[1]) || match[1]);
        setCurrentPage("slots");
      } else if (hash === "#/login") {
        setIsLoggedIn(true);
        setCurrentPage("overview");
        window.history.replaceState(null, "", "#/");
      } else {
        setIsLoggedIn(true);
        setCurrentPage("overview");
        window.history.replaceState(null, "", "#/");
      }
    };

    syncPageWithHash();
    window.addEventListener("hashchange", syncPageWithHash);
    return () => window.removeEventListener("hashchange", syncPageWithHash);
  }, []);

  const countAvailable = (slots) => {
    return slots.filter((slot) => slot.status === "Available").length;
  };

  const selectedPlace = places.find((place) => place.id === selectedPlaceId);

  const openLocation = (placeId) => {
    setSelectedPlaceId(placeId);
    setBookingMessage("");
    window.location.hash = `#/location/${placeId}`;
  };

  const openOverview = () => {
    setBookingMessage("");
    window.location.hash = "#/";
  };

  const handleLogin = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const vehicle = String(form.get("vehicle") || "").trim().toUpperCase();

    if (!name || !vehicle) {
      setLoginError("Enter your name and vehicle number.");
      return;
    }

    localStorage.setItem("parkwiseDriver", name);
    localStorage.setItem("parkwiseVehicle", vehicle);
    setDriverName(name);
    setVehicleNumber(vehicle);
    setIsLoggedIn(true);
    setLoginError("");
    window.location.hash = "#/";
  };

  const handleLogout = () => {
    localStorage.removeItem("parkwiseDriver");
    localStorage.removeItem("parkwiseVehicle");
    setIsLoggedIn(false);
    setDriverName("");
    setVehicleNumber("");
    window.location.hash = "#/login";
  };

  const vehicleReservedSlot = places.find((place) =>
    place.slots.some((item) =>
      item.status === "Occupied" &&
      String(item.vehicleNumber || "").trim().toUpperCase() === vehicleNumber
    )
  )?.slots.find((item) =>
    item.status === "Occupied" &&
    String(item.vehicleNumber || "").trim().toUpperCase() === vehicleNumber
  );

  const reserveSlot = async (slot) => {
    if (slot.status !== "Available" || vehicleReservedSlot) return;

    try {
      const response = await fetch("/api/parking/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          placeId: selectedPlaceId,
          slotId: slot.id,
          driverName,
          vehicleNumber
        })
      });

      if (!response.ok) {
        throw new Error("Unable to reserve slot");
      }

      const updatedPlaces = await response.json();
      setPlaces(updatedPlaces);
      setBookingMessage(`${slot.id} is reserved for ${vehicleNumber}.`);
    } catch (bookingError) {
      setBookingMessage("This slot could not be reserved. Please choose another slot.");
    }
  };

  const releaseSlot = async (slot) => {
    try {
      const response = await fetch("/api/parking/release", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          placeId: selectedPlaceId,
          slotId: slot.id,
          vehicleNumber
        })
      });

      if (!response.ok) {
        throw new Error("Unable to release slot");
      }

      const updatedPlaces = await response.json();
      setPlaces(updatedPlaces);
      setBookingMessage(`${slot.id} is now available. Thank you, ${driverName}.`);
    } catch (releaseError) {
      setBookingMessage("This slot could not be released.");
    }
  };

  const totalSlots = places.reduce((sum, place) => sum + place.slots.length, 0);
  const totalAvailable = places.reduce((sum, place) => sum + countAvailable(place.slots), 0);

  return (
    <main className="dashboard">
      <header className="topbar">
        <div className="topbar-inner">
          <button className="brand brand-button" type="button" onClick={openOverview}>
            <span className="brand-mark" aria-hidden="true"></span>
            <span>Parkwise</span>
          </button>
          <div className="header-actions">
            {isLoggedIn ? (
              <>
                <span className="driver-name">{driverName}</span>
                <button type="button" className="logout-button" onClick={handleLogout}>Log out</button>
              </>
            ) : (
              <span className="live-status">Live availability</span>
            )}
          </div>
        </div>
      </header>

      <div className="container">
        {currentPage === "login" && (
          <section className="login-page">
            <div className="login-copy">
              <span className="login-kicker">Driver access</span>
              <h1>Find a parking space before you arrive.</h1>
              <p>Sign in to view live street availability and reserve an open slot.</p>
            </div>
            <form className="login-card" onSubmit={handleLogin}>
              <div>
                <span className="login-brand-mark" aria-hidden="true">P</span>
                <h2>Driver login</h2>
                <p>Enter your details to continue.</p>
              </div>
              {loginError && <p className="login-error">{loginError}</p>}
              <label>
                Driver name
                <input name="name" type="text" placeholder="e.g. Arjun Kumar" autoComplete="name" />
              </label>
              <label>
                Vehicle number
                <input name="vehicle" type="text" placeholder="e.g. TN 01 AB 1234" autoComplete="off" />
              </label>
              <button type="submit" className="login-button">Continue to parking</button>
            </form>
          </section>
        )}

        {currentPage !== "login" && (
        <>
        <div className="page-heading">
          <div>
            <h1>{currentPage === "slots" && selectedPlace ? selectedPlace.name : "Street Parking Overview"}</h1>
            <p className="subtitle">
              {currentPage === "slots" && selectedPlace
                ? "View live availability for this location."
                : "Monitor availability across the city in real time."}
            </p>
          </div>
          {places.length > 0 && (
            <div className="summary" aria-label="Parking summary">
              <div className="summary-item">
                <strong>{totalAvailable}</strong>
                <span>Available</span>
              </div>
              <div className="summary-item">
                <strong>{totalSlots}</strong>
                <span>Total slots</span>
              </div>
            </div>
          )}
        </div>

        {error && <p className="error">{error}</p>}

        {places.length === 0 && !error && <div className="loading">Loading parking availability...</div>}

        {places.length > 0 && currentPage === "overview" && (
          <>
            <div className="places">
              {places.map((place) => {
                const available = countAvailable(place.slots);
                const isSelected = place.id === selectedPlaceId;

                return (
                  <button
                    key={place.id}
                    type="button"
                    className={`place-card ${isSelected ? "selected" : ""}`}
                    onClick={() => openLocation(place.id)}
                    aria-label={`View slots for ${place.name}`}
                  >
                    <div className="place-name">{place.name}</div>
                    <div className="place-count">
                      <strong>{available}</strong> of {place.slots.length} available
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {places.length > 0 && currentPage === "slots" && selectedPlace && (
          <>
            <button type="button" className="back-button" onClick={openOverview}>
              <span aria-hidden="true">&larr;</span> Back to locations
            </button>
            <section className="slots-panel" aria-label={`${selectedPlace.name} parking slots`}>
                <div className="panel-header">
                  <div className="panel-title">
                    <span className="location-dot" aria-hidden="true"></span>
                    <h2>{selectedPlace.name}</h2>
                  </div>
                  <div className="legend">
                    <span>Available</span>
                    <span className="occupied">Occupied</span>
                  </div>
                </div>
                <div className="slots-grid">
                  {selectedPlace.slots.map((slot) => {
                    const available = slot.status === "Available";
                    const reservedByDriver = !available && String(slot.vehicleNumber || "").trim().toUpperCase() === vehicleNumber;
                    const blockedByExistingReservation = available && Boolean(vehicleReservedSlot);
                    const isClickable = available && !blockedByExistingReservation;
                    const actionLabel = available
                      ? blockedByExistingReservation
                        ? `Release your existing slot before reserving ${slot.id}`
                        : `Reserve slot ${slot.id}`
                      : reservedByDriver
                        ? `Release slot ${slot.id}`
                        : `Slot ${slot.id} is occupied`;

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        className={`slot ${available ? (blockedByExistingReservation ? "occupied" : "available") : reservedByDriver ? "reserved-by-driver" : "occupied"}`}
                        disabled={!isClickable && !reservedByDriver}
                        onClick={() => available ? reserveSlot(slot) : reservedByDriver ? releaseSlot(slot) : undefined}
                        aria-label={actionLabel}
                      >
                        <span className="slot-id">{slot.id}</span>
                        <span className="slot-status">
                          {available
                            ? blockedByExistingReservation ? "Release first" : "Reserve slot"
                            : reservedByDriver ? "Release slot" : "Occupied"}
                        </span>
                      </button>
                    );
                  })}
                </div>
            </section>
            {bookingMessage && <p className="booking-message">{bookingMessage}</p>}
          </>
        )}
        </>
        )}
      </div>
    </main>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
