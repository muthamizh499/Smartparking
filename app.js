const { useState, useEffect } = React;

function App() {
  const [places, setPlaces] = useState([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState(null);
  const [error, setError] = useState("");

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
      })
      .catch(() => {
        setError("Could not load parking data. Please try again later.");
      });
  }, []);

  const countAvailable = (slots) => {
    return slots.filter((slot) => slot.status === "Available").length;
  };

  const selectedPlace = places.find((place) => place.id === selectedPlaceId);

  return (
    <div className="container">
      <h1>Smart and Effective Real-Time Management of Street Parking</h1>
      <p className="subtitle">Select a street parking place to view its slots.</p>

      {error && <p className="error">{error}</p>}

      <div className="places">
        {places.map((place) => {
          const available = countAvailable(place.slots);
          const isSelected = place.id === selectedPlaceId;

          return (
            <button
              key={place.id}
              type="button"
              className={`place-card ${isSelected ? "selected" : ""}`}
              onClick={() => setSelectedPlaceId(place.id)}
            >
              <div className="place-name">{place.name}</div>
              <div className="place-count">
                {available} available of {place.slots.length} slots
              </div>
            </button>
          );
        })}
      </div>

      {selectedPlace && (
        <div>
          <h2>{selectedPlace.name} - Slots</h2>
          <div className="slots-grid">
            {selectedPlace.slots.map((slot) => (
              <div
                key={slot.id}
                className={`slot ${slot.status === "Available" ? "available" : "occupied"}`}
              >
                <span>{slot.id}</span>
                <span className="slot-status">{slot.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
