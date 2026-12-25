import { api, useApi } from '../lib/api';
import { useHashTab } from '../lib/router';
import { useLang } from '../lib/i18n';
import type { Consultation } from '../lib/types';
import { Async, BasisTag, Btn, Bullets, Fold, Heading, Notice, Section, Tabs } from '../components/ui';

function Services({ items }: { items: Consultation[] }) {
  const { lang, t, ar, tr } = useLang();
  const [active, open] = useHashTab(items.map((c) => c.slug));
  const c = items.find((x) => x.slug === active)!;
  return (
    <Tabs label={ar ? 'أنواع الاستشارات' : 'Types of consultation'} tabs={items.map((x) => [x.slug, tr(x.title).replace(/^استشارات |^الاستشارات | Consultations$/, '')])} active={active} onChange={open}>
      <div className="grid lg:grid-cols-12 gap-8 lg:gap-14">
        <div className="lg:col-span-5">
          <Heading ar={c.title.ar} en={c.title.en} className="mb-5" />
          <p className="leading-relaxed">{tr(c.intro)}</p>
          <div className="mt-5"><BasisTag basis={c.basis} /></div>
          <div className="mt-8 flex flex-wrap gap-3 items-center">
            <Btn to={`/book?for=${c.slug}`} className="w-full sm:w-auto">{t.book}</Btn>
            <span className="text-sm text-sage">{c.fees ? `${ar ? 'الرسوم' : 'Fees'}: ${tr(c.fees)}` : ar ? 'تُحدد الرسوم والمدة حسب الحالة.' : 'Fees and duration depend on the case.'}</span>
          </div>
        </div>
        <div className="lg:col-span-7">
          <div className="border-t border-sand">
            <Fold title={ar ? 'المحاور' : 'Scope'} group="service"><Bullets items={c.points[lang]} /></Fold>
            <Fold title={ar ? 'مجالات التطبيق' : 'Application areas'} group="service"><Bullets items={c.areas[lang]} /></Fold>
            <Fold title={ar ? 'النتائج المتوقعة' : 'Expected outcomes'} group="service"><Bullets items={c.outcomes[lang]} /></Fold>
          </div>
          {/* Always visible: what the method is based on, and what it is not */}
          <div className="mt-6"><Notice tone={c.basis === 'evidence' ? 'sage' : 'bronze'}>{tr(c.note)}</Notice></div>
        </div>
      </div>
    </Tabs>
  );
}

export default function Consultations() {
  const list = useApi(() => api.consultations());
  return (
    <div className="fade"><Section>
      <Heading as="h1" ar="الاستشارات" en="Consultations" className="mb-6 md:mb-8" />
      <Async state={list}>{(items) => <Services items={items} />}</Async>
    </Section></div>
  );
}
