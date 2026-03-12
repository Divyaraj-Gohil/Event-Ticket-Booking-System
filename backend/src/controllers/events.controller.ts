import { Request, Response } from "express";
import {
  createEventService,
  getAvailabilityService,
  listEventsService,
  purchaseTicketsService,
} from "../services/events.service";
import { CreateEventInput, PurchaseRequestInput } from "../types/event.types";
import { holdOrReleaseSeat } from "../store/event.store";

export function createEventHandler(req: Request, res: Response) {
  try {
    const input = req.body as CreateEventInput;
    if (!input.name || !input.date || !Array.isArray(input.sections)) {
      return res.status(400).json({ error: "Invalid event payload" });
    }
    const event = createEventService(input);
    return res.status(201).json(event);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}

export function listEventsHandler(_req: Request, res: Response) {
  try {
    const events = listEventsService();
    return res.json(events);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}

export function getAvailabilityHandler(req: Request, res: Response) {
  try {
    const id = req.params.id;
    const event = getAvailabilityService(id);
    return res.json(event);
  } catch (err: any) {
    if (err.message === "Event not found") {
      return res.status(404).json({ error: err.message });
    }
    return res.status(500).json({ error: err.message || "Server error" });
  }
}

export function purchaseTicketsHandler(req: Request, res: Response) {
  try {
    const id = req.params.id;
    const payload = req.body as PurchaseRequestInput;
    const result = purchaseTicketsService(id, payload);
    return res.json(result);
  } catch (err: any) {
    const message = err.message || "Server error";
    if (
      message === "Event not found" ||
      message === "Section not found" ||
      message === "Row not found"
    ) {
      return res.status(404).json({ error: message });
    }
    if (
      message === "Row is currently locked" ||
      message === "Not enough seats available" ||
      message === "Could not allocate enough seats" ||
      message === "Quantity must be at least 1"
    ) {
      return res.status(409).json({ error: message });
    }
    return res.status(500).json({ error: message });
  }
}

export function holdSeatHandler(req: Request, res: Response) {
  try {
    const id = req.params.id;
    const {
      section,
      row,
      seatIndex,
      userId,
      hold,
    }: { section: string; row: string; seatIndex: number; userId: string; hold: boolean } =
      req.body;

    if (
      typeof section !== "string" ||
      typeof row !== "string" ||
      typeof seatIndex !== "number" ||
      typeof userId !== "string" ||
      typeof hold !== "boolean"
    ) {
      return res.status(400).json({ error: "Invalid hold payload" });
    }

    const result = holdOrReleaseSeat(
      id,
      section,
      row,
      seatIndex,
      userId,
      hold
    );
    return res.json(result);
  } catch (err: any) {
    const message = err.message || "Server error";
    if (
      message === "Event not found" ||
      message === "Section not found" ||
      message === "Row not found" ||
      message === "Invalid seat index"
    ) {
      return res.status(404).json({ error: message });
    }
    if (
      message === "Seat already booked" ||
      message === "Seat is held by another user"
    ) {
      return res.status(409).json({ error: message });
    }
    return res.status(500).json({ error: message });
  }
}

