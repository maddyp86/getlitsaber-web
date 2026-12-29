import { TECH_SPECS } from "@/lib/productSpecs";
import { SPECS_HEADING } from "./content";

/**
 * Collapsed specs. A native <details>, so every word is in the page's HTML
 * for search engines and it opens without JavaScript.
 */
export default function TechSpecs() {
  return (
    <details className="group border-t border-border-divider">
      <summary className="flex cursor-pointer list-none items-center justify-between py-5 [&::-webkit-details-marker]:hidden">
        <h2 className="font-body text-[20px] font-semibold leading-tight text-text-primary">{SPECS_HEADING}</h2>
        <svg width="20" height="20" viewBox="0 0 25 25" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="ml-4 shrink-0 text-text-primary" aria-hidden="true">
          <line x1="12.5" y1="2" x2="12.5" y2="23" className="group-open:hidden" />
          <line x1="2" y1="12.5" x2="23" y2="12.5" />
        </svg>
      </summary>
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 pb-8 pt-2 md:grid-cols-2">
        {TECH_SPECS.map((group) => (
          <section key={group.heading} className="flex flex-col gap-2">
            <h3 className="font-body text-body-sm font-bold uppercase text-text-primary">{group.heading}</h3>
            {group.rows && (
              <dl className="flex flex-col gap-1">
                {group.rows.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[130px_1fr] gap-3 font-body text-body-sm leading-relaxed">
                    <dt className="text-text-secondary">{label}</dt>
                    <dd className="text-text-primary">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {group.bullets && (
              <ul className="flex list-disc flex-col gap-1 pl-4 font-body text-body-sm leading-relaxed text-text-primary">
                {group.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </details>
  );
}
