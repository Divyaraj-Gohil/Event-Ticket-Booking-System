import { CreateEventInput, Event, EventStore, Row, Seat } from "../types/event.types";

const events: EventStore = {};

const HOLD_TIMEOUT_MS = 45_000;
const seatHoldTokens = new WeakMap<Seat, number>();

export function generateEventId(name: string, date: string): string {
  const slug = name.toLowerCase().replace(/\s+/g, "-");
  const ts = new Date(date).getTime();
  return `${slug}-${ts}`;
}

export function createEvent(input: CreateEventInput): Event {
  const id = generateEventId(input.name, input.date);

  const sections: Event["sections"] = {};

  for (const sectionInput of input.sections) {
    const rows: Record<string, Row> = {};

    for (const rowInput of sectionInput.rows) {
      const seats: Seat[] = [];
      for (let i = 0; i < rowInput.totalSeats; i++) {
        seats.push({ seatNo: i + 1, booked: false, holdBy: null });
      }

      rows[rowInput.name] = {
        name: rowInput.name,
        totalSeats: rowInput.totalSeats,
        availableSeats: rowInput.totalSeats,
        seats,
        lock: false,
      };
    }

    sections[sectionInput.name] = {
      name: sectionInput.name,
      rows,
    };
  }

  const event: Event = {
    id,
    name: input.name,
    date: input.date,
    sections,
  };

  events[id] = event;
  return event;
}

export function getEvents(): Event[] {
  return Object.values(events);
}

export function getEventById(id: string): Event | undefined {
  return events[id];
}

export function holdOrReleaseSeat(
  eventId: string,
  sectionName: string,
  rowName: string,
  seatIndex: number,
  userId: string,
  hold: boolean
): { success: boolean; seatIndex: number; holdUntil?: number } {
  const event = getEventById(eventId);
  if (!event) {
    throw new Error("Event not found");
  }

  const section = event.sections[sectionName];
  if (!section) {
    throw new Error("Section not found");
  }

  const row = section.rows[rowName];
  if (!row) {
    throw new Error("Row not found");
  }

  if (seatIndex < 0 || seatIndex >= row.seats.length) {
    throw new Error("Invalid seat index");
  }

  const seat = row.seats[seatIndex];

  if (seat.booked) {
    throw new Error("Seat already booked");
  }

  if (hold) {
    if (seat.holdBy && seat.holdBy !== userId) {
      throw new Error("Seat is held by another user");
    }

    if (!seat.holdBy) {
      // Only decrease availableSeats when moving from available -> held
      row.availableSeats -= 1;
    }

    seat.holdBy = userId;

    const token = (seatHoldTokens.get(seat) ?? 0) + 1;
    seatHoldTokens.set(seat, token);

    setTimeout(() => {
      // Only clear if this timeout still matches the latest hold token
      if (seatHoldTokens.get(seat) !== token) {
        return;
      }
      if (!seat.booked && seat.holdBy === userId) {
        seat.holdBy = null;
        row.availableSeats += 1;
      }
    }, HOLD_TIMEOUT_MS);

    return { success: true, seatIndex };
  } else {
    if (seat.holdBy === userId && !seat.booked) {
      seat.holdBy = null;
      row.availableSeats += 1;
    }

    return { success: true, seatIndex };
  }
}

