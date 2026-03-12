export interface Seat {
  seatNo: number;
  booked: boolean;
  holdBy: string | null;
}

export interface Row {
  name: string;
  totalSeats: number;
  availableSeats: number;
  seats: Seat[];
  lock: boolean;
}

export interface Section {
  name: string;
  rows: Record<string, Row>;
}

export interface Event {
  id: string;
  name: string;
  date: string;
  sections: Record<string, Section>;
}

export interface EventStore {
  [eventId: string]: Event;
}

export interface CreateEventRowInput {
  name: string;
  totalSeats: number;
}

export interface CreateEventSectionInput {
  name: string;
  rows: CreateEventRowInput[];
}

export interface CreateEventInput {
  name: string;
  date: string;
  sections: CreateEventSectionInput[];
}

export interface PurchaseRequestInput {
  section: string;
  row: string;
  seatNumbers: number[];
  quantity?: number;
  userId?: string;
}

export interface PurchaseResult {
  success: boolean;
  seats: number[];
  groupDiscount: boolean;
  remainingSeats: number;
}

