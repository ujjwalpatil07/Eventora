import { useState } from "react";
import { Plus, CalendarDays, Shapes, TicketX } from "lucide-react";
import { Button, Notice } from "../components/UI";
import { Results } from "../components/Results";
import { Table } from "../features/admin/Table";
import { Editor } from "../features/admin/Editor";
import { Seats, Removal } from "../features/admin/Inventory";
import { useList } from "../hooks/useList";
import { adminEvents } from "../services/events";
import type { Action } from "../types/management";
import "../features/admin/manage.css";

export default function Manage() {
  const list = useList(adminEvents);
  const [action, select] = useState<Action>();
  const [feedback, show] = useState("");
  function open(value: Action) {
    show("");
    select(value);
  }
  const handlers = {
    close: () => select(undefined),
    done: (text: string) => {
      show(text);
      select(undefined);
      list.refresh();
    },
  };
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1>Manage Events</h1>
        <Button onClick={() => open({ kind: "create" })}>
          <Plus />
          Create event
        </Button>
      </div>
      {action &&
        (action.kind === "delete" ? (
          <Removal event={action.event} {...handlers} />
        ) : action.kind === "seats" ? (
          <Seats event={action.event} {...handlers} />
        ) : (
          <Editor event={action.event} {...handlers} />
        ))}
      {feedback && <Notice>{feedback}</Notice>}
      {!list.error && !list.loading && (
        <div className="metrics">
          <div>
            <CalendarDays />
            Total events<strong>{list.items.length}</strong>
          </div>
          <div>
            <Shapes />
            Categories
            <strong>{new Set(list.items.map((e) => e.category)).size}</strong>
          </div>
          <div>
            <TicketX />
            No seats left
            <strong>
              {list.items.filter((e) => !e.availableSeats).length}
            </strong>
          </div>
        </div>
      )}
      <Results
        list={list}
        empty="No events yet"
        action={
          <p className="sub">Create an event to start selling tickets.</p>
        }
      >
        <Table events={list.items} open={open} />
      </Results>
    </div>
  );
}
