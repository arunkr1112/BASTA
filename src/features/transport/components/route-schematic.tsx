import { useMemo } from 'react';

import { cn } from '@/lib/utils';

export interface SchematicStop {
  id: string;
  routeId: string;
  name: string;
  order: number;
  lat: number;
  lng: number;
  /** Stop already passed on the current trip (drawn filled). */
  passed?: boolean;
}

export interface SchematicMarker {
  id: string;
  label: string;
  lat: number;
  lng: number;
  tone?: 'running' | 'completed' | 'idle';
}

interface RouteSchematicProps {
  stops: SchematicStop[];
  /** Order of routes drives the colour each polyline gets. */
  routeIds?: string[];
  routeLabel?: (routeId: string) => string;
  markers?: SchematicMarker[];
  /** Fixed reference point (e.g. the school) drawn as a square. */
  anchor?: { label: string; lat: number; lng: number };
  className?: string;
  ariaLabel: string;
}

const W = 400;
const H = 240;
const PAD = 28;
const ROUTE_COLOURS = ['var(--chart-1)', 'var(--chart-3)', 'var(--chart-2)', 'var(--chart-4)', 'var(--chart-5)'];

const markerToneClass: Record<NonNullable<SchematicMarker['tone']>, string> = {
  running: 'fill-teal',
  completed: 'fill-ink-2',
  idle: 'fill-line-2',
};

/**
 * Plots stops by latitude/longitude normalised into a fixed box and joins them per route.
 * It is a schematic, not a map: distances are relative and roads are not drawn.
 */
export function RouteSchematic({ stops, routeIds, routeLabel, markers = [], anchor, className, ariaLabel }: RouteSchematicProps) {
  const { project, routes } = useMemo(() => {
    const points = [...stops, ...markers, ...(anchor ? [anchor] : [])];
    const lats = points.map((p) => p.lat);
    const lngs = points.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const spanLat = maxLat - minLat || 1;
    const spanLng = maxLng - minLng || 1;
    // Keep aspect roughly honest for small areas: scale both axes by the larger span.
    const scale = Math.min((W - PAD * 2) / spanLng, (H - PAD * 2) / spanLat);
    const offsetX = (W - spanLng * scale) / 2;
    const offsetY = (H - spanLat * scale) / 2;
    const project = (lat: number, lng: number) => ({
      x: points.length <= 1 ? W / 2 : offsetX + (lng - minLng) * scale,
      y: points.length <= 1 ? H / 2 : H - (offsetY + (lat - minLat) * scale),
    });
    const ids = routeIds ?? Array.from(new Set(stops.map((s) => s.routeId)));
    const routes = ids.map((id, i) => ({
      id,
      colour: ROUTE_COLOURS[i % ROUTE_COLOURS.length]!,
      stops: stops.filter((s) => s.routeId === id).sort((a, b) => a.order - b.order),
    }));
    return { project, routes };
  }, [stops, markers, anchor, routeIds]);

  if (stops.length === 0 && markers.length === 0) {
    return (
      <div className={cn('flex h-48 items-center justify-center rounded-xl border border-dashed border-line-2 text-sm text-muted-foreground', className)}>
        Add stops with coordinates to see the schematic.
      </div>
    );
  }

  return (
    <figure className={cn('space-y-2', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} className="h-auto w-full rounded-xl border border-line bg-paper-2/60">
        <defs>
          <pattern id="transport-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" className="stroke-line" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#transport-grid)" />

        {routes.map((r) => {
          if (r.stops.length === 0) return null;
          const pts = r.stops.map((s) => project(s.lat, s.lng));
          const anchorPt = anchor ? project(anchor.lat, anchor.lng) : null;
          const path = [...(anchorPt ? [anchorPt] : []), ...pts].map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
          return (
            <g key={r.id}>
              <path d={path} fill="none" style={{ stroke: r.colour }} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />
              {r.stops.map((s, i) => {
                const p = pts[i]!;
                return (
                  <g key={s.id}>
                    <circle cx={p.x} cy={p.y} r={5} strokeWidth={2} style={{ fill: s.passed ? r.colour : 'var(--card)', stroke: s.passed ? 'var(--card)' : r.colour }} />
                    <text x={p.x + 8} y={p.y - 6} className="fill-foreground" fontSize="9" fontWeight={500}>
                      {s.order}. {s.name}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}

        {anchor
          ? (() => {
              const p = project(anchor.lat, anchor.lng);
              return (
                <g>
                  <rect x={p.x - 6} y={p.y - 6} width={12} height={12} rx={2} className="fill-navy stroke-card" strokeWidth={2} />
                  <text x={p.x + 10} y={p.y + 4} className="fill-foreground" fontSize="9" fontWeight={600}>
                    {anchor.label}
                  </text>
                </g>
              );
            })()
          : null}

        {markers.map((m) => {
          const p = project(m.lat, m.lng);
          return (
            <g key={m.id} aria-label={m.label}>
              <circle cx={p.x} cy={p.y} r={11} className="fill-teal/20">
                {m.tone === 'running' ? <animate attributeName="r" values="9;14;9" dur="2s" repeatCount="indefinite" /> : null}
              </circle>
              <circle cx={p.x} cy={p.y} r={7} className={cn('stroke-card', markerToneClass[m.tone ?? 'idle'])} strokeWidth={2} />
              <text x={p.x} y={p.y + 3} textAnchor="middle" className="fill-card" fontSize="8" fontWeight={700}>
                B
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Schematic only</span>
        <span>Stops are placed by latitude/longitude; roads and real distances are not shown.</span>
        {routes.length > 1 && routeLabel
          ? routes.map((r) => (
              <span key={r.id} className="inline-flex items-center gap-1">
                <span className="inline-block size-2.5 rounded-full" style={{ background: r.colour }} aria-hidden />
                {routeLabel(r.id)}
              </span>
            ))
          : null}
      </figcaption>
    </figure>
  );
}
