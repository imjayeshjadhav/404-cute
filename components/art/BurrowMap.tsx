"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { animate, useReducedMotion } from "motion/react";
import { SECTION_BY_ID, type SectionId } from "@/lib/sections";
import {
  CHAMBER_RY,
  EDGES,
  GROUND_Y,
  MAP_HEIGHT,
  MAP_WIDTH,
  NODES,
  routePath,
  routeToPage,
  tunnelPath,
  type NodeId,
} from "@/lib/burrow";

const SOIL = "#5a3e2e";
const SOIL_DEEP = "#3b271c";

/**
 * Directions home, drawn like a pencilled map of the burrow: the site's real
 * pages are the chambers, the tunnels are the links between them, and the
 * dead letter desk is where you are. With `travel`, the letter walks the
 * route to its drawer; with `interactive`, every chamber is a real link.
 */
export function BurrowMap({
  to,
  interactive = false,
  travel = false,
  className,
}: {
  to: SectionId;
  interactive?: boolean;
  travel?: boolean;
  className?: string;
}) {
  const ids = useMemo(() => routeToPage(to), [to]);
  const d = useMemo(() => routePath(ids), [ids]);
  const reduce = useReducedMotion();
  const routeRef = useRef<SVGPathElement>(null);
  const letterRef = useRef<SVGGElement>(null);
  const start = NODES.desk;

  useEffect(() => {
    if (!travel) return;
    const path = routeRef.current;
    const letter = letterRef.current;
    if (!path || !letter) return;
    const length = path.getTotalLength();
    const place = (t: number) => {
      const p = path.getPointAtLength(length * t);
      // The letter posts itself into the chamber at the very end.
      const fade = t > 0.9 ? Math.max(0, (1 - t) / 0.1) : 1;
      letter.setAttribute("transform", `translate(${p.x} ${p.y}) scale(${0.55 + 0.45 * fade})`);
      letter.style.opacity = String(fade);
      path.style.strokeDashoffset = String(1 - t);
    };
    if (reduce) {
      place(1);
      return;
    }
    place(0);
    const controls = animate(0, 1, { duration: 1.8, delay: 0.3, ease: [0.45, 0, 0.2, 1], onUpdate: place });
    return () => controls.stop();
  }, [travel, reduce, d]);

  const chambers = (Object.keys(NODES) as NodeId[]).filter((id) => id !== "surface");

  return (
    <svg
      viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
      className={`block h-auto w-full ${className ?? ""}`}
      role={interactive ? "group" : undefined}
      aria-label={interactive ? "Map of the burrow. Each chamber is a page." : undefined}
      aria-hidden={interactive ? undefined : true}
      focusable="false"
    >
      {/* sky and earth */}
      <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#fff6d6" />
      <path
        d={`M0 ${GROUND_Y} Q 80 ${GROUND_Y - 10} 160 ${GROUND_Y} T 320 ${GROUND_Y} T 480 ${GROUND_Y} T ${MAP_WIDTH} ${GROUND_Y} V ${MAP_HEIGHT} H 0 Z`}
        fill="#f1d684"
      />
      <path
        d={`M0 ${GROUND_Y} Q 80 ${GROUND_Y - 10} 160 ${GROUND_Y} T 320 ${GROUND_Y} T 480 ${GROUND_Y} T ${MAP_WIDTH} ${GROUND_Y}`}
        fill="none"
        stroke="#256b3e"
        strokeWidth={4}
        strokeLinecap="round"
      />
      {/* the big oak, and the way up to it */}
      <rect x={466} y={14} width={9} height={28} fill={SOIL} />
      <circle cx={470} cy={16} r={15} fill="#256b3e" />
      <circle cx={457} cy={22} r={11} fill="#2f7d4a" />
      <circle cx={484} cy={22} r={11} fill="#2f7d4a" />
      <text x={300} y={30} textAnchor="end" fontSize={17} fill="#a8173b" className="font-hand">
        up to home
      </text>

      {/* tunnels */}
      <g fill="none" strokeLinecap="round">
        {EDGES.map(([a, b]) => (
          <path key={`o-${a}-${b}`} d={tunnelPath(a, b)} stroke={SOIL} strokeWidth={18} />
        ))}
        {EDGES.map(([a, b]) => (
          <path key={`i-${a}-${b}`} d={tunnelPath(a, b)} stroke={SOIL_DEEP} strokeWidth={10} />
        ))}
      </g>
      <ellipse cx={NODES.surface.x} cy={GROUND_Y} rx={16} ry={5} fill={SOIL_DEEP} />

      {/* the pencilled route */}
      <path
        ref={routeRef}
        d={d}
        pathLength={1}
        fill="none"
        stroke="#fbd0da"
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={travel ? undefined : "pencil-draw"}
        style={travel ? { strokeDasharray: 1, strokeDashoffset: 1 } : undefined}
      />

      {/* chambers */}
      {chambers.map((id) => {
        const node = NODES[id];
        const isDest = id === to;
        const isDesk = id === "desk";
        const shape = (
          <g transform={`translate(${node.x} ${node.y})`}>
            {isDest && (
              <ellipse
                rx={node.rx + 9}
                ry={CHAMBER_RY + 9}
                fill="none"
                stroke="#c21e46"
                strokeWidth={2.5}
                strokeDasharray="5 6"
                className="anim-glow"
              />
            )}
            <ellipse
              className="chamber-shape"
              rx={node.rx}
              ry={CHAMBER_RY}
              fill={isDest ? "#c21e46" : isDesk ? "#fbe7a1" : "#fff6d6"}
              stroke={SOIL_DEEP}
              strokeWidth={3}
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={19}
              fill={isDest ? "#fff6d6" : "#3c3633"}
              className="font-hand"
            >
              {node.label}
            </text>
          </g>
        );
        if (interactive && id !== "desk") {
          const section = SECTION_BY_ID[id as SectionId];
          return (
            <Link key={id} href={section.href} className="map-chamber" aria-label={`${section.label} page`}>
              {shape}
            </Link>
          );
        }
        return <g key={id}>{shape}</g>;
      })}

      <text x={start.x} y={start.y + CHAMBER_RY + 22} textAnchor="middle" fontSize={17} fill="#a8173b" className="font-hand">
        you are here
      </text>

      {/* the letter, walking the route */}
      {travel && (
        <g ref={letterRef} transform={`translate(${start.x} ${start.y})`}>
          <rect x={-15} y={-10} width={30} height={20} rx={2} fill="#fff6d6" stroke="#c21e46" strokeWidth={2.5} />
          <path d="M-15 -10 L0 3 L15 -10" fill="none" stroke="#c21e46" strokeWidth={2.5} strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}
