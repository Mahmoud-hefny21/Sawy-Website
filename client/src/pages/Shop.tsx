import { useState } from 'react';
import { api, useApi } from '../lib/api';
import { Link } from '../lib/router';
import { money, useLang } from '../lib/i18n';
import { Async, BackLink, Btn, Heading, Prose, Section, Tag } from '../components/ui';
import { Cover, ProductCard } from '../components/cards';

export function Shop() {
  const { t, ar } = useLang();
  const [filter, setFilter] = useState<'all' | 'physical' | 'digital'>('all');
  const products = useApi(() => api.products());
  return (
    <div className="fade"><Section>
      <Heading as="h1" ar="الكتب والمنتجات" en="Books & Products" />
      <Async state={products} skeleton={4}>{(list) => (
        <>
          {new Set(list.map((p) => p.type)).size > 1 && (
            <div className="flex gap-2 mb-8" role="group" aria-label={ar ? 'تصفية المنتجات' : 'Filter products'}>
              {([['all', t.all], ['physical', t.physical], ['digital', t.digital]] as const).map(([k, l]) => (
                <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}
                  className={`px-4 min-h-11 text-sm border transition-colors ${filter === k ? 'bg-charcoal text-ivory border-charcoal' : 'border-sand hover:border-bronze'}`}>{l}</button>
              ))}
            </div>
          )}
          <div className="grid md:grid-cols-2 gap-12 lg:gap-16">
            {list.filter((p) => filter === 'all' || p.type === filter).map((p) => <ProductCard key={p.slug} p={p} />)}
          </div>
        </>
      )}</Async>
    </Section></div>
  );
}

export function Product({ slug }: { slug: string }) {
  const { lang, t, ar, tr } = useLang();
  const product = useApi(() => api.product(slug), [slug]);
  return (
    <div className="fade"><Section tight>
      <BackLink to="/shop" />
      <div className="mt-6">
        <Async state={product} skeleton={1}>{(p) => (
          <div className="grid md:grid-cols-12 gap-10 md:gap-14">
            <div className="md:col-span-5"><Cover p={p} sizes="(min-width: 768px) 40vw, 80vw" className="max-w-xs md:max-w-md" /></div>
            <div className="md:col-span-7">
              <Tag tone={p.type === 'digital' ? 'sage' : 'sand'}>{p.type === 'digital' ? t.digital : t.physical}</Tag>
              <div className="mt-4"><Heading as="h1" ar={p.title.ar} en={p.title.en} className="mb-4" /></div>
              <p className="mb-6 text-lg text-bronzedk">{p.priceUsd != null ? money(p.priceUsd, lang) : t.onRequest}</p>
              {p.description && <Prose text={tr(p.description)} />}
              {p.contents.length > 0 && (
                <div className="mt-10">
                  <h2 className="h-display text-2xl mb-4">{ar ? 'في هذا الكتاب' : 'In this book'}</h2>
                  <ul className="border-t border-sand">
                    {p.contents.map((c, i) => <li key={i} className="py-3 border-b border-sand">{tr(c) || c.ar || c.en}</li>)}
                  </ul>
                </div>
              )}
              {p.relatedCourse && (
                <p className="mt-6 text-sm">{ar ? 'مرتبط بمقرر' : 'Related course'}: <Link className="text-bronzedk border-b border-bronze/40" to={`/courses/${p.relatedCourse.slug}`}>{tr(p.relatedCourse.title)}</Link></p>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                <Btn to={`/contact?topic=${p.slug}`}>{p.priceUsd != null ? (ar ? 'اطلب نسخة' : 'Order a copy') : (ar ? 'اسأل عن السعر والتوفر' : 'Ask about price and availability')}</Btn>
                {p.fileUrl && <a href={p.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center min-h-12 px-6 border border-charcoal/40 text-sm hover:border-bronze hover:text-bronzedk transition-colors">{ar ? 'قراءة الملف (PDF)' : 'Read the file (PDF)'}</a>}
              </div>
            </div>
          </div>
        )}</Async>
      </div>
    </Section></div>
  );
}
