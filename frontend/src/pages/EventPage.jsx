import React, { useEffect, useMemo, useState } from "react";
import {
  getEventAvailability,
  holdSeat,
  purchaseTickets,
} from "../services/api";
import SeatGrid from "../components/SeatGrid";

const POLL_INTERVAL_MS = 25000; // 25 seconds

const EventPage = ({ eventId, userId, onBack }) => {
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSection, setSelectedSection] = useState("");
  const [selectedRow, setSelectedRow] = useState("");
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [purchaseMessage, setPurchaseMessage] = useState("");
  const [purchaseError, setPurchaseError] = useState("");

  const sections = useMemo(
    () => (event ? Object.values(event.sections || {}) : []),
    [event]
  );

  const currentRow = useMemo(() => {
    if (!event || !selectedSection || !selectedRow) return null;
    return event.sections[selectedSection]?.rows[selectedRow] || null;
  }, [event, selectedSection, selectedRow]);

  async function loadAvailability() {
    try {
      setError("");
      const data = await getEventAvailability(eventId);
      // Reconcile selected seats against latest availability so we don't allow
      // purchasing seats that became booked or held by someone else.
      if (selectedSection && selectedRow) {
        const section = data.sections[selectedSection];
        const row =
          section && section.rows ? section.rows[selectedRow] : null;
        if (row) {
          setSelectedSeats((prev) =>
            prev.filter((index) => {
              const seat = row.seats[index];
              return (
                seat &&
                !seat.booked &&
                (!seat.holdBy || seat.holdBy === userId)
              );
            })
          );
        } else {
          setSelectedSeats([]);
        }
      }

      setEvent(data);
    } catch (e) {
      setError(e.message || "Failed to load availability");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    loadAvailability();
    const interval = setInterval(() => {
      loadAvailability();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  useEffect(() => {
    // Reset selection when event changes
    setSelectedSection("");
    setSelectedRow("");
    setSelectedSeats([]);
  }, [eventId]);

  const handleToggleSeat = async (sectionName, rowName, index) => {
    const isSameRow =
      selectedSection === sectionName && selectedRow === rowName;
    const isSelected = isSameRow && selectedSeats.includes(index);
    try {
      await holdSeat(eventId, {
        section: sectionName,
        row: rowName,
        seatIndex: index,
        userId,
        hold: !isSelected,
      });

      if (!isSameRow) {
        setSelectedSection(sectionName);
        setSelectedRow(rowName);
        setSelectedSeats([index]);
      } else {
        setSelectedSeats((prev) =>
          isSelected ? prev.filter((i) => i !== index) : [...prev, index]
        );
      }
    } catch (e) {
      const message = e.message || "Failed to update seat hold";
      if (message.includes("Seat is held by another user")) {
        setError("This seat is currently held by another user. Please choose a different seat.");
      } else {
        setError(message);
      }
    }
  };

  const handlePurchase = async (e) => {
    e.preventDefault();
    if (!selectedSection || !selectedRow) {
      setPurchaseError("Please select a section and row.");
      return;
    }
    if (selectedSeats.length === 0) {
      setPurchaseError("Please select at least one seat.");
      return;
    }
    setPurchaseError("");
    setPurchaseMessage("");

    try {
      const seatNumbers = selectedSeats.map((index) => index + 1);
      const result = await purchaseTickets(eventId, {
        section: selectedSection,
        row: selectedRow,
        seatNumbers,
        userId,
      });

      setPurchaseMessage(
        `Purchase successful! Seats: ${result.seats.join(
          ", "
        )}. Remaining seats in row: ${result.remainingSeats}.${
          result.groupDiscount ? " Group discount applied!" : ""
        }`
      );
      setSelectedSeats([]);
      await loadAvailability();
    } catch (e) {
      const message = e.message || "Purchase failed";
      setPurchaseError(message);
      if (
        message.includes("already booked") ||
        message.includes("held by another user") ||
        message.includes("Not enough seats available")
      ) {
        setSelectedSeats([]);
        await loadAvailability();
      }
    }
  };

  return (
    <div className="page">
      <button className="back-button" onClick={onBack}>
        ← Back
      </button>
      {loading && <p>Loading event...</p>}
      {event && (
        <>
          <div className="event-header">
            <div>
              <h1>{event.name}</h1>
              <p className="event-date">
                {new Date(event.date).toLocaleString()}
              </p>
            </div>
            <div className="event-summary">
              <span>Total sections: {sections.length}</span>
            </div>
          </div>

          <div className="event-layout">
            <main className="seat-area">
              <div className="stage">Stage</div>

              <div className="purchase-panel">
                <div>
                  <h3>Selected</h3>
                  <p>
                    {selectedSection && selectedRow
                      ? `${selectedSection} - ${selectedRow}`
                      : "Choose a section and row"}
                  </p>
                  <p>
                    Seats selected:{" "}
                    <strong>{selectedSeats.length}</strong>
                  </p>
                </div>
                <form onSubmit={handlePurchase}>
                  <button
                    type="submit"
                    disabled={
                      !selectedSection ||
                      !selectedRow ||
                      selectedSeats.length === 0
                    }
                    >
                    Purchase Selected Seats
                  </button>
                </form>
              </div>

              {purchaseError && <p className="error">{purchaseError}</p>}
              {purchaseMessage && (
                <p className="success">{purchaseMessage}</p>
              )}
              {error && <p className="error">{error}</p>}

              <div className="sections-seat-grid">
                {sections.map((section) => (
                  <div key={section.name} className="section-seat-block">
                    <h3 className="section-title">{section.name}</h3>
                    {Object.values(section.rows).map((row) => (
                      <SeatGrid
                        key={row.name}
                        sectionName={section.name}
                        row={row}
                        selectedSeats={
                          selectedSection === section.name &&
                          selectedRow === row.name
                            ? selectedSeats
                            : []
                        }
                        onToggleSeat={(index) =>
                          handleToggleSeat(section.name, row.name, index)
                        }
                        currentUserId={userId}
                      />
                    ))}
                  </div>
                ))}
              </div>

              <div className="legend">
                <div>
                  <span className="seat available" /> Available (green)
                </div>
                <div>
                  <span className="seat booked" /> Booked (red)
                </div>
                <div>
                  <span className="seat held" /> Held by others (yellow)
                </div>
                <div>
                  <span className="seat selected" /> Selected (blue)
                </div>
              </div>
            </main>
          </div>

        </>
      )}
    </div>
  );
};

export default EventPage;

