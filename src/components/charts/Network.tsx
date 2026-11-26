"use client";

import { ArrowUpRight } from "lucide-react";
import { useMemo, useState } from "react";
import type { PersonStats } from "@/lib/analysis/types";
import { formatInteger, initials } from "@/lib/format";
import { usePersonColor } from "../ui/people";
import { EmptyState } from "./primitives";

const WIDTH = 620;
const HEIGHT = 480;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;

/**
 * Circular network: node size = messages sent, edge weight = replies exchanged.
 * Hover or tap a person to isolate their connections without overlapping nodes.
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
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);

  const graph = useMemo(() => {
    const messages = new Map(persons.map((person) => [person.name, person.messages]));
    const maxMessages = Math.max(...people.map((name) => messages.get(name) ?? 0), 1);
    const ring = people.length <= 2 ? 130 : 162;
    const nodes = people.map((name, index) => {
      const angle = people.length === 2 ? Math.PI * index : (index / people.length) * Math.PI * 2 - Math.PI / 2;
      return {
        name,
        x: CX + Math.cos(angle) * ring,
        y: CY + Math.sin(angle) * ring,
        angle,
        r: 13 + Math.sqrt((messages.get(name) ?? 0) / maxMessages) * 20,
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

  const focus = hovered ?? pinned;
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
    <div className="space-y-3">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="mx-auto block w-full max-w-[540px]"
        role="img"
        aria-label="Network of who replies to whom"
      >
        {graph.edges.map((edge) => {
          const a = graph.nodes[edge.a];
          const b = graph.nodes[edge.b];
          const involved = focusIndex === edge.a || focusIndex === edge.b;
          const width = 1 + (edge.count / graph.maxEdge) * 10;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          const cx = mx + (CX - mx) * 0.35;
          const cy = my + (CY - my) * 0.35;
          return (
            <path
              key={`${edge.a}-${edge.b}`}
              d={`M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}`}
              fill="none"
              stroke={involved ? colorFor(focus) : "var(--foreground)"}
              strokeOpacity={focusIndex === -1 ? 0.08 + (edge.count / graph.maxEdge) * 0.3 : involved ? 0.85 : 0.04}
              strokeWidth={width}
              strokeLinecap="round"
              className="transition-[stroke-opacity] duration-200"
            />
          );
        })}
        {graph.nodes.map((node) => {
          const isFocused = node.name === focus;
          const dimmed = focusIndex !== -1 && !isFocused && !partners.some((partner) => partner.name === node.name);
          const labelX = node.x + Math.cos(node.angle) * (node.r + 12);
          const labelY = node.y + Math.sin(node.angle) * (node.r + 12);
          const anchor = Math.abs(Math.cos(node.angle)) < 0.25 ? "middle" : Math.cos(node.angle) > 0 ? "start" : "end";
          const shortName = node.name.length > 14 ? `${node.name.slice(0, 13)}…` : node.name;
          return (
            <g
              key={node.name}
              role="button"
              tabIndex={0}
              aria-label={`${node.name}: ${node.messages} messages`}
              aria-pressed={pinned === node.name}
              onMouseEnter={() => setHovered(node.name)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(node.name)}
              onBlur={() => setHovered(null)}
              onClick={() => setPinned((current) => (current === node.name ? null : node.name))}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setPinned((current) => (current === node.name ? null : node.name));
                }
              }}
              className="cursor-pointer outline-none"
              opacity={dimmed ? 0.28 : 1}
              style={{ transition: "opacity 180ms" }}
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={node.r + 3.5}
                fill="var(--card)"
                stroke={isFocused ? "var(--foreground)" : "none"}
                strokeWidth={1.5}
              />
              <circle cx={node.x} cy={node.y} r={node.r} fill={colorFor(node.name)} />
              <text
                x={node.x}
                y={node.y}
                dy="0.35em"
                textAnchor="middle"
                fontSize={node.r > 22 ? 13 : 11}
                fontWeight={600}
                fill={colorFor(node.name) === "var(--series-4)" ? "var(--on-series-4)" : "#fff"}
              >
                {initials(node.name)}
              </text>
              <text x={labelX} y={labelY} dy="0.35em" textAnchor={anchor} fontSize={12} fill="var(--foreground)">
                {shortName}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="bg-inset rounded-lg border px-3.5 py-2.5 text-xs">
        {focus ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-medium text-foreground">{focus}</p>
              <p className="text-muted-foreground mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
                {partners.map((partner) => (
                  <span key={partner.name}>
                    ↔ {partner.name.split(" ")[0]}: <span className="tabular text-foreground">{formatInteger(partner.count)}</span>
                  </span>
                ))}
              </p>
            </div>
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(focus)}
                className="text-primary inline-flex shrink-0 items-center gap-1 font-medium hover:underline"
              >
                Profile
                <ArrowUpRight className="size-3.5" />
              </button>
            ) : null}
          </div>
        ) : (
          <p className="text-muted-foreground">Tap or hover any person to isolate their connections.</p>
        )}
      </div>
    </div>
  );
}
