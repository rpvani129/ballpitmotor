"use client";

import { vehicleFilterNames } from "@/lib/vehicle-order";
import Link from "next/link";
import EventCalendar from "./EventCalendar";
import { useMemo, useState } from "react";
import { formatLap } from "@/lib/grid";

type EventRow = {
  id: string;
  business_id: string;
  event_date: string;
  event_name: string;
  track_name: string;
  configuration_name: string;
  organization_name: string | null;
  status: string;
  tire_set_id: string | null;
  front_pad_set_id: string | null;
  rear_pad_set_id: string | null;
  vehicles: { name: string; status: string; business_id: string } | null;
  sessions: { best_lap_ms: number | null }[];
};

type SortMode = "date-desc" | "date-asc" | "lap-asc" | "lap-desc" | "name-asc";

const fastestLap = (event: EventRow) => {
  const laps = event.sessions.map((session) => session.best_lap_ms).filter((lap): lap is number => lap != null);
  return laps.length ? Math.min(...laps) : null;
};

export default function EventIndex({ events, initialTireSetId = "", initialPadSetId = "", consumableLabel = "" }: { events: EventRow[]; initialTireSetId?: string; initialPadSetId?: string; consumableLabel?: string }) {
  const [view, setView] = useState<"list" | "calendar">("list");
  const [search, setSearch] = useState("");
  const [track, setTrack] = useState("");
  const [configuration, setConfiguration] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [sort, setSort] = useState<SortMode>("date-desc");
  const [tireSetId, setTireSetId] = useState(initialTireSetId);
  const [padSetId, setPadSetId] = useState(initialPadSetId);

  const tracks = useMemo(() => [...new Set(events.map((event) => event.track_name))].sort(), [events]);
  const configurations = useMemo(() => [...new Set(events.filter((event) => !track || event.track_name === track).map((event) => event.configuration_name))].sort(), [events, track]);
  const vehicles = useMemo(() => vehicleFilterNames(events), [events]);

  const visibleEvents = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return events.filter((event) =>
      (!track || event.track_name === track) &&
      (!configuration || event.configuration_name === configuration) &&
      (!vehicle || event.vehicles?.name === vehicle) &&
      (!tireSetId || event.tire_set_id === tireSetId) &&
      (!padSetId || event.front_pad_set_id === padSetId || event.rear_pad_set_id === padSetId) &&
      (!needle || [event.business_id, event.event_name, event.organization_name, event.track_name, event.configuration_name, event.vehicles?.name].some((value) => value?.toLowerCase().includes(needle)))
    ).sort((a, b) => {
      if (sort === "date-asc") return a.event_date.localeCompare(b.event_date) || a.business_id.localeCompare(b.business_id);
      if (sort === "date-desc") return b.event_date.localeCompare(a.event_date) || b.business_id.localeCompare(a.business_id);
      if (sort === "name-asc") return a.event_name.localeCompare(b.event_name);
      const aLap = fastestLap(a);
      const bLap = fastestLap(b);
      if (aLap == null && bLap == null) return 0;
      if (aLap == null) return 1;
      if (bLap == null) return -1;
      return sort === "lap-asc" ? aLap - bLap : bLap - aLap;
    });
  }, [events, search, track, configuration, vehicle, tireSetId, padSetId, sort]);

  const reset = () => { setSearch(""); setTrack(""); setConfiguration(""); setVehicle(""); setTireSetId(""); setPadSetId(""); setSort("date-desc"); };
  const hasConsumableFilter = Boolean(tireSetId || padSetId);

  return (
    <div className="event-index">
      <div className="event-filters">
        <label className="filter-search">Search<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Event, ID or organization" /></label>
        <label>Track<select value={track} onChange={(event) => { setTrack(event.target.value); setConfiguration(""); }}><option value="">All tracks</option>{tracks.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Configuration<select value={configuration} onChange={(event) => setConfiguration(event.target.value)}><option value="">All configurations</option>{configurations.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Vehicle<select value={vehicle} onChange={(event) => setVehicle(event.target.value)}><option value="">All vehicles</option>{vehicles.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Sort<select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}><option value="date-desc">Newest date</option><option value="date-asc">Oldest date</option><option value="lap-asc">Fastest lap: low to high</option><option value="lap-desc">Fastest lap: high to low</option><option value="name-asc">Event name</option></select></label>
        <button className="text-button event-filter-reset" type="button" onClick={reset}>Reset</button>
      </div>
      {hasConsumableFilter && <div className="event-active-filter"><div><span>{tireSetId ? "Tire usage" : "Pad usage"}</span><strong>Events assigned to {consumableLabel || "selected set"}</strong></div><button className="text-button" type="button" onClick={() => { setTireSetId(""); setPadSetId(""); }}>Clear filter</button></div>}
      <p className="event-result-count">Showing <strong>{visibleEvents.length}</strong> of {events.length} events</p>
      <div className="event-view-toggle" role="group" aria-label="Event view">
        {(["list", "calendar"] as const).map(mode => <button className={`button ${view === mode ? "primary" : "ghost"}`} key={mode} type="button" aria-pressed={view === mode} onClick={() => setView(mode)}>{mode === "list" ? "List" : "Calendar"}</button>)}
      </div>
      {view === "calendar" ? <EventCalendar items={visibleEvents.map(event => ({ id: event.id, title: event.event_name, subtitle: `${event.track_name}${event.vehicles ? ` · ${event.vehicles.name}` : ''}`, startDate: event.event_date }))} renderEvent={id => {
        const event = visibleEvents.find(item => item.id === id)!;
        return <article className="discover-card" key={event.id}><div><p className="eyebrow">{event.event_date} · {event.business_id}</p><h2><Link href={`/dashboard/events/${event.id}`}>{event.event_name}</Link></h2><p>{event.track_name} · {event.configuration_name}</p><p>{event.vehicles?.name || "No vehicle assigned"} · {event.organization_name || "Independent"} · {event.status}</p><p>{event.sessions.length} sessions · Best lap: {formatLap(fastestLap(event))}</p></div><Link className="button primary" href={`/dashboard/events/${event.id}`}>View my event</Link></article>;
      }} /> : <div className="event-table" role="table" aria-label="Events">
        <div className="event-table-head" role="row"><span>Date</span><span>Event</span><span>Vehicle</span><span>Track + configuration</span><span>Fastest lap</span><span>Sessions</span></div>
        {visibleEvents.map((event) => {
          const bestLap = fastestLap(event);
          return <Link className="event-table-row" role="row" href={`/dashboard/events/${event.id}`} key={event.id}>
            <time>{new Date(`${event.event_date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</time>
            <div><strong>{event.event_name}</strong><span>{event.business_id} · {event.organization_name || "Independent"}{event.status === "planned" && !event.sessions.length ? " · Planned" : ""}</span></div>
            <span>{event.vehicles?.name ?? "—"}</span>
            <div><strong>{event.track_name}</strong><span>{event.configuration_name}</span></div>
            <b className={bestLap != null ? "lap-value" : "lap-value empty"}>{formatLap(bestLap)}</b>
            <span>{event.sessions.length}</span>
          </Link>;
        })}
      </div>}
      {!visibleEvents.length && <div className="empty-state compact"><strong>No matching events.</strong><p>Change a filter or reset the event index.</p></div>}
    </div>
  );
}
