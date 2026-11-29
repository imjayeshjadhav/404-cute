import { Guide } from "@/components/art/Guide";
import { SpecHouse } from "@/components/street/HouseSvg";
import { specForSection } from "@/lib/street/house";

/** Points along a drooping garland: a quadratic curve from (x0,y0) to (x1,y0), sagging to y0 + sag. */
function garland(x0: number, x1: number, y0: number, sag: number, count: number) {
  const mx = (x0 + x1) / 2;
  const cy = y0 + sag * 2;
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const x = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * x1;
    const y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * cy + t * t * y0;
    return { x, y, odd: i % 2 === 1 };
  });
}

const STRINGS = [garland(-10, 205, 10, 24, 11), garland(195, 410, 10, 24, 11)];

/**
 * The street corner the whole site starts from: marigold toran across the top,
 * the shop sign, the corner shop itself with Jayesh at the door, and the hours
 * board. It fills the height of the hero beside the address box, so the right
 * side is a scene rather than one house floating in empty space.
 * Entirely decorative (the same words are in the header and the footer).
 */
export function CornerShop() {
  return (
    <div className="corner gali gali-sky-3" aria-hidden="true">
      <span className="gali-sun" />

      {/* marigold toran strung across the top */}
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-14 w-full" focusable="false">
        <path d="M-10 10Q100 58 205 10Q310 58 410 10" fill="none" stroke="#256b3e" strokeWidth="2" />
        {STRINGS.flat().map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y + 2} r="6.5" fill={p.odd ? "#f2b84b" : "#e8a33d"} stroke="#9a4f00" strokeWidth="1.2" />
            <circle cx={p.x} cy={p.y + 2} r="2" fill="#9a4f00" opacity="0.5" />
          </g>
        ))}
      </svg>

      {/* the shop sign, hung from the toran */}
      <div className="corner-sign">
        <span className="corner-string left-[18%]" />
        <span className="corner-string right-[18%]" />
        <div className="corner-board">
          <span lang="hi" className="font-deva block text-[1.9rem] leading-tight text-ink sm:text-[2.2rem]">
            छोटा डाक घर
          </span>
          <span className="font-hand block text-lg leading-tight text-pencil">the little post office</span>
        </div>
        <div className="corner-hours-wrap">
          <span className="corner-string left-[26%]" />
          <span className="corner-string right-[26%]" />
          <div className="corner-hours">
            <p className="font-hand text-xl leading-tight text-cream">Open from dusk</p>
            <p className="font-hand text-xl leading-tight text-pink">until the chai goes cold</p>
          </div>
        </div>
      </div>

      {/* the shop, with Jayesh beside the door */}
      <div className="corner-shop">
        <div className="corner-house">
          <SpecHouse spec={specForSection("counter")} />
        </div>
        <div className="corner-jayesh anim-pop delay-4">
          <Guide mood="happy" />
        </div>
      </div>

      <div className="corner-ground" />
    </div>
  );
}
