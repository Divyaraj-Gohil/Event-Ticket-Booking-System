import React, { useEffect, useState } from "react";
import HomePage from "./pages/HomePage";
import EventPage from "./pages/EventPage";

function getOrCreateUserId() {
  const key = "ticket_user_id";
  let id = window.localStorage.getItem(key);
  if (!id) {
    id = Math.random().toString(36).slice(2);
    window.localStorage.setItem(key, id);
  }
  return id;
}

const App = () => {
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [userId, setUserId] = useState("");

  useEffect(() => {
    setUserId(getOrCreateUserId());
  }, []);

  if (!selectedEventId) {
    return (
      <HomePage
        onSelectEvent={(id) => {
          setSelectedEventId(id);
        }}
      />
    );
  }

  return (
    <EventPage
      eventId={selectedEventId}
      userId={userId}
      onBack={() => setSelectedEventId(null)}
    />
  );
};

export default App;

