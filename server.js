const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const parkingPlaces = [
  {
    id: 1,
    name: "Main Street",
    slots: [
      { id: "M1", status: "Available" },
      { id: "M2", status: "Occupied" },
      { id: "M3", status: "Available" },
      { id: "M4", status: "Occupied" },
      { id: "M5", status: "Available" },
      { id: "M6", status: "Available" },
      { id: "M7", status: "Occupied" },
      { id: "M8", status: "Available" }
    ]
  },
  {
    id: 2,
    name: "Market Road",
    slots: [
      { id: "K1", status: "Occupied" },
      { id: "K2", status: "Occupied" },
      { id: "K3", status: "Available" },
      { id: "K4", status: "Occupied" },
      { id: "K5", status: "Available" },
      { id: "K6", status: "Occupied" },
      { id: "K7", status: "Available" },
      { id: "K8", status: "Occupied" }
    ]
  },
  {
    id: 3,
    name: "Station Avenue",
    slots: [
      { id: "S1", status: "Available" },
      { id: "S2", status: "Available" },
      { id: "S3", status: "Occupied" },
      { id: "S4", status: "Available" },
      { id: "S5", status: "Available" },
      { id: "S6", status: "Available" },
      { id: "S7", status: "Occupied" },
      { id: "S8", status: "Available" }
    ]
  },
  {
    id: 4,
    name: "Park Lane",
    slots: [
      { id: "P1", status: "Occupied" },
      { id: "P2", status: "Available" },
      { id: "P3", status: "Occupied" },
      { id: "P4", status: "Occupied" },
      { id: "P5", status: "Occupied" },
      { id: "P6", status: "Available" },
      { id: "P7", status: "Occupied" },
      { id: "P8", status: "Available" }
    ]
  }
];

app.get("/api/parking", (req, res) => {
  res.json(parkingPlaces);
});

app.post("/api/parking/book", (req, res) => {
  const { placeId, slotId, driverName } = req.body;
  const vehicleNumber = String(req.body.vehicleNumber || "").trim().toUpperCase();
  const place = parkingPlaces.find((item) => item.id === Number(placeId));
  const slot = place?.slots.find((item) => item.id === slotId);

  if (!slot || slot.status !== "Available") {
    return res.status(409).json({ error: "Slot is no longer available" });
  }

  if (!driverName || !vehicleNumber) {
    return res.status(400).json({ error: "Driver details are required" });
  }

  for (const parkingPlace of parkingPlaces) {
    const existingSlot = parkingPlace.slots.find((item) =>
      item.status === "Occupied" &&
      String(item.vehicleNumber || "").trim().toUpperCase() === vehicleNumber
    );

    if (existingSlot) {
      return res.status(409).json({
        error: `Vehicle ${vehicleNumber} already has slot ${existingSlot.id}`
      });
    }
  }

  slot.status = "Occupied";
  slot.driverName = driverName;
  slot.vehicleNumber = vehicleNumber;
  res.json(parkingPlaces);
});

app.post("/api/parking/release", (req, res) => {
  const { placeId, slotId, vehicleNumber } = req.body;
  const place = parkingPlaces.find((item) => item.id === Number(placeId));
  const slot = place?.slots.find((item) => item.id === slotId);

  if (!slot || slot.status !== "Occupied") {
    return res.status(409).json({ error: "Slot is not currently occupied" });
  }

  if (!vehicleNumber || slot.vehicleNumber !== vehicleNumber) {
    return res.status(403).json({ error: "Only the reserving vehicle can release this slot" });
  }

  slot.status = "Available";
  delete slot.driverName;
  delete slot.vehicleNumber;
  res.json(parkingPlaces);
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/app.js", (req, res) => {
  res.sendFile(path.join(__dirname, "app.js"));
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
