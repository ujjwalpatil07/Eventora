import { api } from "./api";
import type { EventRecord } from "./events";

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPricePaise: number;
  totalPricePaise: number;
  status: "confirmed" | "cancelled";
  bookedAt: string;
  cancelledAt: string | null;
}

export interface HistoryItem extends Booking {
  event: EventRecord;
}

export async function bookTickets(eventId: string, tickets: number) {
  const response = await api.post<{ data: Booking }>(
    "/events/" + encodeURIComponent(eventId) + "/book",
    { tickets },
  );
  return response.data.data;
}

export async function myBookings() {
  const response = await api.get<{ data: HistoryItem[] }>("/bookings/me");
  return response.data.data;
}

export async function cancelBooking(bookingId: string) {
  const response = await api.post<{ data: Booking }>(
    "/bookings/" + encodeURIComponent(bookingId) + "/cancel",
  );
  return response.data.data;
}
