import type { EventRecord } from "../services/events";
export type Action =
  | { kind: "create"; event?: undefined }
  | { kind: "edit" | "delete" | "seats"; event: EventRecord };
export interface Actions {
  close: () => void;
  done: (text: string) => void;
}
