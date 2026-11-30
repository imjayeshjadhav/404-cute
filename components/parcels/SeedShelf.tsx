"use client";

import { useEffect, useState } from "react";
import { GROWTH_NAMES, PACKETS, PACKET_BY_ID, growthStage, type Growth, type Packet } from "@/lib/data/parcels";
import { formatAnnas } from "@/lib/data/rates";
import { GARDEN_KEY, PLANTER_SIZE, plant, serializeGarden } from "@/lib/garden";
import { useGarden, useGardenClock } from "@/lib/hooks";
import { removeKey, writeKey } from "@/lib/store";
import { completeTask } from "@/lib/journey";
import { TOMATO_LABEL } from "@/lib/story";

const STEM = "#256b3e";

/** One plant, drawn at its stage of growth. */
function PlantArt({ packet, stage }: { packet: Packet; stage: Growth }) {
  return (
    <svg viewBox="0 0 80 110" className="h-full w-full" aria-hidden="true" focusable="false">
      <path d="M8 104Q40 84 72 104V110H8Z" fill="#7a5238" stroke="#3b271c" strokeWidth="2.5" />
      {stage === 0 && <ellipse cx="40" cy="97" rx="5" ry="3.2" fill="#f2d26a" stroke="#3b271c" strokeWidth="1.5" />}
      {stage >= 1 && (
        <g stroke={STEM} strokeWidth="3.5" strokeLinecap="round" fill="none">
          <path d={`M40 98V${stage === 1 ? 80 : stage === 2 ? 58 : 42}`} />
        </g>
      )}
      {stage >= 1 && (
        <g fill={STEM} stroke="#163f25" strokeWidth="1.5">
          <ellipse cx="31" cy="84" rx="9" ry="4.5" transform="rotate(-25 31 84)" />
          <ellipse cx="49" cy="84" rx="9" ry="4.5" transform="rotate(25 49 84)" />
        </g>
      )}
      {stage >= 2 && (
        <g fill={STEM} stroke="#163f25" strokeWidth="1.5">
          <ellipse cx="29" cy="68" rx="10" ry="5" transform="rotate(-30 29 68)" />
          <ellipse cx="51" cy="68" rx="10" ry="5" transform="rotate(30 51 68)" />
          <ellipse cx="32" cy="54" rx="8" ry="4" transform="rotate(-35 32 54)" />
          <ellipse cx="48" cy="54" rx="8" ry="4" transform="rotate(35 48 54)" />
        </g>
      )}
      {stage === 3 && (
        <g stroke="#3b271c" strokeWidth="1.5">
          {[0, 72, 144, 216, 288].map((d) => (
            <ellipse key={d} cx="40" cy="30" rx="6" ry="11" fill={packet.bloom} transform={`rotate(${d} 40 40)`} />
          ))}
          <circle cx="40" cy="40" r="6" fill={packet.id === "tulsi" || packet.id === "mogra" || packet.id === "curry-leaf" ? "#f2d26a" : "#8a6a0a"} />
        </g>
      )}
    </svg>
  );
}

function PacketButton({ packet, selected, onPick }: { packet: Packet; selected: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      className="packet"
      aria-pressed={selected}
      aria-label={`${packet.name}, ${formatAnnas(packet.price)}. ${packet.note}`}
      onClick={onPick}
      style={{ ["--packet" as string]: packet.colour }}
    >
      <span className="packet-band" aria-hidden="true" />
      <span className="packet-name" aria-hidden="true">
        {packet.name}
      </span>
      <span className="packet-price" aria-hidden="true">
        {formatAnnas(packet.price)}
      </span>
    </button>
  );
}

/**
 * A shelf of seed packets and a planter with four plots. Pick a packet to
 * read its label, plant it, and it grows in real time (and keeps growing
 * while you are away). Kept in this browser only.
 */
