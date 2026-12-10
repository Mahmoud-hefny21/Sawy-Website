import { useEffect } from 'react';
import { api, useApi } from '../lib/api';
import { useRouter } from '../lib/router';
import { useLang } from '../lib/i18n';
import { Async, BasisTag, Btn, Bullets, Geo, Heading, Notice, Pending, Section } from '../components/ui';

export default function Consultations() {
  const { lang, t, ar } = useLang();
  const { loc } = useRouter();
  const list = useApi(() => api.consultations());

  useEffect(() => {
    if (loc.hash && list.data) document.getElementById(loc.hash)?.scrollIntoView({ behavior: 'smooth' });
  }, [loc.hash, list.data]);

  return (
    <div className="fade">
      <Section>
        <Heading as="h1" ar="الاستشارات" en="Consultations" />
        <div className="grid md:grid-cols-3 gap-4 -mt-2">
          <Notice><b>{ar ? 'قائم على الأدلة' : 'Evidence-based'}</b> — {ar ? 'الاستشارات المعمارية والهندسية تتبع مناهج مهنية وعلمية معتمدة.' : 'Architectural & engineering consultations follow recognised professional and scientific methods.'}</Notice>
          <div className="md:col-span-2"><Notice tone="bronze"><b>{ar ? 'تقليدي وفلسفي' : 'Traditional & philosophical'}</b> — {ar ? 'استشارات طاقة المكان والطاقة الشخصية تستند إلى أطر تقليدية وفلسفية وروحية، وكثير من ادعاءاتها غير مُتحقَّق منه علميًا.' : 'Spatial-energy and personal-energy consultations draw on traditional, philosophical and spiritual frameworks; many of their claims are not scientifically verified.'}</Notice></div>
        </div>
      </Section>
      <Async state={list}>{(items) => (
        <>
          {items.map((c, i) => (
            <Section key={c.slug} id={c.slug} className={i % 2 ? 'bg-sand/20 border-y border-sand/60' : ''}>
              <div className="grid lg:grid-cols-12 gap-10">
                <div className="lg:col-span-5">
                  <Heading n={i + 1} ar={c.title.ar} en={c.title.en} />
                  <p className="-mt-2 leading-relaxed">{c.intro[lang]}</p>
                  <div className="mt-5"><BasisTag basis={c.basis} /></div>
                  <Geo className="hidden lg:block w-48 mt-10 text-bronze/50" />
                </div>
                <div className="lg:col-span-7 grid sm:grid-cols-2 gap-7 md:gap-8">
                  <div className="sm:col-span-2"><h3 className="text-sm text-bronze mb-3">{ar ? 'المحاور' : 'Scope'}</h3><Bullets items={c.points[lang]} /></div>
                  <div><h3 className="text-sm text-bronze mb-3">{ar ? 'مجالات التطبيق' : 'Application areas'}</h3><Bullets items={c.areas[lang]} /></div>
                  <div><h3 className="text-sm text-bronze mb-3">{ar ? 'النتائج المتوقعة' : 'Expected outcomes'}</h3><Bullets items={c.outcomes[lang]} /></div>
                  <div className="sm:col-span-2"><h3 className="text-sm text-bronze mb-3">{ar ? 'ملاحظة مهنية' : 'Professional note'}</h3>
                    <Notice tone={c.basis === 'evidence' ? 'sage' : 'bronze'}>{c.note[lang]}</Notice></div>
                  <div className="sm:col-span-2 flex flex-wrap gap-3 items-center">
                    <Btn to={`/contact?topic=${c.slug}`} className="w-full sm:w-auto">{t.book}</Btn>
                    {c.fees ? <span className="text-sm"><span className="text-sage">{ar ? 'الرسوم: ' : 'Fees: '}</span>{c.fees[lang]}</span> : <Pending>{ar ? 'الرسوم والمدة: تُعلن قريبًا' : 'Fees & duration: to be announced'}</Pending>}
                  </div>
                </div>
              </div>
            </Section>
          ))}
        </>
      )}</Async>
    </div>
  );
}
