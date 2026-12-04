import type { Metadata } from 'next';
import { QuoteForm } from '@/components/site/QuoteForm';
import { FaqList, FinalCta, Section, SectionHead, offerCtaLabel } from '@/components/site/sections';
import { JsonLd } from '@/components/site/JsonLd';
import { getContent } from '@/lib/content';
import { getOilTypes, getTargetGroups, getConfirmedAreas } from '@/lib/data/public';
import { getCompany } from '@/lib/settings';
import { breadcrumbLd, buildMetadata, faqLd, getBaseUrl, serviceLd } from '@/lib/seo';
import { AnchorBar, LandingAudience, LandingBenefits, LandingHero, LandingSteps } from '@/components/site/pages/p1/LandingView';

const PATH = '/altspeiseoel-verkaufen';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.lp-verkaufen');
  return buildMetadata({ path: PATH, title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function SellOilLandingPage() {
  const [c, cta, oils, groups, areas, company, base] = await Promise.all([
    getContent('page.lp-verkaufen'),
    getContent('global.cta'),
    getOilTypes(),
    getTargetGroups(),
    getConfirmedAreas(),
    getCompany(),
    getBaseUrl(),
  ]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Altspeiseöl verkaufen', path: PATH },
  ];
  const faqs = c.faqs as { question: string; answer: string }[];

  return (
    <>
      <LandingHero
        eyebrow={c.eyebrow}
        title={c.title}
        intro={c.intro}
        bullets={c.bullets as { text: string }[]}
        formTitle={c.formTitle}
        formNote={c.formNote}
        company={company}
        form={
          <QuoteForm
            idPrefix="lp"
            oilTypes={oils.filter((o) => o.acceptedHint && o.showInForm).map((o) => o.label)}
            submitLabel={offerCtaLabel(company)}
            phone={company.phone}
            phoneHref={company.phoneHref}
          />
        }
      />
      <LandingBenefits headline={c.benefitsHeadline} items={c.benefits as { title: string; text: string }[]} />
      <AnchorBar company={company} />
      <LandingAudience headline={c.audienceHeadline} text={c.audienceText} groups={groups} />
      <LandingSteps headline={c.stepsHeadline} steps={c.steps as { title: string; text: string }[]} />
      <Section tone="ivory" ariaLabelledBy="lp-faq">
        <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHead headline={c.faqHeadline} />
          </div>
          <FaqList items={faqs} ld={false} />
        </div>
      </Section>
      <FinalCta headline={cta.headline} text={cta.text} button={cta.button} company={company} />
      <JsonLd data={breadcrumbLd(base, crumbs)} />
      <JsonLd data={serviceLd(company, base, { name: 'Gebrauchtes Speiseöl verkaufen', description: c.serviceDescription, path: PATH, areas: areas.map((a) => a.name) })} />
      <JsonLd data={faqLd(faqs)} />
    </>
  );
}