export function SeedShelf() {
  const garden = useGarden();
  const now = useGardenClock(garden);
  const [pickedId, setPickedId] = useState(PACKETS[0].id);
  const [message, setMessage] = useState("");
  const picked = PACKET_BY_ID[pickedId];
  const full = garden.length >= PLANTER_SIZE;

  // The story's second clue: once the Old greenhouse tomato sprouts, its label says where it grew up.
  const tomato = garden.find((p) => p.p === "greenhouse-tomato");
  const tomatoUp = Boolean(tomato && now > 0 && growthStage(now - tomato.t) >= 1);
  useEffect(() => {
    if (tomatoUp) completeTask("house");
  }, [tomatoUp]);

  const doPlant = () => {
    const result = plant(garden, picked.id, Date.now());
    if (!result.planted) {
      setMessage("The planter is full. Clear it, or wait for the plants to grow and then clear it.");
      return;
    }
    writeKey(GARDEN_KEY, serializeGarden(result.plants));
    setMessage(`Planted ${picked.name}. ${picked.sow}.`);
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <section aria-labelledby="shelf-title">
        <h2 id="shelf-title" className="text-3xl text-wine">
          The shelf
        </h2>
        <p className="mt-1 text-pencil">Six packets. Pick one to read its label.</p>
        <div className="wood mt-4 rounded-2xl p-4 shadow-[0_18px_30px_-20px_rgb(59_39_28/0.7)]">
          <ul className="grid grid-cols-3 gap-x-3 gap-y-6">
            {PACKETS.map((p) => (
              <li key={p.id} className="shelf-slot">
                <PacketButton packet={p} selected={p.id === pickedId} onPick={() => setPickedId(p.id)} />
              </li>
            ))}
          </ul>
        </div>

        <div className="paper mt-5 rounded-2xl p-5" aria-live="polite">
          <p className="font-hand text-xl text-ink">{picked.sow}</p>
          <h3 className="text-2xl text-wine">{picked.name}</h3>
          <p className="mt-1">{picked.note}</p>
          <p className="mt-2 font-bold">{formatAnnas(picked.price)} a packet</p>
          <button type="button" className="btn btn-ink mt-4" onClick={doPlant} disabled={full}>
            Plant {picked.name}
          </button>
          {full && <p className="mt-3 text-pencil">The planter is full.</p>}
        </div>
      </section>

      <section aria-labelledby="planter-title">
        <h2 id="planter-title" className="text-3xl text-wine">
          The planter
        </h2>
        <p className="mt-1 text-pencil">Four plots. Plants grow in real time, a sprout in six seconds and a bloom in forty.</p>
        <div className="planter mt-4">
          <ul className="grid grid-cols-4 gap-2">
            {Array.from({ length: PLANTER_SIZE }, (_, i) => {
              const p = garden[i];
              const pk = p ? PACKET_BY_ID[p.p] : null;
              return (
                <li key={i} className="planter-plot">
                  {pk && p ? <PlantArt packet={pk} stage={growthStage(now - p.t)} /> : <span className="planter-empty">empty</span>}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-4" aria-live="polite">
          {garden.length === 0 ? (
            <p className="text-pencil">Nothing is planted yet.</p>
          ) : (
            <ul className="space-y-1">
              {garden.map((p, i) => {
                const pk = PACKET_BY_ID[p.p];
                const stage = growthStage(now - p.t);
                return (
                  <li key={`${p.p}-${p.t}-${i}`}>
                    <span className="font-bold">{pk.name}:</span> {GROWTH_NAMES[stage]}
                    {p.p === "greenhouse-tomato" && stage >= 1 && (
                      <span className="font-hand block text-lg text-ink" data-tomato-label>
                        Label: &ldquo;{TOMATO_LABEL}&rdquo;
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {message && <p className="font-hand mt-3 text-xl text-ink">{message}</p>}
        </div>
        {garden.length > 0 && (
          <button
            type="button"
            className="btn btn-paper btn-small mt-4"
            onClick={() => {
              removeKey(GARDEN_KEY);
              setMessage("The planter is empty again.");
            }}
          >
            Clear the planter
          </button>
        )}
        <p className="mt-4 text-sm text-pencil">Your planter is kept in this browser only.</p>
      </section>
    </div>
  );
}
