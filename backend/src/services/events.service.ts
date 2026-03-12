import {
  CreateEventInput,
  Event,
  PurchaseRequestInput,
  PurchaseResult,
  Row,
} from "../types/event.types";
import { createEvent, getEventById, getEvents } from "../store/event.store";

export function createEventService(input: CreateEventInput): Event {
  return createEvent(input);
}

export function listEventsService(): Pick<Event, "id" | "name" | "date">[] {
  return getEvents().map((e) => ({
    id: e.id,
    name: e.name,
    date: e.date,
  }));
}

export function getAvailabilityService(id: string): Event {
  const event = getEventById(id);
  if (!event) {
    throw new Error("Event not found");
  }

  return event;
}

function acquireRowLock(row: Row) {
  if (row.lock) {
    throw new Error("Row is currently locked");
  }
  row.lock = true;
}

function releaseRowLock(row: Row) {
  row.lock = false;
}

export function purchaseTicketsService(
  eventId: string,
  payload: PurchaseRequestInput
): PurchaseResult {
  const event = getEventById(eventId);
  if (!event) {
    throw new Error("Event not found");
  }

  const section = event.sections[payload.section];
  if (!section) {
    throw new Error("Section not found");
  }

  const row = section.rows[payload.row];
  if (!row) {
    throw new Error("Row not found");
  }

  acquireRowLock(row);

  try {
    const userId = payload.userId;
    const requestedSeatNumbers = payload.seatNumbers || [];

    if (!requestedSeatNumbers.length) {
      throw new Error("At least one seat number is required");
    }

    const requestedIndexes: number[] = [];
    let newlyBookedFreeSeats = 0;

    for (const seatNo of requestedSeatNumbers) {
      const index = seatNo - 1;
      if (index < 0 || index >= row.seats.length) {
        throw new Error("Invalid seat number");
      }
      const seat = row.seats[index];

      if (seat.booked) {
        throw new Error("One or more seats are already booked");
      }
      if (seat.holdBy && seat.holdBy !== userId) {
        throw new Error("One or more seats are held by another user");
      }

      requestedIndexes.push(index);
      if (!seat.holdBy) {
        // This was a free seat (not already held by the buyer)
        newlyBookedFreeSeats += 1;
      }
    }

    if (newlyBookedFreeSeats > row.availableSeats) {
      throw new Error("Not enough seats available");
    }

    // Decrement availableSeats only for seats that were free
    row.availableSeats -= newlyBookedFreeSeats;

    // Mark requested seats as booked
    for (const index of requestedIndexes) {
      const seat = row.seats[index];
      seat.booked = true;
      seat.holdBy = null;
    }

    const remainingSeats = row.availableSeats;
    const groupDiscount = requestedIndexes.length >= 4;

    return {
      success: true,
      seats: requestedSeatNumbers.slice(),
      groupDiscount,
      remainingSeats,
    };
  } finally {
    releaseRowLock(row);
  }
}

