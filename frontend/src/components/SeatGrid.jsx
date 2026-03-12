import React from "react";

const SeatGrid = ({
  sectionName,
  row,
  selectedSeats,
  onToggleSeat,
  currentUserId,
}) => {
  if (!row) return null;

  return (
    <div className="seat-grid-wrapper">
      <div className="row-header">
        <span className="row-name">{row.name}</span>
      </div>
      <div className="seat-grid">
        {row.seats.map((seat, index) => {
          const number = index + 1;
          let statusClass = "available";
          let disabled = false;

          if (seat.booked) {
            statusClass = "booked";
            disabled = true;
          } else if (seat.holdBy && seat.holdBy !== currentUserId) {
            statusClass = "held";
            disabled = true;
          } else if (selectedSeats.includes(index)) {
            statusClass = "selected";
          } else {
            statusClass = "available";
          }

          return (
            <button
              key={index}
              className={`seat ${statusClass}`}
              disabled={disabled}
              onClick={() => onToggleSeat(index)}
            >
              {number}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SeatGrid;

