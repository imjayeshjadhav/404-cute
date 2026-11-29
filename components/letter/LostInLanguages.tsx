import Link from "next/link";

/**
 * "Lost in three languages": the 404's explanation and its way home, also in
 * Hindi and Marathi. A plain <details>, so it works with JavaScript off, costs
 * nothing to load, and sits below the main buttons without pushing them down.
 * Section names stay in English, as they appear on the site's signs.
 */
export function LostInLanguages({ destLabel, destHref }: { destLabel: string | null; destHref: string | null }) {
  return (
    <details className="lost-langs mt-3" data-langs>
      <summary className="link-pencil min-h-11 text-sm font-bold">
        <span lang="hi">हिन्दी में पढ़ें</span> · <span lang="mr">मराठीत वाचा</span>
      </summary>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <div lang="hi" className="lost-lang">
          <p className="font-bold">यह पेज कहीं और चला गया है।</p>
          <p>
            आपने जिस पते का लिंक खोला, वहाँ अब कोई पेज नहीं है। आपकी तरफ़ से कुछ भी ग़लत नहीं है।
            {destLabel ? ` जयेश को लगता है कि यह “${destLabel}” में मिलेगा।` : ""}
          </p>
          <p className="mt-1 flex flex-wrap gap-x-4">
            {destHref && destLabel && (
              <Link href={destHref} className="link-pencil font-bold">
                {destLabel} पर जाएँ
              </Link>
            )}
            <Link href="/" className="link-pencil font-bold">
              मुख्य पेज पर जाएँ
            </Link>
          </p>
        </div>
        <div lang="mr" className="lost-lang">
          <p className="font-bold">हे पान दुसरीकडे गेले आहे.</p>
          <p>
            तुम्ही उघडलेल्या पत्त्यावर आता कोणतेही पान नाही. तुमच्याकडून काहीही चुकलेले नाही.
            {destLabel ? ` जयेशला वाटते की हे “${destLabel}” मध्ये मिळेल.` : ""}
          </p>
          <p className="mt-1 flex flex-wrap gap-x-4">
            {destHref && destLabel && (
              <Link href={destHref} className="link-pencil font-bold">
                {destLabel} वर जा
              </Link>
            )}
            <Link href="/" className="link-pencil font-bold">
              मुख्य पानावर जा
            </Link>
          </p>
        </div>
      </div>
    </details>
  );
}
