/* CRO case studies shown in the "Before vs after" section.
   Easiest way to add or edit a brand: open cro-admin.html, fill the form, click "Download cro-data.js"
   and replace this file. You can also edit it by hand.

   These are SNAPSHOTS of each project: the numbers recorded when you finished the work.
   Nothing here is fetched live, so a store changing later does not change your case study.

   Fields (anything optional can be left out, and that block is simply not shown):
   name, url, role ('built' = you built the store and did the CRO, 'cro' = CRO only), niche,
   period (e.g. 'Aug – Oct 2026'), days (how long the work took),
   sample: true while the numbers are still placeholders (shows a "Sample data" badge),
   summary: one plain sentence a client understands in 3 seconds,
   before / after: screenshot file names, notes: up to 3 labels on the "after" photo [text, left %, top %],
   score: your own audit score { before, after, checks: [[name, before, after], ...] },
   metrics: [{ label, before, after, prefix, suffix, dec, change: 'pct'|'pts'|'x', lower: true if lower is better,
              compact: true for big rupee values (shows K / L), highlight: true to show it big at the top }],
   pagespeed: { mobile: { before: {...}, after: {...}, report: { before: 'file', after: 'file' } }, desktop: {...} }
              with perf, a11y, bp, seo, lcp (s), fcp (s), cls, tbt (ms),
   trend: { label, suffix, values: [...], liveAfter: how many points are from before your work, labels: [...] },
   funnel: [[step name, before, after], ...] per 10,000 visitors,
   fixes: [[what you changed, one line on why, the result], ...] */
window.CRO_STORES = [
  {
    name: 'Baby Ninja',
    url: 'https://babyninja.in/',
    role: 'built',
    niche: 'Baby & kids clothing',
    period: 'Aug – Oct 2026',
    days: 10,
    sample: true,
    summary: 'After my work, Baby Ninja got 2.3× more orders from the same number of visitors.',
    before: '',
    after: 'babyninja.webp',
    notes: [['Mobile-first product pages', 56, 16], ['Size guide under the price', 66, 58], ['Slide-out quick cart', 56, 76]],
    score: { before: 41, after: 84, checks: [['Speed', 42, 84], ['Mobile UX', 40, 90], ['Trust', 48, 80], ['Product page', 38, 86], ['Checkout', 37, 80]] },
    metrics: [
      { label: 'Orders from every 10,000 visitors', before: 140, after: 320, change: 'x', highlight: true },
      { label: 'Revenue from every 10,000 visitors', before: 125860, after: 332800, prefix: '₹', compact: true, highlight: true },
      { label: 'Conversion rate', before: 1.4, after: 3.2, suffix: '%', dec: 1, highlight: true },
      { label: 'Add to cart rate', before: 5.2, after: 9.4, suffix: '%', dec: 1 },
      { label: 'Avg. order value', before: 899, after: 1040, prefix: '₹' },
      { label: 'Mobile PageSpeed', before: 42, after: 84, change: 'pts' },
      { label: 'Bounce rate', before: 64, after: 39, suffix: '%', change: 'pts', lower: true }
    ],
    pagespeed: {
      mobile: {
        before: { perf: 42, a11y: 68, bp: 79, seo: 77, lcp: 6.1, fcp: 3.1, cls: 0.18, tbt: 760 },
        after: { perf: 84, a11y: 79, bp: 96, seo: 85, lcp: 2.4, fcp: 1.4, cls: 0.04, tbt: 180 },
        report: { before: '', after: 'babyninja-pagespeed-after.webp' }
      },
      desktop: {
        before: { perf: 64, a11y: 70, bp: 79, seo: 80, lcp: 2.6, fcp: 1.2, cls: 0.10, tbt: 280 },
        after: { perf: 96, a11y: 82, bp: 96, seo: 85, lcp: 0.9, fcp: 0.6, cls: 0.01, tbt: 30 },
        report: { before: '', after: '' }
      }
    },
    trend: { label: 'Conversion rate, week by week', suffix: '%', values: [1.35, 1.42, 1.38, 1.4, 2.1, 2.6, 2.95, 3.2], liveAfter: 4 },
    funnel: [['Product page views', 6800, 7400], ['Added to cart', 520, 940], ['Reached checkout', 260, 500], ['Purchased', 140, 320]],
    fixes: [
      ['Mobile-first product pages', 'Built for parents shopping on phones', 'Mobile orders +130%'],
      ['Size guide under the price', 'Fewer “which size?” exits', 'Returns −18%'],
      ['Slide-out quick cart', 'Add more without leaving the page', 'AOV +16%'],
      ['Faster theme + lighter images', 'Pages ready in under 2.5s', 'PageSpeed 42 → 84']
    ]
  }
];
