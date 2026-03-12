import express from "express";
import cors from "cors";
import eventsRouter from "./routes/events.routes";
import { createEvent } from "./store/event.store";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:3000"],
  })
);
app.use(express.json());

app.use("/api", eventsRouter);

// Simple healthcheck
app.get("/", (_req, res) => {
  res.send("Event Ticket Booking Backend is running");
});

// Seed a demo event on startup for convenience
function seedDemoEvent() {
  createEvent({
    name: "Concert XYZ",
    date: "2025-07-10T19:00:00Z",
    sections: [
      {
        name: "Section A",
        rows: [
          { name: "Row 1", totalSeats: 10 },
          { name: "Row 2", totalSeats: 8 },
        ],
      },
      {
        name: "Section B",
        rows: [{ name: "Row 1", totalSeats: 6 }],
      },
    ],
  });
}

seedDemoEvent();

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend server listening on http://localhost:${PORT}`);
});

