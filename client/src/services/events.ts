import { api } from "./api";

export type EventCategory =
  "Concert" | "Conference" | "Sports" | "Theatre" | "Other";
export interface EventDetails {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPricePaise: number;
}

export interface CreateEvent extends EventDetails {
  availableSeats: number;
}

export interface EventRecord extends CreateEvent {
  id: string;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: string;
  to?: string;
  minPricePaise?: number;
  maxPricePaise?: number;
}

type Single = { data: EventRecord };
type List = { data: EventRecord[] };

export async function upcomingEvents() {
  return (await api.get<List>("/events")).data.data;
}
export async function searchEvents(filters: EventFilters = {}) {
  return (await api.get<List>("/events/search", { params: filters })).data.data;
}
export async function adminEvents() {
  return (await api.get<List>("/events/admin")).data.data;
}
export async function createEvent(input: CreateEvent) {
  return (await api.post<Single>("/events", input)).data.data;
}
export async function updateEvent(id: string, details: EventDetails) {
  return (await api.put<Single>("/events/" + encodeURIComponent(id), details))
    .data.data;
}
export async function deleteEvent(id: string) {
  return (await api.delete<Single>("/events/" + encodeURIComponent(id))).data
    .data;
}
export async function addSeats(id: string, seats: number) {
  return (
    await api.post<Single>("/events/" + encodeURIComponent(id) + "/add-seats", {
      seats,
    })
  ).data.data;
}
