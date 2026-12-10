import { useState } from 'react';
import { api, useApi } from '../lib/api';
import { Link } from '../lib/router';
import { money, useLang } from '../lib/i18n';
import { Async, BackLink, Btn, ComingSoon, Heading, PH, Section, Tag } from '../components/ui';
import { ProductCard } from '../components/cards';

export function Shop() {
  const { t, ar } = useLang();
  const [filter, setFilter] = useState<'all' | 'physical' | 'digital'>('all');
  const products = useApi(() => api.products());
  return (
    <div className="fade"><Section>
      <Heading as="h1" ar="المنتجات والمتجر" en="Products & Shop" />
      <p className="-mt-2 mb-8 max-w-2xl text-charcoal/75 leading-relaxed">{ar ? 'أدوات ومواد تعليمية مرتبطة بالمقررات — مادية ورقمية.' : 'Tools and learning materials related to the courses — physical and digital.'}</p>
      <div className="flex gap-2 mb-8" role="group" aria-label={ar ? 'تصفية المنتجات' : 'Filter products'}>
        {([['all', t.all], ['physical', t.physical], ['digital', t.digital]] as const).map(([k, l]) => (
          <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}
            className={`px-4 min-h-11 text-sm border transition-colors ${filter === k ? 'bg-charcoal text-ivory border-charcoal' : 'border-sand hover:border-bronze'}`}>{l}</button>
        ))}
      </div>
      <Async state={products} skeleton={4}>{(list) => (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
          {list.filter((p) => filter === 'all' || p.type === filter).map((p) => <ProductCard key={p.slug} p={p} />)}
        </div>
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
          <div className="grid md:grid-cols-2 gap-8 md:gap-12">
            <PH src={p.imageUrl} alt={tr(p.title)} ratio="aspect-square" />
            <div>
              <div className="flex flex-wrap gap-2">
                <Tag tone={p.type === 'digital' ? 'sage' : 'sand'}>{p.type === 'digital' ? t.digital : t.physical}</Tag>
                {p.priceUsd == null && <Tag tone="bronze">{t.comingSoon}</Tag>}
              </div>
              <div className="mt-4"><Heading as="h1" ar={p.title.ar} en={p.title.en} /></div>
              {p.priceUsd != null && <p className="-mt-4 mb-6 text-2xl text-bronze">{money(p.priceUsd, lang)}</p>}
              {p.description
                ? <div className="space-y-4 leading-relaxed">{tr(p.description).split(/\n{2,}/).map((x, i) => <p key={i}>{x}</p>)}</div>
                : <ComingSoon>{ar ? 'المنتج متاح قريبًا. تُنشر المواصفات والسعر عند الإطلاق.' : 'This product is coming soon. Specifications and price will be published at launch.'}</ComingSoon>}
              {p.relatedCourse && (
                <p className="mt-6 text-sm">{ar ? 'مرتبط بمقرر' : 'Related course'}: <Link className="text-bronze border-b border-bronze/40" to={`/courses/${p.relatedCourse.slug}`}>{p.relatedCourse.title[lang]}</Link></p>
              )}
              {p.fileUrl && <a href={p.fileUrl} target="_blank" rel="noreferrer" className="mt-8 flex items-center justify-center gap-2 min-h-12 px-6 w-full sm:w-auto sm:inline-flex sm:me-3 border border-charcoal/40 text-sm hover:border-bronze hover:text-bronze transition-colors">{ar ? 'قراءة الملف (PDF)' : 'Read the file (PDF)'}</a>}
              <Btn className="mt-8 w-full sm:w-auto" to={`/contact?topic=${p.slug}`}>
                {p.priceUsd != null ? (ar ? 'اطلب المنتج' : 'Request this product') : (ar ? 'أبلغني عند التوفر' : 'Notify me when available')}
              </Btn>
            </div>
          </div>
        )}</Async>
      </div>
    </Section></div>
  );
}
