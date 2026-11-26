"use client";

import { useMemo, useState } from "react";
import type { PersonStats } from "@/lib/analysis/types";
import { formatInteger, initials } from "@/lib/format";
import { usePersonColor } from "../ui/people";
import { EmptyState } from "./primitives";

const SIZE = 520;
const CENTER = SIZE / 2;

/**
 * Circular network: node size = messages sent, edge weight = replies exchanged.
 * Hovering a person isolates their connections.
 */
export function NetworkGraph({
  people,
  counts,
  persons,
  onSelect,
}: {
  people: string[];
  counts: number[][];
  persons: PersonStats[];
  onSelect?: (name: string) => void;
}) {
  const colorFor = usePersonColor();
  const [focus, setFocus] = useState<string | null>(null);

  const graph = useMemo(() => {
    const messages = new Map(persons.map((person) => [person.name, person.messages]));
    const maxMessages = Math.max(...people.map((name) => messages.get(name) ?? 0), 1);
    const ring = people.length <= 2 ? 150 : 185;
    const nodes = people.map((name, index) => {
      const angle = people.length === 2 ? Math.PI * index : (index / people.length) * Math.PI * 2 - Math.PI / 2;
      return {
        name,
        x: CENTER + Math.cos(angle) * ring,
        y: CENTER + Math.sin(angle) * ring,
        angle,
        r: 14 + Math.sqrt((messages.get(name) ?? 0) / maxMessages) * 22,
        messages: messages.get(name) ?? 0,
      };
    });
    const edges: { a: number; b: number; count: number }[] = [];
    for (let a = 0; a < people.length; a += 1) {
      for (let b = a + 1; b < people.length; b += 1) {
        const count = (counts[a]?.[b] ?? 0) + (counts[b]?.[a] ?? 0);
        if (count > 0) edges.push({ a, b, count });
      }
    }
    const maxEdge = Math.max(...edges.map((edge) => edge.count), 1);
    return { nodes, edges: edges.filter((edge) => edge.count >= maxEdge * 0.03), maxEdge };
  }, [people, counts, persons]);

  if (people.length < 2 || graph.edges.length === 0) {
    return <EmptyState>Needs at least two people talking to each other.</EmptyState>;
  }

  const focusIndex = focus ? people.indexOf(focus) : -1;
  const partners =
    focusIndex >= 0
      ? graph.edges
          .filter((edge) => edge.a === focusIndex || edge.b === focusIndex)
          .sort((x, y) => y.count - x.count)
          .slice(0, 3)
          .map((edge) => ({ name: people[edge.a === focusIndex ? edge.b : edge.a], count: edge.count }))
      : [];

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto block w-full max-w-[520px]" role="img" aria-label="Network of who replies to whom">
        {graph.edges.map((edge) => {
          const a = graph.nodes[edge.a];
          const b = graph.nodes[edge.b];
          const involved = focusIndex === edge.a || focusIndex === edge.b;
          const width = 1 + (edge.count / graph.maxEdge) * 11;
          // Gentle curve towards the centre keeps parallel-ish edges readable.
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          const cx = mx + (CENTER - mx) * 0.35;
          const cy = my + (CENTER - my) * 0.35;
          return (
            <path
              key={`${edge.a}-${edge.b}`}
              d={`M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}`}
              fill="none"
              stroke={involved ? colorFor(focus) : "var(--foreground)"}
              strokeOpacity={focusIndex === -1 ? 0.08 + (edge.count / graph.maxEdge) * 0.32 : involved ? 0.85 : 0.04}
              strokeWidth={width}
              strokeLinecap="round"
              className="transition-[stroke-opacity] duration-200"
            />
          );
        })}
        {graph.nodes.map((node) => {
          const dimmed = focusIndex !== -1 && node.name !== focus && !partners.some((partner) => partner.name === node.name);
          const labelX = node.x + Math.cos(node.angle) * (node.r + 10);
          const labelY = node.y + Math.sin(node.angle) * (node.r + 10);
          const anchor = Math.abs(Math.cos(node.angle)) < 0.3 ? "middle" : Math.cos(node.angle) > 0 ? "start" : "end";
          return (
            <g
              key={node.name}
              role="button"
              tabIndex={0}
              aria-label={`${node.name}: ${node.messages} messages`}
              onMouseEnter={() => setFocus(node.name)}
              onMouseLeave={() => setFocus(null)}
              onFocus={() => setFocus(node.name)}
              onBlur={() => setFocus(null)}
              onClick={() => onSelect?.(node.name)}
              onKeyDown={(event) => event.key === "Enter" && onSelect?.(node.name)}
              className="cursor-pointer outline-none"
              opacity={dimmed ? 0.3 : 1}
              style={{ transition: "opacity 200ms" }}
            >
              <circle cx={node.x} cy={node.y} r={node.r + 3} fill="var(--card)" />
              <circle cx={node.x} cy={node.y} r={node.r} fill={colorFor(node.name)} />
              <text x={node.x} y={node.y} dy="0.35em" textAnchor="middle" fontSize={node.r > 24 ? 14 : 11} fontWeight={600} fill={colorFor(node.name) === "var(--series-4)" ? "var(--on-series-4)" : "#fff"}>
                {initials(node.name)}
              </text>
              <text x={labelX} y={labelY} dy="0.35em" textAnchor={anchor} fontSize={12} fill="var(--foreground)">
                {node.name.length > 16 ? `${node.name.slice(0, 15)}…` : node.name}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="text-muted-foreground pointer-events-none absolute top-0 left-0 min-h-16 text-xs">
        {focus ? (
          <div className="bg-card rounded-xl border p-3 shadow-lg">
            <p className="text-foreground font-semibold">{focus}</p>
            {partners.map((partner) => (
              <p key={partner.name}>
                ↔ {partner.name}: <span className="tabular text-foreground">{formatInteger(partner.count)}</span>
              </p>
            ))}
          </div>
        ) : (
          <p>Hover a person to isolate their connections.</p>
        )}
      </div>
    </div>
  );
}
