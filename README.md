## Event Ticket Booking System

Mini full-stack demo for an in-memory event ticket booking system with row-level locking and seat holds.

### Tech Stack

- **Backend**: Node.js, Express, TypeScript (in-memory store)
- **Frontend**: React, Vite, simple CSS (no UI frameworks)

### Project Structure

- `backend/` – Express + TypeScript API
- `frontend/` – React UI

### Backend – Setup & Run

From the `backend` folder:

```bash
npm install
npm run dev
```

This starts the API on `http://localhost:4000`.

#### API Routes (all under `/api`)

- `POST /events`
  - Creates an event.
  - Body matches the schema from the prompt (`name`, `date`, `sections[]`, `rows[]`, `totalSeats`).
- `GET /events`
  - Returns `{ id, name, date }` list.
- `GET /events/:id/availability`
  - Returns full event structure: sections, rows, `availableSeats`, and individual seats:
    - `seatNo` – 1-based seat number unique within the row
    - `booked` – whether the seat is sold
    - `holdBy` – user id currently holding the seat, or `null`
- `POST /events/:id/purchase`
  - Body:
    ```json
    {
      "section": "Section A",
      "row": "Row 1",
      "seatNumbers": [1, 2, 3],
      "userId": "optional-user-id"
    }
    ```
  - Performs row-level locking, validates availability, allocates seats, and returns:
    ```json
    {
      "success": true,
      "seats": [1, 2, 3],
      "groupDiscount": true,
      "remainingSeats": 7
    }
    ```
- `POST /events/:id/hold`
  - Used by the frontend to simulate seat holds when the user clicks a seat.
  - Body:
    ```json
    {
      "section": "Section A",
      "row": "Row 1",
      "seatIndex": 0,
      "userId": "some-user-id",
      "hold": true
    }
    ```
  - Sets or releases a temporary hold on a single seat for 45 seconds.

The backend seeds a sample `"Concert XYZ"` event on startup so the UI has data immediately.

### Frontend – Setup & Run

From the `frontend` folder:

```bash
npm install
npm start
```

This starts Vite on `http://localhost:5173`.

Make sure the backend is running on `http://localhost:4000` before using the UI.

### Frontend Behavior

- **Home Page (`HomePage.jsx`)**
  - Calls `GET /api/events`.
  - Shows event cards with name, date, and a **View Event** button.
  - Has a **Create Event** button that opens a dynamic event builder:
    - Event name and date/time.
    - One or more **sections**, each with:
      - Editable section name.
      - One or more **rows** (`name`, `totalSeats`).
    - Frontend validation ensures:
      - Name and date are required.
      - At least one section and one row per section.
      - Each row has at least 1 seat.
    - Submits to `POST /api/events` with the same schema as above.

- **Event Page (`EventPage.jsx`)**
  - Calls `GET /api/events/:id/availability` to show sections, rows, and seat grids.
  - Polls availability every ~25 seconds using `setInterval` and reconciles the user's currently selected seats so they are dropped if they become booked or held by someone else.
  - Theatre-style layout:
    - A `Stage` label at the top.
    - Each section is rendered as a card containing its rows and seats, resembling a mini seating block.
  - Booking flow:
    - User clicks seats directly in the grid (no manual quantity entry).
    - Only seats in the most recently interacted row/section are treated as selected.
    - Calls `POST /api/events/:id/purchase` with explicit `seatNumbers`.
    - Shows success message, remaining seats, and group discount info (for 4 or more seats).
    - On purchase conflicts (e.g. seat already booked or held by another user), clears the selection and reloads availability.

- **Seat Grid (`SeatGrid.jsx`)**
  - Renders seats with CSS grid:
    - **Green**: available
    - **Red**: booked
    - **Yellow**: held by other users
    - **Blue**: selected/held by current user
  - Clicking a seat:
    - Calls `POST /api/events/:id/hold` to hold/unhold the seat for the current user.
    - The current user is identified by a random ID stored in `localStorage`.
    - If a seat is held by another user, the UI shows a friendly message explaining this.

### Concurrency & Locking

- Each row has:
  - `availableSeats` – fast availability check.
  - `seats[]` – per-seat state (`seatNo`, `booked`, `holdBy`).
  - `lock` – simple row-level lock flag.
- Purchase flow:
  1. Check `row.lock`.
  2. If locked, return conflict.
  3. Set `row.lock = true`.
  4. Validate each requested `seatNo`:
     - Seat exists in the row.
     - Not already booked.
     - Not held by a different user.
  5. Count how many of the requested seats are currently free (not held by the buyer) and ensure this does not exceed `availableSeats`.
  6. Decrement `availableSeats` only for those free seats and mark all requested seats as booked.
  7. Release lock in a `finally` block to avoid deadlocks.

### Seat Holds

- Holds last **45 seconds** and are tracked on each seat as `holdBy` (user id) plus an internal timeout token.
- A background timeout per seat automatically clears `holdBy` and increments `availableSeats` if the seat is still unbooked and held by the same user when the timer fires.
- Frontend uses `/api/events/:id/hold` while the user is interacting with the seat grid to simulate real-time seat reservation behavior.

