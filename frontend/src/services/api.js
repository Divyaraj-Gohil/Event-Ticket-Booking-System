const API_BASE = "http://localhost:4000/api";

export async function getEvents() {
  const res = await fetch(`${API_BASE}/events`);
  if (!res.ok) {
    throw new Error("Failed to fetch events");
  }
  return res.json();
}

export async function createEvent(payload) {
  const res = await fetch(`${API_BASE}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    const msg = data?.error || "Failed to create event";
    throw new Error(msg);
  }
  return data;
}

export async function getEventAvailability(id) {
  const res = await fetch(`${API_BASE}/events/${id}/availability`);
  if (!res.ok) {
    throw new Error("Failed to fetch availability");
  }
  return res.json();
}

export async function purchaseTickets(id, payload) {
  const res = await fetch(`${API_BASE}/events/${id}/purchase`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    const msg = data?.error || "Purchase failed";
    throw new Error(msg);
  }
  return data;
}

export async function holdSeat(id, payload) {
  const res = await fetch(`${API_BASE}/events/${id}/hold`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    const msg = data?.error || "Hold failed";
    throw new Error(msg);
  }
  return data;
}

