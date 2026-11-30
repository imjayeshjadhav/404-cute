import Link from "next/link";
import { useMemo } from "react";
import { SECTION_BY_ID, firstSentence } from "@/lib/sections";
import { formatPin, sortLetter } from "@/lib/sorter";
import { doorsBetween, type PlanHouse, type StreetPlan } from "@/lib/street/plan";
import { lotFacts, tenantNote, whyLine } from "@/lib/guide";
import { shortDate } from "@/lib/format";
import { useStory } from "@/lib/hooks";
import { isDone, isStoryLetter } from "@/lib/journey-model";
import { GREENHOUSE, HANDBACK } from "@/lib/story";
import { Says } from "@/components/story/Says";
import { GreenhouseDelivered } from "@/components/story/GreenhouseDelivered";

interface Props {
  plan: StreetPlan;
  houses: PlanHouse[];
  house: PlanHouse;
  visits: number;
  knocked: boolean;
  peeked: boolean;
  /** House id the letter was delivered to, if it has been. */
  delivered: string | null;
  /** Shown when the letter was handed to the wrong house. */
  nudge: string | null;
  mohallaCount: number;
}

const dateFormat = shortDate;

/**
 * The step in front of the selected door. Everything a visitor can learn by
 * knocking or peeking is shown here, drawn from the real page's own content
 * (lib/sections.ts), and the single delivery confirmation lives here too.
 */
