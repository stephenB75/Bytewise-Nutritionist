import type { ReactNode } from 'react';
import { ChevronDown, Dna, Factory, FlaskConical, Info, Leaf } from 'lucide-react';
import { Panel } from '@/app/ui';
import { SOURCES, UPF_EVIDENCE, watchedIn } from '@/utils/foodWatch';
import {
  NOVA_LABELS,
  hasFoodQualityFlags,
  type CancerEvidence,
  type FoodConcern,
  type FoodQuality,
  type GmoStatus,
  type NovaGroup,
  type QualityBasis,
} from '@shared/foodQuality';

const NOVA_DETAIL: Record<NovaGroup, string> = {
  1: 'Whole or minimally processed: nothing added beyond drying, cooking, freezing or similar.',
  2: 'A cooking ingredient like oil, butter, sugar or salt.',
  3: 'A whole food preserved or prepared with salt, sugar, oil or fermentation.',
  4: 'Made with ingredients you wouldn’t cook with at home, like emulsifiers, flavorings or modified starches.',
};

const GMO_LABEL: Record<GmoStatus, string> = {
  organic: 'Organic',
  'non-gmo': 'Non-GMO',
  bioengineered: 'Bioengineered (GMO)',
  'may-contain': 'May contain GMOs',
};

const EVIDENCE: Record<CancerEvidence, { label: string; meaning: string }> = {
  known: { label: 'Strong evidence', meaning: 'It can cause cancer in people. This says how sure the science is, not how big the risk is.' },
  probable: { label: 'Probable link', meaning: 'Some evidence in people, but not enough to be certain.' },
  possible: { label: 'Limited evidence', meaning: 'Early or mixed findings, often from animal or lab studies.' },
};

const BASIS_NOTE: Record<QualityBasis, string> = {
  label: 'From the product’s label.',
  ingredients: 'From the ingredient list.',
  estimate: 'Estimated from the name, so check the package to be sure.',
};

function basisNote(basis: QualityBasis, quality: FoodQuality): string {
  if (basis === 'estimate' && quality.recipe?.partial) return 'Estimated from the item names and typical recipes. Restaurants vary.';
  if (basis === 'estimate' && quality.recipe) {
    return `Estimated from a typical ${quality.recipe.dishes.join(' and ').toLowerCase()} recipe. Restaurants vary.`;
  }
  return BASIS_NOTE[basis];
}

function gmoDetail(quality: FoodQuality): string {
  switch (quality.gmo) {
    case 'organic':
      return 'Certified organic foods can’t use genetically modified ingredients.';
    case 'non-gmo':
      return 'Labeled non-GMO.';
    case 'bioengineered':
      return 'The label discloses bioengineered (genetically modified) ingredients.';
    case 'may-contain':
      return `Made with crops that are mostly genetically modified in the US unless organic: ${quality.gmoSources.join(', ')}.`;
    default:
      return '';
  }
}

const novaLabel = (nova: NovaGroup, basis: QualityBasis | null) =>
  basis === 'estimate' ? `Likely ${NOVA_LABELS[nova].toLowerCase()}` : NOVA_LABELS[nova];

function Row({ icon: Icon, title, aside, children, testId }: {
  icon: typeof Leaf;
  title: string;
  aside?: string;
  children?: ReactNode;
  testId?: string;
}) {
  return (
    <li className="flex gap-3" data-testid={testId}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-base font-medium">{title}</span>
          {aside && <span className="text-sm text-soft">{aside}</span>}
        </p>
        {children && <div className="text-sm text-soft">{children}</div>}
      </div>
    </li>
  );
}

function Concern({ concern, quality }: { concern: FoodConcern; quality: FoodQuality }) {
  return (
    <li>
      <p>
        <span className="font-semibold">{concern.label}.</span> {concern.detail}
      </p>
      <p className="text-soft">
        {concern.cancer && `${EVIDENCE[concern.cancer.evidence].label} (${concern.cancer.source}). `}
        {basisNote(concern.basis, quality)}
      </p>
    </li>
  );
}

