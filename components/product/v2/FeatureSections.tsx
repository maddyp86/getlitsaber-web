import Link from "next/link";
import type { ReactNode } from "react";
import { LED_COLORS } from "@/components/activate/activate.content";
import { AGE_NOTICE, CHARGE_LEVELS } from "@/lib/productSpecs";
import SeeItWork from "../SeeItWork";
import FeatureVisual from "./FeatureVisual";
import * as C from "./content";

function Section({ id, heading, intro, children }: { id: string; heading: string; intro?: string; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="w-full scroll-mt-[calc(110px+var(--announce-h))] py-[56px] lg:py-[96px] even:bg-background-elevated"
    >
      <div className="mx-auto w-full max-w-content px-content">
        <div className="mx-auto w-full max-w-[1120px] flex flex-col gap-8 lg:gap-12">
          <div className="flex flex-col gap-3 text-center">
            <h2
              id={`${id}-heading`}
              className="font-display text-text-primary text-[clamp(32px,3.2vw,56px)] leading-tight font-bold text-balance"
            >
              {heading}
            </h2>
            {intro && <p className="font-body text-body-sm lg:text-body text-text-secondary">{intro}</p>}
          </div>
          {children}
        </div>
      </div>
    </section>
  );
}

/** Copy beside one visual from lg; the visual comes first on phones. */
function Split({ visual, flip = false, children }: { visual: C.Visual; flip?: boolean; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 items-center gap-8 lg:gap-16">
      <div className={`w-full mx-auto max-w-[520px] ${flip ? "lg:order-2" : ""}`}>
        <FeatureVisual visual={visual} />
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Points({ items }: { items: ReadonlyArray<{ title: string; body: string }> }) {
  return (
    <ul className="flex flex-col gap-6">
      {items.map((item) => (
        <li key={item.title} className="border-l-2 border-accent-cyan pl-4 flex flex-col gap-1">
          <h3 className="font-label font-bold text-[18px] text-text-primary">{item.title}</h3>
          <p className="font-body text-body-sm text-text-secondary">{item.body}</p>
        </li>
      ))}
    </ul>
  );
}

function Rows({ rows }: { rows: ReadonlyArray<{ term: string; value: string }> }) {
  return (
    <dl className="border-t border-border-pill">
      {rows.map((row) => (
        <div key={row.term} className="grid grid-cols-[104px_1fr] sm:grid-cols-[140px_1fr] gap-4 py-3 border-b border-border-pill">
          <dt className="font-label font-bold text-body-sm text-accent-cyan">{row.term}</dt>
          <dd className="font-body text-body-sm text-text-primary">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="mt-6 font-body text-body-sm text-text-secondary">{children}</p>;
}

/** The product page prototype's feature sections, in reading order. */
export default function FeatureSections() {
  return (
    <div>
      <Section id="key-features" heading={C.KEY_FEATURES.heading}>
        <Split visual={C.VISUALS.keyFeatures}>
          <Points items={C.KEY_FEATURES.items} />
        </Split>
      </Section>

      <Section id="colors" heading={C.COLORS.heading} intro={C.COLORS.body}>
        <div className="w-full max-w-[640px] mx-auto">
          <FeatureVisual visual={C.VISUALS.colors} sizes="(min-width: 768px) 640px, 100vw" />
        </div>
      </Section>

      {/* The live section, with its own heading and analytics. */}
      <div id="three-modes" className="w-full py-[56px] lg:py-[96px]">
        <div className="mx-auto w-full max-w-content px-content">
          <SeeItWork />
        </div>
      </div>

      <Section id="compatibility" heading={C.COMPATIBILITY.heading}>
        <Split visual={C.VISUALS.compatibility} flip>
          <Points items={C.COMPATIBILITY.items} />
          <Note>{C.COMPATIBILITY.note}</Note>
        </Split>
      </Section>

      <Section id="controls" heading={C.CONTROLS.heading}>
        <Split visual={C.VISUALS.controls}>
          <Rows rows={C.CONTROLS.rows.map((r) => ({ term: r.action, value: r.result }))} />
        </Split>
      </Section>

      <Section id="voltage" heading={C.VOLTAGE.heading} intro={C.VOLTAGE.body}>
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-8">
          {C.VOLTAGE.tiles.map((tile) => (
            <li
              key={tile.color}
              className="flex flex-row md:flex-col items-center gap-5 rounded-card border border-border-pill bg-background-primary p-5"
            >
              <div className="w-[112px] md:w-full md:max-w-[200px] flex-shrink-0">
                <FeatureVisual visual={tile.visual} sizes="200px" />
              </div>
              <div className="flex flex-col gap-1 min-w-0 md:items-center md:text-center">
                <h3 className="font-label font-bold text-h4 leading-tight text-text-primary">{tile.volts}</h3>
                <p className="font-label text-body-sm" style={{ color: LED_COLORS[tile.color] }}>
                  {tile.label}
                </p>
                <p className="font-body text-body-sm text-text-secondary">{tile.use}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="performance" heading={C.PERFORMANCE.heading}>
        <Split visual={C.VISUALS.performance} flip>
          <Points items={C.PERFORMANCE.items} />
        </Split>
      </Section>

      <Section id="charging" heading={C.CHARGING.heading} intro={C.CHARGING.body}>
        <div className="flex flex-col gap-6">
          <FeatureVisual visual={C.VISUALS.charging} sizes="(min-width: 1120px) 1120px, 100vw" />
          <ul className="grid grid-cols-5 gap-1 sm:gap-4">
            {CHARGE_LEVELS.map((level) => (
              <li key={level.color} className="flex flex-col items-center gap-2 text-center">
                <span
                  aria-hidden="true"
                  className="h-2 w-full rounded-full"
                  style={{ background: LED_COLORS[level.color] }}
                />
                <span className="font-label font-bold text-[12px] sm:text-body-sm text-text-primary">{level.label}</span>
                <span className="font-body text-[12px] sm:text-body-sm text-text-secondary whitespace-nowrap">{level.range}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="inside" heading={C.INSIDE.heading}>
        <FeatureVisual visual={C.VISUALS.exploded} sizes="(min-width: 1120px) 1120px, 100vw" />
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {C.INSIDE.parts.map((part) => (
            <li key={part.title} className="flex flex-col gap-2 border-t border-accent-cyan pt-4">
              <h3 className="font-label font-bold text-[18px] leading-tight text-text-primary">{part.title}</h3>
              <p className="font-body text-body-sm text-text-secondary">{part.body}</p>
              {part.visual && (
                <div className="mt-2 w-full max-w-[240px]">
                  <FeatureVisual visual={part.visual} sizes="240px" />
                </div>
              )}
            </li>
          ))}
        </ol>
      </Section>

      <Section id="specs" heading={C.SPECS.heading}>
        <Split visual={C.VISUALS.specs} flip>
          <Rows rows={C.SPECS.rows.map((r) => ({ term: r.label, value: r.value }))} />
        </Split>
      </Section>

      <Section id="in-the-box" heading={C.IN_THE_BOX.heading}>
        <Split visual={C.VISUALS.box}>
          <p className="font-label font-bold text-subhead text-text-primary">{C.IN_THE_BOX.body}</p>
          <Note>{C.IN_THE_BOX.note}</Note>
          <Note>
            {AGE_NOTICE}{" "}
            <Link href="/policies/age-policy" className="underline underline-offset-2 hover:text-accent-cyan">
              Age policy
            </Link>
          </Note>
        </Split>
      </Section>
    </div>
  );
}