export function Doorstep(props: Props) {
  const { plan, houses, house, visits, knocked, peeked, delivered, nudge, mohallaCount } = props;
  const outcome = useMemo(() => sortLetter(plan.address), [plan.address]);
  const story = useStory();

  if (delivered && plan.greenhouse) return <GreenhouseDelivered plan={plan} />;

  if (delivered) {
    const to = houses.find((h) => h.id === delivered);
    const section = to?.sectionId ? SECTION_BY_ID[to.sectionId] : SECTION_BY_ID.counter;
    const home = to ? doorsBetween(houses, to.id, "counter") : { count: 0, dir: "here" as const };
    const atCounter = section.id === "counter";
    return (
      <section data-doorstep="delivered" aria-labelledby="doorstep-title" className="paper relative overflow-hidden rounded-2xl">
        <div className="airmail-edge h-2" aria-hidden="true" />
        <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div>
            <p className="font-hand text-xl text-ink">Delivery slip, PIN {formatPin(plan.pin)}</p>
            <h3 id="doorstep-title" className="mt-1 text-3xl text-wine sm:text-4xl">
              Delivered to {section.label}
            </h3>
            <p className="mt-3 max-w-xl">
              {section.description}
            </p>
            <p className="mt-3 max-w-xl font-bold">
              Directions home:{" "}
              <span className="font-normal">
                {atCounter
                  ? "you are already at the front counter."
                  : `from here, the front counter is ${home.count} ${home.count === 1 ? "door" : "doors"} to the left, at the corner of the gali.`}
              </span>
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={section.href} className="btn btn-ink">
                Go to {section.label}
              </Link>
              {!atCounter && (
                <Link href="/" className="btn btn-paper">
                  Back to the front counter
                </Link>
              )}
              <a
                href={`/api/postcard?path=${encodeURIComponent(plan.address)}&to=${section.id}`}
                target="_blank"
                rel="noopener"
                className="btn btn-paper"
              >
                Get a postcard of this
                <span className="sr-only"> (opens an image in a new tab)</span>
              </a>
            </div>
          </div>
          <div className="postmark-stamp w-52 justify-self-center sm:w-60" aria-hidden="true">
            <div className="postmark-ring">
              <span>FORWARDED</span>
              <strong>PIN {formatPin(plan.pin)}</strong>
              <span>Gali No. 404</span>
            </div>
          </div>
        </div>
        {/* Chapter 1 of the story, only for the Old Greenhouse's letter: it comes back. It moved. */}
        {isStoryLetter(plan.address) && !story.quiet && (
          <div className="border-t border-dashed border-wax px-6 py-4 sm:px-8" data-gali-note>
            <Says who={HANDBACK.who}>{HANDBACK.text}</Says>
            {!isDone(story, "lane") && (
              <Link href="/stamps" className="btn btn-paper btn-small mt-3">
                Ask Tanuja at Your Mohalla
              </Link>
            )}
          </div>
        )}
        <p className="border-t border-soil/15 px-6 py-3 text-sm text-pencil sm:px-8">
          This address is now a house in your mohalla ({mohallaCount} {mohallaCount === 1 ? "house" : "houses"} so far).{" "}
          <Link href="/stamps" className="link-pencil">
            See your mohalla
          </Link>
        </p>
      </section>
    );
  }

  const section = house.sectionId ? SECTION_BY_ID[house.sectionId] : null;
  const real = house.type === "real" || house.type === "counter";
  const isDest = real && plan.destination.confident && house.sectionId === plan.destination.sectionId;
  const note = house.type === "lot" && house.lot?.letterDoor ? tenantNote(outcome, visits) : null;

  return (
    <section data-doorstep={knocked ? "knocked" : "arrived"} aria-labelledby="doorstep-title" className="paper relative overflow-hidden rounded-2xl">
      <div className="airmail-edge h-2" aria-hidden="true" />
      <div className="p-5 sm:p-7">
        <div>
          {/* ---------- real houses ---------- */}
          {real && section && (
            <>
              <p className="font-hand text-xl text-ink">
                Number {house.plate}, {section.keeper}
              </p>
              <h3 id="doorstep-title" className="mt-1 text-2xl text-wine sm:text-3xl">
                {knocked ? section.title : section.label}
              </h3>
              {!knocked && !peeked && (
                <p className="mt-2 max-w-xl text-pencil">Knock to see who&rsquo;s home, or peek through the brass letterbox.</p>
              )}
              {knocked && (
                <>
                  <p className="mt-2 max-w-xl">{section.description}</p>
                  <p className="mt-3 font-bold">What you can do here</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5">
                    {section.does.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                  <Link href={section.href} className="btn btn-paper btn-small mt-3" data-door-go>
                    Go to {section.label}
                  </Link>
                  {isDest && (
                    <p className="mt-3 max-w-xl rounded-lg bg-pink-soft/70 px-3 py-2">
                      <span className="font-hand text-lg text-ink">Why Jayesh thinks this is the one: </span>
                      {whyLine(plan.destination)}
                    </p>
                  )}
                </>
              )}
              {peeked && (
                <blockquote className="mt-3 max-w-xl border-l-4 border-ink pl-4">
                  <span className="font-hand text-lg text-pencil">Through the letterbox you can read:</span>
                  <br />
                  <strong className="font-[family-name:var(--font-display)] text-xl font-normal text-wine">{section.heading}</strong>
                  <br />
                  {firstSentence(section.intro)}
                </blockquote>
              )}
            </>
          )}

          {/* ---------- vacant plots ---------- */}
          {house.type === "lot" && house.lot?.greenhouse && (
            <>
              <p className="font-hand text-xl text-ink">Number {house.plate}, Chameli Gali</p>
              <h3 id="doorstep-title" className="mt-1 text-2xl text-wine sm:text-3xl">
                {GREENHOUSE.name}
              </h3>
              <p className="mt-2 max-w-xl">{knocked ? GREENHOUSE.knock : "The lamps are lit. Knock, peek through the letterbox, then hand the letter over."}</p>
              {peeked && (
                <blockquote className="mt-3 max-w-xl border-l-4 border-ink pl-4">
                  <span className="font-hand text-lg text-pencil">Through the letterbox:</span>
                  <br />
                  {GREENHOUSE.peek}
                </blockquote>
              )}
            </>
          )}

          {house.type === "lot" && house.lot && !house.lot.greenhouse && (
            <>
              <p className="font-hand text-xl text-ink">{house.lot.letterDoor ? `Number ${house.plate}, your letter's door` : `Number ${house.plate}, an empty plot`}</p>
              <h3 id="doorstep-title" className="mt-1 text-2xl text-wine sm:text-3xl">
                {house.lot.collapsed ? house.label : house.lot.prefix}
              </h3>
              {!knocked ? (
                <p className="mt-2 max-w-xl text-pencil">
                  {house.lot.letterDoor ? "Knock to read what the page left behind." : "Knock, and see if anyone ever lived here."}
                </p>
              ) : (
                <>
                  <p className="mt-2 max-w-xl">{lotFacts(house, plan)}</p>
                  {note && (
                    <div className="ruled mt-3 max-w-xl rounded-md border border-soil/20 px-4 py-3" role="note">
                      <p className="sr-only">A note left by the page that moved out (an imaginary page, writing in its own voice):</p>
                      {note.lines.map((l) => (
                        <p key={l} className="font-hand text-lg leading-[1.8rem] text-graphite sm:text-xl">
                          {l}
                        </p>
                      ))}
                      <p className="font-hand text-right text-lg text-ink">{note.signoff}</p>
                    </div>
                  )}
                  <p className="mt-3 text-sm text-pencil">Nobody is home to take a letter here. Walk to a real house to hand it over.</p>
                </>
              )}
              {peeked && <p className="mt-3 text-pencil">There is nothing to peek at: the plot is empty.</p>}
            </>
          )}

          {/* ---------- ghosts ---------- */}
          {house.type === "ghost" && house.ghost && (
            <>
              <p className="font-hand text-xl text-ink">Number {house.plate}, a ghost house</p>
              <h3 id="doorstep-title" className="mt-1 break-all text-2xl text-wine sm:text-3xl">
                {house.ghost.address}
              </h3>
              <p className="mt-2 max-w-xl">
                You lost this address on {dateFormat(house.ghost.t)}.{" "}
                {house.ghost.to ? `You handed that letter to ${SECTION_BY_ID[house.ghost.to].label}.` : "You never found where it went."}
              </p>
              {knocked && (
                <p className="mt-3">
                  <a href={house.ghost.address} className="link-pencil">
                    Walk that gali again
                  </a>
                </p>
              )}
              {peeked && <p className="mt-3 text-pencil">Ghost houses have no letterbox. This one is only a pencil outline.</p>}
            </>
          )}

          {nudge && (
            <p className="mt-4 max-w-xl rounded-lg border-2 border-dashed border-ink px-3 py-2 font-bold text-ink-deep" data-nudge>
              {nudge}
            </p>
          )}
        </div>

      </div>
    </section>
  );
}
