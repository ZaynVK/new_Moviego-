const BOOKINGS_STORAGE_KEY = "moviego_bookings";

export const loadBookings = () => {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveBookings = (bookings) => {
  localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
};

export const appendBooking = (booking) => {
  const current = loadBookings();
  const updated = [booking, ...current];
  saveBookings(updated);
  return updated;
};
