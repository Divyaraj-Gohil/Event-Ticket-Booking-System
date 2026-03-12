import React, { useEffect, useState } from "react";
import { createEvent, getEvents } from "../services/api";

const HomePage = ({ onSelectEvent }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showOverview, setShowOverview] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState("");
  const [form, setForm] = useState({
    name: "",
    date: "",
    sections: [
      {
        name: "Section A",
        rows: [
          { name: "Row 1", totalSeats: 10 },
          { name: "Row 2", totalSeats: 8 },
        ],
      },
    ],
  });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const data = await getEvents();
        if (!cancelled) {
          setEvents(data);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e.message || "Failed to load events");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const reloadEvents = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getEvents();
      setEvents(data);
    } catch (e) {
      setError(e.message || "Failed to load events");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSectionChange = (index, field, value) => {
    setForm((prev) => {
      const sections = [...prev.sections];
      sections[index] = { ...sections[index], [field]: value };
      return { ...prev, sections };
    });
  };

  const handleRowChange = (sectionIndex, rowIndex, field, value) => {
    setForm((prev) => {
      const sections = [...prev.sections];
      const rows = [...sections[sectionIndex].rows];
      rows[rowIndex] = {
        ...rows[rowIndex],
        [field]: field === "totalSeats" ? Number(value) : value,
      };
      sections[sectionIndex] = { ...sections[sectionIndex], rows };
      return { ...prev, sections };
    });
  };

  const addSection = () => {
    setForm((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        {
          name: `Section ${String.fromCharCode(65 + prev.sections.length)}`,
          rows: [{ name: "Row 1", totalSeats: 6 }],
        },
      ],
    }));
  };

  const addRow = (sectionIndex) => {
    setForm((prev) => {
      const sections = [...prev.sections];
      const rows = [...sections[sectionIndex].rows];
      const nextRowNumber = rows.length + 1;
      rows.push({ name: `Row ${nextRowNumber}`, totalSeats: 6 });
      sections[sectionIndex] = { ...sections[sectionIndex], rows };
      return { ...prev, sections };
    });
  };

  const removeRow = (sectionIndex, rowIndex) => {
    setForm((prev) => {
      const sections = [...prev.sections];
      const rows = [...sections[sectionIndex].rows];
      if (rows.length <= 1) {
        return prev; // must keep at least one row
      }
      rows.splice(rowIndex, 1);
      sections[sectionIndex] = { ...sections[sectionIndex], rows };
      return { ...prev, sections };
    });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateError("");
    setCreateSuccess("");

    if (!form.name || !form.date) {
      setCreateError("Please enter event name and date.");
      return;
    }

    if (!form.sections.length) {
      setCreateError("Please add at least one section.");
      return;
    }

    for (const section of form.sections) {
      if (!section.name.trim()) {
        setCreateError("Each section must have a name.");
        return;
      }
      if (!section.rows.length) {
        setCreateError(`Section ${section.name} must have at least one row.`);
        return;
      }
      for (const row of section.rows) {
        if (!row.name.trim()) {
          setCreateError("Each row must have a name.");
          return;
        }
        if (!row.totalSeats || row.totalSeats <= 0) {
          setCreateError("Each row must have at least 1 seat.");
          return;
        }
      }
    }

    try {
      setCreating(true);
      const isoDate = new Date(form.date).toISOString();
      await createEvent({
        name: form.name,
        date: isoDate,
        sections: form.sections,
      });
      setCreateSuccess("Event created successfully.");
      setForm((prev) => ({
        ...prev,
        name: "",
        date: "",
      }));
      await reloadEvents();
    } catch (e) {
      setCreateError(e.message || "Failed to create event.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="page">
      <div className="home-header">
        <h1>Event Ticket Booking</h1>
        <div className="home-header-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => setShowOverview(true)}
          >
            Architecture Overview
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setShowCreate((v) => !v)}
          >
            {showCreate ? "Close" : "Create Event"}
          </button>
        </div>
      </div>

      {showOverview && (
        <div className="modal-backdrop" onClick={() => setShowOverview(false)}>
          <div
            className="modal-card"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <h2>System Architecture Overview</h2>
            <div className="modal-section">
              <h3>Backend</h3>
              <ul>
                <li>
                  In-memory event store: events are kept in a map for O(1) lookup
                  and each event has sections → rows → seats.
                </li>
                <li>
                  Each row tracks <strong>availableSeats</strong> plus a{" "}
                  <strong>seats[]</strong> array with{" "}
                  <code>seatNo, booked, holdBy</code>.
                </li>
                <li>
                  Row-level lock: a booking request first checks{" "}
                  <code>row.lock</code>, sets it to true, performs all seat
                  checks/updates, and always releases it in a{" "}
                  <code>finally</code> block.
                </li>
              </ul>
            </div>
            <div className="modal-section">
              <h3>Booking & Overbooking Protection</h3>
              <ul>
                <li>
                  Frontend sends explicit <strong>seatNumbers</strong> to{" "}
                  <code>POST /events/:id/purchase</code>.
                </li>
                <li>
                  Backend validates that every requested seat exists, is not
                  already booked, and is not held by another user.
                </li>
                <li>
                  Only seats that were free (not already held by this user)
                  decrement <code>availableSeats</code>, so the count always
                  stays consistent.
                </li>
              </ul>
            </div>
            <div className="modal-section">
              <h3>Seat Holds & Concurrency</h3>
              <ul>
                <li>
                  Clicking a seat calls{" "}
                  <code>POST /events/:id/hold</code> which sets{" "}
                  <code>holdBy</code> and schedules a 45s timeout to auto-clear
                  the hold if the seat is still unbooked.
                </li>
                <li>
                  Holds are per seat and per user; if another user tries to hold
                  the same seat they get a conflict message.
                </li>
              </ul>
            </div>
            <div className="modal-section">
              <h3>Frontend Polling & UI</h3>
              <ul>
                <li>
                  The event page polls availability periodically and reconciles
                  the user&apos;s selected seats, dropping any that became
                  booked/held by others.
                </li>
                <li>
                  Seats are visualized in theatre style: stage label, sections
                  as blocks, rows as horizontal seat lines with color-coded
                  states.
                </li>
              </ul>
            </div>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setShowOverview(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="create-event-card">
          <h2>New Event</h2>
          <form className="create-event-form" onSubmit={handleCreate}>
            <div className="form-row">
              <div className="form-field">
                <label>Event name</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Concert XYZ"
                />
              </div>
              <div className="form-field">
                <label>Date & time</label>
                <input
                  type="datetime-local"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-section-list">
              {form.sections.map((section, sIdx) => (
                <div key={sIdx} className="form-section-block">
                  <div className="form-row">
                    <div className="form-field">
                      <label>Section name</label>
                      <input
                        type="text"
                        value={section.name}
                        onChange={(e) =>
                          handleSectionChange(sIdx, "name", e.target.value)
                        }
                      />
                    </div>
                  </div>
                  <div className="form-row form-row-rows">
                    {section.rows.map((row, rIdx) => (
                      <div key={rIdx} className="row-config">
                        <div className="form-field">
                          <label>Row name</label>
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) =>
                              handleRowChange(
                                sIdx,
                                rIdx,
                                "name",
                                e.target.value
                              )
                            }
                          />
                        </div>
                        <div className="form-field">
                          <label>Seats</label>
                          <input
                            type="number"
                            min="1"
                            value={row.totalSeats}
                            onChange={(e) =>
                              handleRowChange(
                                sIdx,
                                rIdx,
                                "totalSeats",
                                e.target.value
                              )
                            }
                          />
                        </div>
                        <button
                          type="button"
                          className="small-button"
                          onClick={() => removeRow(sIdx, rIdx)}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="small-button"
                    onClick={() => addRow(sIdx)}
                  >
                    + Add Row
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="small-button"
              onClick={addSection}
            >
              + Add Section
            </button>

            {createError && <p className="error">{createError}</p>}
            {createSuccess && <p className="success">{createSuccess}</p>}

            <button type="submit" disabled={creating}>
              {creating ? "Creating..." : "Create Event"}
            </button>
          </form>
        </div>
      )}

      {loading && <p>Loading events...</p>}
      {error && <p className="error">{error}</p>}
      <div className="event-list">
        {events.map((event) => (
          <div key={event.id} className="event-card">
            <h2>{event.name}</h2>
            <p>{new Date(event.date).toLocaleString()}</p>
            <button onClick={() => onSelectEvent(event.id)}>View Event</button>
          </div>
        ))}
        {!loading && !error && events.length === 0 && (
          <p>No events available.</p>
        )}
      </div>
    </div>
  );
};

export default HomePage;