/** How processed one food is, any cancer research about it, and other ingredients worth knowing. */
export function FoodQualityTags({ quality, ingredients }: { quality: FoodQuality | null | undefined; ingredients?: string | null }) {
  if (!hasFoodQualityFlags(quality)) return null;

  const { nova, novaBasis, gmo, gmoBasis, concerns } = quality;
  const watched = watchedIn(quality);
  const linked = concerns.filter((concern) => concern.cancer);
  // Curing salts are part of what makes processed meat a concern, so they aren't listed twice.
  const covered = new Set<string>([...watched.map((item) => item.id), ...(watched.some((item) => item.id === 'processed-meat') ? ['nitrites'] : [])]);
  const otherLinked = linked.filter((concern) => !covered.has(concern.id));
  const others = concerns.filter((concern) => !concern.cancer);
  const levels = (Object.keys(EVIDENCE) as CancerEvidence[]).filter((level) => linked.some((concern) => concern.cancer?.evidence === level));

  return (
    <Panel className="p-4" data-testid="food-quality-tags">
      <h3 className="font-display text-lg font-semibold">Good to know</h3>
      <ul className="mt-2 space-y-3">
        {nova !== null && (
          <Row icon={nova === 4 ? Factory : Leaf} title={novaLabel(nova, novaBasis)} testId="quality-processing">
            {NOVA_DETAIL[nova]}
          </Row>
        )}
        {watched.map((item) => (
          <Row key={item.id} icon={Info} title={item.label} aside={item.evidence} testId={`quality-${item.id}`}>
            Linked to cancer, and the risk grows with how much and how often. {item.guide}. {item.swap}
          </Row>
        ))}
        {otherLinked.length > 0 && (
          <Row
            icon={FlaskConical}
            title={otherLinked.map((concern) => concern.label).join(', ')}
            testId="quality-studied"
          >
            Studied for a cancer link. Open the details to see how strong the evidence is.
          </Row>
        )}
      </ul>

      <details className="group mt-2">
        <summary
          className="flex min-h-[44px] cursor-pointer list-none items-center justify-between text-[15px] font-medium underline underline-offset-4 [&::-webkit-details-marker]:hidden"
          data-testid="food-quality-why"
        >
          Why, and how sure is this?
          <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="space-y-5 pt-2 text-[15px] leading-relaxed">
          {nova !== null && novaBasis && (
            <div>
              <h4 className="font-semibold">How processed it is</h4>
              <p>
                Level {nova} of 4 on the NOVA scale.{' '}
                {nova === 4 && quality.novaMarkers.length > 0 && `Typical signs: ${quality.novaMarkers.join(', ')}. `}
                <span className="text-soft">{basisNote(novaBasis, quality)}</span>
              </p>
              {nova === 4 && <p className="mt-1">{UPF_EVIDENCE}</p>}
            </div>
          )}
          {linked.length > 0 && (
            <div data-testid="limit-links">
              <h4 className="font-semibold">What cancer research says</h4>
              <p>One serving isn’t a cause for worry. What counts is how much and how often, over years.</p>
              <ul className="mt-2 space-y-2">
                {linked.map((concern) => <Concern key={concern.id} concern={concern} quality={quality} />)}
              </ul>
              <dl className="mt-3 space-y-1 rounded-xl bg-page p-3 text-sm">
                {levels.map((level) => (
                  <div key={level}>
                    <dt className="inline font-semibold">{EVIDENCE[level].label}: </dt>
                    <dd className="inline">{EVIDENCE[level].meaning}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {others.length > 0 && (
            <div>
              <h4 className="font-semibold">Other ingredients</h4>
              <ul className="space-y-2">
                {others.map((concern) => <Concern key={concern.id} concern={concern} quality={quality} />)}
              </ul>
            </div>
          )}
          {gmo && gmoBasis && (
            <div>
              <h4 className="flex items-center gap-1.5 font-semibold">
                <Dna className="h-4 w-4" aria-hidden /> {GMO_LABEL[gmo]}
              </h4>
              <p>
                {gmoDetail(quality)} <span className="text-soft">{basisNote(gmoBasis, quality)}</span>
              </p>
            </div>
          )}
          {!ingredients && quality.recipe && (
            <div data-testid="food-quality-recipe">
              <h4 className="font-semibold">Typical ingredients</h4>
              <p>{quality.recipe.ingredients}</p>
            </div>
          )}
          {ingredients && (
            <div>
              <h4 className="font-semibold">Ingredients</h4>
              <p>{ingredients}</p>
            </div>
          )}
          {(nova === 4 || linked.length > 0) && <SourceLinks />}
        </div>
      </details>
    </Panel>
  );
}

export function SourceLinks() {
  return (
    <div data-testid="evidence-sources">
      <h4 className="font-semibold">Where this comes from</h4>
      <p className="text-soft">Evidence groups come from IARC, the World Health Organization’s cancer research agency, or from the regulator named. This is general information, not medical advice.</p>
      <ul>
        {SOURCES.map(({ label, url }) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center underline underline-offset-4">
              {label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One quiet line for lists: whether a food is ultra-processed, and any food with a cancer link worth keeping an eye on. */
export function FoodMarkers({ quality }: { quality: FoodQuality | null | undefined }) {
  if (!quality) return null;
  const upf = quality.nova === 4;
  const watched = watchedIn(quality);
  if (!upf && watched.length === 0) return null;
  return (
    <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-ink" data-testid="food-markers">
      {upf && (
        <span className="inline-flex items-center gap-1">
          <Factory className="h-3.5 w-3.5" aria-hidden /> {novaLabel(4, quality.novaBasis)}
        </span>
      )}
      {watched.map((item) => (
        <span key={item.id} className="inline-flex items-center gap-1">
          <Info className="h-3.5 w-3.5" aria-hidden /> {item.label}
        </span>
      ))}
    </span>
  );
}
