// Vercel Serverless Function — /blogs/:slug
// Renders individual blog post as a full HTML page with JSON-LD Schema, FAQ Accordion, and Full Site Header

const BIN_ID  = process.env.JSONBIN_BIN_ID;
const API_KEY = process.env.JSONBIN_API_KEY;
const BIN_URL = `https://api.jsonbin.io/v3/b/${BIN_ID}`;

const CAT_LABEL = {
  performance: 'Performance Marketing',
  cro:         'Shopify & CRO',
  website:     'Website Development',
  seo:         'Search Engine Optimisation',
  social:      'Social Media & UGC',
  strategy:    'Growth Strategy'
};

async function readPosts() {
  const r = await fetch(BIN_URL + '/latest', {
    headers: { 'X-Master-Key': API_KEY }
  });
  const json = await r.json();
  const record = json.record;
  if (Array.isArray(record)) return record;
  if (record && Array.isArray(record.posts)) return record.posts;
  return [];
}

function compileJsonLd(post) {
  const base = 'https://bigwin-digital.vercel.app';
  const url = `${base}/blogs/${post.slug}`;
  const title = post.title || 'Blog Post';
  const author = post.author || 'Bigwin Digital';
  const date = post.createdAt ? new Date(post.createdAt).toISOString() : new Date().toISOString();
  const schema = post.schema || {};
  const types = schema.types || { article: true, breadcrumb: true, faq: true, organization: true, image: true };

  const blocks = [];

  // 1. Article / BlogPosting
  if (types.article !== false) {
    const art = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: title,
      description: post.excerpt || '',
      url: url,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      author: {
        '@type': 'Person',
        name: author
      },
      publisher: {
        '@type': 'Organization',
        name: 'Bigwin Digital',
        url: base,
        logo: {
          '@type': 'ImageObject',
          url: `${base}/assets/bigwin-logo.jpg`
        }
      },
      datePublished: date,
      dateModified: date
    };
    if (types.image !== false) {
      art.image = `${base}/assets/bigwin-logo.jpg`;
    }
    blocks.push(art);
  }

  // 2. Breadcrumbs
  if (types.breadcrumb !== false) {
    let breadcrumbs = schema.breadcrumbs;
    if (!breadcrumbs || !breadcrumbs.length) {
      breadcrumbs = [
        { name: 'Home', url: base },
        { name: 'Blog', url: `${base}/blog` },
        { name: title, url: url }
      ];
    }
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((bc, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: bc.name,
        item: bc.url
      }))
    });
  }

  // 3. Organization
  if (types.organization !== false) {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Bigwin Digital',
      url: base,
      logo: `${base}/assets/bigwin-logo.jpg`,
      description: 'DTC & E-Commerce Marketing Agency. Grand Your Brand Day.'
    });
  }

  // 4. FAQPage
  const faqs = (schema.faqs || []).filter(f => f && f.q && f.q.trim() && f.a && f.a.trim());
  if (types.faq !== false && faqs.length > 0) {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(f => ({
        '@type': 'Question',
        name: f.q.trim(),
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.a.trim()
        }
      }))
    });
  }

  // 5. Custom JSON-LD
  if (schema.custom && typeof schema.custom === 'string' && schema.custom.trim()) {
    try {
      const parsed = JSON.parse(schema.custom);
      if (Array.isArray(parsed)) blocks.push(...parsed);
      else blocks.push(parsed);
    } catch (e) {}
  }

  return blocks;
}

function renderFaqAccordion(post) {
  const schema = post.schema || {};
  const DEFAULT_BLOG_FAQS = [
    {
      q: 'What digital marketing services does Bigwin Digital provide?',
      a: 'Bigwin Digital provides full-stack digital growth services including Performance Marketing (Meta, Google & TikTok Ads), Search Engine Optimisation (SEO), Website Development & CRO, and Social Media Optimisation.'
    },
    {
      q: 'How can Bigwin Digital implement these frameworks for our business?',
      a: 'Book a strategy call or request a free growth audit via our website. Our strategists will evaluate your current funnel, ad accounts, and website speed to outline a practical execution roadmap.'
    },
    {
      q: 'Do you work with businesses outside Bhopal?',
      a: 'Yes. While Bigwin Digital is based in Bhopal, Madhya Pradesh, we partner with e-commerce, DTC, and service-sector clients across India and globally through online collaboration.'
    },
    {
      q: 'How do we get started with Bigwin Digital?',
      a: 'Reach out via our Contact page, call +91-9685892813, or message us on WhatsApp with your website URL and growth goals.'
    }
  ];
  let faqs = (schema.faqs || []).filter(f => f && f.q && f.q.trim() && f.a && f.a.trim());
  if (!faqs.length) faqs = DEFAULT_BLOG_FAQS;

  const esc = (s) => (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const items = faqs.map((faq) => `
    <div class="bw-faq-card rounded-2xl border border-[#00df59]/20 bg-[#060c07]/80 backdrop-blur-sm overflow-hidden transition-all duration-200 hover:border-[#00df59]/50">
      <button type="button" class="bw-faq-btn w-full flex items-center justify-between p-5 sm:p-6 text-left cursor-pointer transition-colors focus:outline-none" onclick="toggleFaqCard(this)">
        <span class="font-heading text-base sm:text-lg font-bold text-white pr-4 leading-snug">${esc(faq.q.trim())}</span>
        <span class="bw-faq-toggle flex-shrink-0 w-8 h-8 rounded-full bg-[#00df59]/10 border border-[#00df59]/30 text-[#00ff66] flex items-center justify-center font-mono text-xl transition-all duration-300 select-none">+</span>
      </button>
      <div class="bw-faq-content hidden px-5 pb-5 sm:px-6 sm:pb-6 text-slate-300 text-sm sm:text-base leading-relaxed border-t border-zinc-800/80 pt-4">
        ${esc(faq.a.trim()).replace(/\n/g, '<br>')}
      </div>
    </div>
  `).join('');

  return `
    <div class="mt-16 pt-10 border-t border-zinc-800">
      <div class="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#00df59]/10 border border-[#00df59]/25 text-[#00ff66] text-xs font-bold uppercase tracking-wider mb-4">
        Frequently Asked Questions
      </div>
      <h2 class="font-heading text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-6">
        Got Questions? <span class="text-gradient-green">We Have Answers.</span>
      </h2>
      <div class="space-y-4" id="faq-accordion-group">
        ${items}
      </div>
    </div>
  `;
}

function renderHeader() {
  return `
  <!-- ============================================================
       BIGWIN DIGITAL — FULL HEADER COMPONENT
       ============================================================ -->
  <header class="fixed top-0 left-0 right-0 z-50 bg-[#000000]/95 backdrop-blur-md border-b border-[#00df59]/20 transition-all">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-24 sm:h-28 flex items-center justify-between">

      <!-- Logo -->
      <a href="/" class="flex items-center group py-2">
        <img src="/assets/bigwin-logo.jpg" alt="Bigwin Digital - Grand Your Brand Day" class="h-16 sm:h-20 md:h-22 w-auto object-contain transition-transform duration-300 group-hover:scale-105">
      </a>

      <!-- Desktop Navigation -->
      <nav class="hidden md:flex items-center gap-8">

        <!-- Services Dropdown -->
        <div class="relative group">
          <button class="flex items-center gap-1.5 text-sm lg:text-base font-semibold text-slate-200 hover:text-[#00ff66] transition-colors py-2 focus:outline-none">
            <span>Services</span>
            <svg class="w-4 h-4 text-[#00df59] transition-transform duration-200 group-hover:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"/></svg>
          </button>
          <div class="absolute top-full left-0 mt-2 w-80 rounded-2xl bg-[#080d09] border border-[#00df59]/30 p-2.5 shadow-2xl shadow-black backdrop-blur-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
            <a href="/website-development" class="flex items-start gap-3.5 p-3 rounded-xl hover:bg-[#00df59]/10 transition-colors group/item">
              <div class="w-9 h-9 rounded-lg bg-[#00df59]/15 border border-[#00df59]/30 flex items-center justify-center text-[#00ff66] flex-shrink-0 group-hover/item:border-[#00ff66] transition-colors"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/></svg></div>
              <div><div class="text-sm font-bold text-white group-hover/item:text-[#00ff66] transition-colors">Website Development</div><div class="text-xs text-slate-400 mt-0.5">High-Converting Shopify &amp; CRO Stores</div></div>
            </a>
            <a href="/search-engine-optimisation" class="flex items-start gap-3.5 p-3 rounded-xl hover:bg-[#00df59]/10 transition-colors group/item">
              <div class="w-9 h-9 rounded-lg bg-[#00df59]/15 border border-[#00df59]/30 flex items-center justify-center text-[#00ff66] flex-shrink-0 group-hover/item:border-[#00ff66] transition-colors"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg></div>
              <div><div class="text-sm font-bold text-white group-hover/item:text-[#00ff66] transition-colors">Search Engine Optimisation</div><div class="text-xs text-slate-400 mt-0.5">E-Commerce Keyword &amp; Technical SEO</div></div>
            </a>
            <a href="/social-media-optimisation" class="flex items-start gap-3.5 p-3 rounded-xl hover:bg-[#00df59]/10 transition-colors group/item">
              <div class="w-9 h-9 rounded-lg bg-[#00df59]/15 border border-[#00df59]/30 flex items-center justify-center text-[#00ff66] flex-shrink-0 group-hover/item:border-[#00ff66] transition-colors"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z"/></svg></div>
              <div><div class="text-sm font-bold text-white group-hover/item:text-[#00ff66] transition-colors">Social Media Optimisation</div><div class="text-xs text-slate-400 mt-0.5">Viral Short-Form Reels &amp; Creator UGC</div></div>
            </a>
            <a href="/performance-marketing" class="flex items-start gap-3.5 p-3 rounded-xl hover:bg-[#00df59]/10 transition-colors group/item">
              <div class="w-9 h-9 rounded-lg bg-[#00df59]/15 border border-[#00df59]/30 flex items-center justify-center text-[#00ff66] flex-shrink-0 group-hover/item:border-[#00ff66] transition-colors"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z"/></svg></div>
              <div><div class="text-sm font-bold text-white group-hover/item:text-[#00ff66] transition-colors">Performance Marketing</div><div class="text-xs text-slate-400 mt-0.5">Google, Meta &amp; TikTok Ads Scaling</div></div>
            </a>
          </div>
        </div>

        <a href="/about" class="nav-link text-sm lg:text-base font-semibold text-slate-200 hover:text-[#00ff66] transition-colors">About Us</a>
        <a href="/blog" class="nav-link text-sm lg:text-base font-semibold text-[#00ff66] border-b-2 border-[#00ff66] pb-1 transition-colors">Blog</a>
        <a href="/pricing" class="nav-link text-sm lg:text-base font-semibold text-slate-200 hover:text-[#00ff66] transition-colors">Pricing</a>
        <a href="/contact" class="nav-link text-sm lg:text-base font-semibold text-slate-200 hover:text-[#00ff66] transition-colors">Contact</a>

        <!-- Tools Dropdown -->
        <div class="relative group">
          <button class="flex items-center gap-1.5 text-sm lg:text-base font-semibold text-slate-200 hover:text-[#00ff66] transition-colors py-2 focus:outline-none">
            <span>Tools</span>
            <svg class="w-4 h-4 text-[#00df59] transition-transform duration-200 group-hover:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"/></svg>
          </button>
          <div class="absolute top-full right-0 mt-2 w-64 rounded-2xl bg-[#080d09] border border-[#00df59]/30 p-2 shadow-2xl shadow-black backdrop-blur-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
            <a href="/roi-calculator" class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#00df59]/10 transition-colors group/t">
              <div class="w-8 h-8 rounded-lg bg-[#00df59]/15 border border-[#00df59]/25 flex items-center justify-center text-[#00ff66] flex-shrink-0"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg></div>
              <div><div class="text-sm font-bold text-white group-hover/t:text-[#00ff66]">ROI Calculator</div><div class="text-xs text-slate-400">Project your revenue growth</div></div>
            </a>
            <a href="/ad-budget-planner" class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#00df59]/10 transition-colors group/t">
              <div class="w-8 h-8 rounded-lg bg-[#00df59]/15 border border-[#00df59]/25 flex items-center justify-center text-[#00ff66] flex-shrink-0"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg></div>
              <div><div class="text-sm font-bold text-white group-hover/t:text-[#00ff66]">Ad Budget Planner</div><div class="text-xs text-slate-400">Plan your ad spend by goal</div></div>
            </a>
            <a href="/roas-calculator" class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#00df59]/10 transition-colors group/t">
              <div class="w-8 h-8 rounded-lg bg-[#00df59]/15 border border-[#00df59]/25 flex items-center justify-center text-[#00ff66] flex-shrink-0"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg></div>
              <div><div class="text-sm font-bold text-white group-hover/t:text-[#00ff66]">ROAS Calculator</div><div class="text-xs text-slate-400">Measure return on ad spend</div></div>
            </a>
            <a href="/ltv-calculator" class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#00df59]/10 transition-colors group/t">
              <div class="w-8 h-8 rounded-lg bg-[#00df59]/15 border border-[#00df59]/25 flex items-center justify-center text-[#00ff66] flex-shrink-0"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg></div>
              <div><div class="text-sm font-bold text-white group-hover/t:text-[#00ff66]">Customer LTV Calculator</div><div class="text-xs text-slate-400">Know your customer value</div></div>
            </a>
          </div>
        </div>
      </nav>

      <!-- Desktop CTA -->
      <div class="hidden md:flex items-center gap-5">
        <a href="/contact" class="btn-neon px-6 py-3.5 rounded-xl text-sm lg:text-base font-extrabold flex items-center gap-2.5 shadow-lg shadow-[#00df59]/25">
          <span>Free Store Audit</span>
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
        </a>
      </div>

      <!-- Mobile Hamburger Button -->
      <button id="mobile-menu-toggle" class="md:hidden text-slate-300 hover:text-[#00ff66] p-2 focus:outline-none">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16m-7 6h7"/></svg>
      </button>

    </div>
  </header>

  <!-- Mobile Menu Drawer -->
  <div id="mobile-menu" class="fixed inset-0 z-50 bg-[#000000]/95 backdrop-blur-xl hidden flex flex-col justify-between p-6">
    <div class="flex items-center justify-between border-b border-zinc-800 pb-4">
      <a href="/"><img src="/assets/bigwin-logo.jpg" alt="Bigwin Digital" class="h-14 w-auto object-contain"></a>
      <button id="mobile-menu-close" class="text-slate-400 hover:text-white p-2">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
      </button>
    </div>
    <div class="flex flex-col gap-4 text-base font-medium text-slate-200 my-auto overflow-y-auto py-4">
      <div class="text-xs uppercase font-mono tracking-wider text-[#00df59] font-bold">Services</div>
      <div class="flex flex-col gap-2.5 pl-3 border-l border-[#00df59]/30">
        <a href="/website-development" class="mobile-nav-link text-sm hover:text-[#00ff66]">Website Development</a>
        <a href="/search-engine-optimisation" class="mobile-nav-link text-sm hover:text-[#00ff66]">Search Engine Optimisation</a>
        <a href="/social-media-optimisation" class="mobile-nav-link text-sm hover:text-[#00ff66]">Social Media Optimisation</a>
        <a href="/performance-marketing" class="mobile-nav-link text-sm hover:text-[#00ff66]">Performance Marketing</a>
      </div>
      <a href="/about" class="mobile-nav-link text-lg hover:text-[#00ff66] pt-2">About Us</a>
      <a href="/blog" class="mobile-nav-link text-lg text-[#00ff66] font-bold">Blog &amp; Insights</a>
      <a href="/pricing" class="mobile-nav-link text-lg hover:text-[#00ff66]">Pricing Packages</a>
      <a href="/contact" class="mobile-nav-link text-lg hover:text-[#00ff66]">Contact</a>
      <div class="border-t border-zinc-800 pt-4 mt-2">
        <div class="text-xs uppercase font-mono tracking-wider text-[#00df59] font-bold mb-3">Tools</div>
        <div class="flex flex-col gap-2">
          <a href="/roi-calculator" class="hover:text-[#00ff66] text-sm">ROI Calculator</a>
          <a href="/ad-budget-planner" class="hover:text-[#00ff66] text-sm">Ad Budget Planner</a>
          <a href="/roas-calculator" class="hover:text-[#00ff66] text-sm">ROAS Calculator</a>
          <a href="/ltv-calculator" class="hover:text-[#00ff66] text-sm">Customer LTV Calculator</a>
        </div>
      </div>
    </div>
    <div class="flex flex-col gap-3">
      <a href="/contact" class="btn-neon w-full py-3.5 rounded-xl font-bold text-center">Claim Free Growth Audit</a>
    </div>
  </div>
  `;
}

function renderFooter(year) {
  return `
  <!-- ============================================================
       BIGWIN DIGITAL — FULL FOOTER COMPONENT
       ============================================================ -->
  <footer class="border-t border-[#00df59]/15 bg-[#000000] pt-16 pb-12 relative z-10">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 pb-12 border-b border-zinc-900">

        <!-- Brand Column -->
        <div class="sm:col-span-2 md:col-span-3 lg:col-span-2">
          <a href="/" class="inline-block mb-4">
            <img src="/assets/bigwin-logo.jpg" alt="Bigwin Digital - Grand Your Brand Day" class="h-14 sm:h-16 w-auto object-contain">
          </a>
          <p class="text-xs text-slate-400 max-w-sm leading-relaxed mb-5">
            Bigwin Digital is the premier growth marketing partner for high-performance DTC &amp; e-commerce brands. Website development, paid ads, SEO, and social optimization engineered to scale revenue.
          </p>
          <div class="flex items-center gap-3 text-xs text-[#00df59] font-mono mb-6">
            <span class="w-2 h-2 rounded-full bg-[#00ff66] pulse-green-dot"></span>
            <span>BIGWIN ENGINE ACTIVE &bull; Q1/Q2 SLOTS OPEN</span>
          </div>

          <!-- Social Media Icons -->
          <div class="flex items-center gap-3">
            <a href="https://facebook.com/bigwindigital" target="_blank" rel="noopener" aria-label="Facebook"
               class="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-[#1877F2] hover:border-[#1877F2] transition-all duration-200">
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073c0 6.027 4.388 11.024 10.125 11.927v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796v8.437C19.612 23.097 24 18.1 24 12.073z"/>
              </svg>
            </a>
            <a href="https://instagram.com/bigwindigital" target="_blank" rel="noopener" aria-label="Instagram"
               class="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-[#E1306C] transition-all duration-200">
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
              </svg>
            </a>
            <a href="https://youtube.com/@bigwindigital" target="_blank" rel="noopener" aria-label="YouTube"
               class="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-[#FF0000] hover:border-[#FF0000] transition-all duration-200">
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
              </svg>
            </a>
            <a href="https://linkedin.com/company/bigwindigital" target="_blank" rel="noopener" aria-label="LinkedIn"
               class="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-[#0A66C2] hover:border-[#0A66C2] transition-all duration-200">
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
              </svg>
            </a>
          </div>
        </div>

        <!-- Industries We Serve -->
      <div>
        <h4 class="text-xs font-bold uppercase tracking-wider text-white mb-4">Industries We Serve</h4>
        <ul class="space-y-2.5 text-xs text-slate-400">
          <li><a href="/industries/real-estate" class="hover:text-[#00ff66] transition-colors">Real Estate</a></li>
          <li><a href="/industries/dtc" class="hover:text-[#00ff66] transition-colors">DTC &amp; E-Commerce</a></li>
          <li><a href="/industries/healthcare" class="hover:text-[#00ff66] transition-colors">Healthcare</a></li>
          <li><a href="/industries/engineering" class="hover:text-[#00ff66] transition-colors">Engineering</a></li>
          <li><a href="/industries/hospitality" class="hover:text-[#00ff66] transition-colors">Hospitality</a></li>
          <li><a href="/industries/astrology" class="hover:text-[#00ff66] transition-colors">Astrology</a></li>
          <li><a href="/industries/marketing" class="hover:text-[#00ff66] transition-colors">Marketing</a></li>
          <li><a href="/industries/forex-trading" class="hover:text-[#00ff66] transition-colors">Forex and Trading</a></li>
          <li><a href="/industries/logistics" class="hover:text-[#00ff66] transition-colors">Logistics</a></li>
        </ul>
      </div>

      <!-- Services -->
        <div>
          <h4 class="text-xs font-bold uppercase tracking-wider text-white mb-4">Services</h4>
          <ul class="space-y-2.5 text-xs text-slate-400">
            <li><a href="/website-development" class="hover:text-[#00ff66] transition-colors">Website Development</a></li>
            <li><a href="/search-engine-optimisation" class="hover:text-[#00ff66] transition-colors">Search Engine Optimisation</a></li>
            <li><a href="/social-media-optimisation" class="hover:text-[#00ff66] transition-colors">Social Media Optimisation</a></li>
            <li><a href="/performance-marketing" class="hover:text-[#00ff66] transition-colors">Performance Marketing</a></li>
          </ul>
        </div>

        <!-- Company -->
        <div>
          <h4 class="text-xs font-bold uppercase tracking-wider text-white mb-4">Company</h4>
          <ul class="space-y-2.5 text-xs text-slate-400">
            <li><a href="/about" class="hover:text-[#00ff66] transition-colors">About Bigwin Digital</a></li>
            <li><a href="/blog" class="hover:text-[#00ff66] transition-colors">Blog &amp; Insights</a></li>
            <li><a href="/pricing" class="hover:text-[#00ff66] transition-colors">Pricing Packages</a></li>
            <li><a href="/contact" class="hover:text-[#00ff66] transition-colors">Contact Us</a></li>
            <li><a href="/roi-calculator" class="hover:text-[#00ff66] transition-colors">ROI Calculator</a></li>
          </ul>
        </div>

        <!-- Contact -->
        <div>
          <h4 class="text-xs font-bold uppercase tracking-wider text-white mb-4">Direct Contact</h4>
          <div class="space-y-3 text-xs text-slate-400">
            <p class="flex items-center gap-2">
              <span class="text-[#00df59]">Email:</span> hello@bigwindigital.com
            </p>
            <p class="flex items-center gap-2">
              <span class="text-[#00df59]">WhatsApp:</span>
              <a href="https://wa.me/919685892813" class="hover:text-[#00ff66] transition-colors">+91 96858 92813</a>
            </p>
            <p class="flex items-center gap-2">
              <span class="text-[#00df59]">Hours:</span> Mon–Sat 9AM–7PM IST
            </p>
          </div>
        </div>

      </div>

      <!-- Bottom bar -->
      <div class="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
        <div>&copy; ${year} Bigwin Digital. Grand Your Brand Day. All rights reserved.</div>
        <div class="flex items-center gap-6">
          <a href="#" class="hover:text-slate-400">Privacy Policy</a>
          <a href="#" class="hover:text-slate-400">Terms of Service</a>
          <a href="/sitemap.xml" class="hover:text-slate-400">Sitemap</a>
        </div>
      </div>
    </div>
  </footer>
  `;
}

module.exports = async function handler(req, res) {
  const slug = req.query.slug || req.url.replace('/blogs/', '').split('?')[0];

  const posts = await readPosts();
  const post  = posts.find(p => p.slug === slug);

  if (!post || post.status === 'draft') {
    res.setHeader('Content-Type', 'text/html');
    return res.status(404).send(`<!DOCTYPE html><html><head><title>404 Not Found</title>
      <style>body{background:#000;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;flex-direction:column;gap:16px}</style>
      </head><body><h1 style="color:#00ff66">404</h1><p>Blog post not found.</p><a href="/blog" style="color:#00df59">← Back to Blog</a></body></html>`);
  }

  const catLabel = CAT_LABEL[post.category] || post.category;
  const dateStr  = new Date(post.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const initials = (post.author || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const year     = new Date().getFullYear();
  const jsonLd   = compileJsonLd(post);
  const faqHtml  = renderFaqAccordion(post);
  const headerHtml = renderHeader();
  const footerHtml = renderFooter(year);

  const html = `<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${post.title} | Bigwin Digital</title>
  <meta name="description" content="${post.excerpt}">

  <!-- Favicon using Logo Colors & Emblem -->
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' fill='none'><rect width='32' height='32' rx='6' fill='%23000000'/><rect x='4' y='6' width='4' height='4' fill='%2300df59'/><rect x='9' y='6' width='4' height='4' fill='%2300df59'/><rect x='4' y='11' width='4' height='4' fill='%2300df59'/><path d='M8 4H20C24 4 27 7 27 11C27 13.5 25.5 15.5 23 16.5C26 17.5 28 20 28 23C28 27.5 24.5 30 20 30H8V4Z' fill='white'/><path d='M4 22C7 16 14 13 22 14L20 18C14 17 8 19 6 24L4 22Z' fill='%2300df59'/></svg>">

  <!-- Schema.org Structured Data (JSON-LD) -->
  <script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
  </script>

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <script>tailwind.config={theme:{extend:{colors:{brand:{black:'#000000',dark:'#080808',green:'#00df59',neon:'#00ff66'}},fontFamily:{heading:['Outfit','sans-serif'],sans:['Plus Jakarta Sans','sans-serif']}}}}</script>
  <link rel="stylesheet" href="/css/style.css">
  <style>
    .prose-blog h1{font-size:1.9em;font-weight:800;color:#fff;margin:1.2em 0 .5em;line-height:1.2}
    .prose-blog h2{font-size:1.4em;font-weight:700;color:#fff;margin:1.4em 0 .4em;padding-bottom:.3em;border-bottom:1px solid rgba(0,223,89,.15)}
    .prose-blog h3{font-size:1.15em;font-weight:600;color:#e2e8f0;margin:1.2em 0 .3em}
    .prose-blog p{margin:.8em 0;line-height:1.8;color:#cbd5e1}
    .prose-blog ul{list-style:disc;padding-left:1.5em;margin:.8em 0;color:#cbd5e1}
    .prose-blog ol{list-style:decimal;padding-left:1.5em;margin:.8em 0;color:#cbd5e1}
    .prose-blog li{margin:.3em 0}
    .prose-blog strong,.prose-blog b{color:#00ff66;font-weight:700}
    .prose-blog em,.prose-blog i{color:#94c5ff;font-style:italic}
    .prose-blog a{color:#00ff66;text-decoration:underline;text-underline-offset:3px}
    .prose-blog code{background:#0d1a0e;color:#00ff66;padding:2px 7px;border-radius:4px;font-family:monospace;font-size:.88em}
    .prose-blog pre{background:#050c06;border:1px solid rgba(0,223,89,.2);border-radius:10px;padding:1.2em;overflow-x:auto;margin:1em 0}
    .prose-blog pre code{background:none;padding:0;color:#a3e635;font-size:.85em}
    .prose-blog blockquote{border-left:3px solid #00df59;padding:.7em 1.2em;color:#94a3b8;margin:1em 0;background:rgba(0,223,89,.04);border-radius:0 8px 8px 0;font-style:italic}
    .prose-blog hr{border:none;border-top:1px solid rgba(0,223,89,.2);margin:1.5em 0}
    .prose-blog table{border-collapse:collapse;width:100%;margin:1em 0;font-size:.9em}
    .prose-blog td,.prose-blog th{border:1px solid rgba(0,223,89,.2);padding:.6em .9em}
    .prose-blog th{background:rgba(0,223,89,.1);color:#00ff66;font-weight:700}
    .prose-blog img{max-width:100%;border-radius:10px;margin:1em 0}
    .prose-blog s{text-decoration:line-through;color:#64748b}
  </style>
</head>
<body class="bg-[#000000] text-slate-100 font-sans antialiased overflow-x-hidden relative bg-cyber-grid">

  <div class="radial-glow-hero"></div>

  <!-- Shared Header -->
  ${headerHtml}

  <main class="relative z-10 pt-36 sm:pt-40 pb-24 px-4 sm:px-6">
    <div class="max-w-3xl mx-auto">
      <nav class="text-xs text-slate-500 mb-8 flex items-center gap-2">
        <a href="/" class="hover:text-[#00ff66] transition-colors">Home</a>
        <span>/</span>
        <a href="/blog" class="hover:text-[#00ff66] transition-colors">Blog</a>
        <span>/</span>
        <span class="text-slate-400">${post.title}</span>
      </nav>
      <div class="flex items-center gap-3 flex-wrap mb-5">
        <span class="px-2.5 py-1 rounded-md text-[11px] font-bold font-mono uppercase bg-[#00df59]/15 text-[#00ff66] border border-[#00df59]/30">${catLabel}</span>
        <span class="text-xs font-mono text-slate-400">${post.readTime || '5 MIN READ'}</span>
        <span class="text-zinc-700">•</span>
        <span class="text-xs text-slate-400">${dateStr}</span>
      </div>
      <h1 class="font-heading text-3xl sm:text-4xl font-extrabold text-white leading-tight mb-6">${post.title}</h1>
      <p class="text-slate-400 text-base leading-relaxed mb-8 pb-8 border-b border-zinc-800">${post.excerpt}</p>
      <div class="flex items-center gap-3 mb-10">
        <div class="w-10 h-10 rounded-full bg-zinc-800 border border-[#00df59]/40 flex items-center justify-center text-sm font-bold text-[#00ff66]">${initials}</div>
        <div>
          <div class="text-sm font-semibold text-white">${post.author || 'Bigwin Digital'}</div>
          ${post.authorRole ? `<div class="text-xs text-slate-400">${post.authorRole}</div>` : ''}
        </div>
        ${post.result ? `<div class="ml-auto text-sm font-mono text-[#00df59] font-bold">${post.result}</div>` : ''}
      </div>

      <!-- Article Content -->
      <div class="prose-blog text-sm sm:text-base">${post.content}</div>

      <!-- FAQ Accordion -->
      ${faqHtml}

      <!-- Bottom CTA Banner -->
      <div class="mt-16 p-8 rounded-2xl bg-[#060a07] border border-[#00df59]/20 text-center">
        <h3 class="font-heading text-xl font-bold text-white mb-2">Ready to Grand Your Brand?</h3>
        <p class="text-slate-400 text-sm mb-6">Let's talk about how Bigwin Digital can grow your business.</p>
        <a href="/contact" class="inline-flex items-center gap-2 bg-[#00df59] text-black font-bold text-sm px-7 py-3 rounded-xl hover:bg-[#00ff66] transition-colors">Get a Free Audit &rarr;</a>
      </div>
      <div class="mt-10 text-center">
        <a href="/blog" class="text-sm text-[#00df59] hover:text-[#00ff66] transition-colors">&larr; Back to all articles</a>
      </div>
    </div>
  </main>

  <!-- Shared Footer -->
  ${footerHtml}

  <!-- Mobile Menu Toggle Script & FAQ Accordion Toggle -->
  <script>
    // Mobile navigation drawer toggle
    const mobileToggle = document.getElementById('mobile-menu-toggle');
    const mobileClose  = document.getElementById('mobile-menu-close');
    const mobileMenu   = document.getElementById('mobile-menu');
    if (mobileToggle && mobileMenu) {
      mobileToggle.addEventListener('click', () => { mobileMenu.classList.remove('hidden'); });
    }
    if (mobileClose && mobileMenu) {
      mobileClose.addEventListener('click', () => { mobileMenu.classList.add('hidden'); });
    }

    // FAQ Accordion Toggle
    function toggleFaqCard(btn) {
      const card = btn.closest('.bw-faq-card');
      const content = card.querySelector('.bw-faq-content');
      const toggle = card.querySelector('.bw-faq-toggle');
      const isCurrentlyOpen = !content.classList.contains('hidden');

      document.querySelectorAll('#faq-accordion-group .bw-faq-card').forEach(c => {
        c.querySelector('.bw-faq-content').classList.add('hidden');
        const t = c.querySelector('.bw-faq-toggle');
        t.textContent = '+';
        t.style.transform = 'rotate(0deg)';
        c.style.borderColor = 'rgba(0, 223, 89, 0.2)';
      });

      if (!isCurrentlyOpen) {
        content.classList.remove('hidden');
        toggle.textContent = '−';
        toggle.style.transform = 'rotate(90deg)';
        card.style.borderColor = 'rgba(0, 223, 89, 0.6)';
      }
    }
  </script>

  <!-- Floating WhatsApp & Modals -->
  <script src="/js/header-loader.js"></script>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html');
  return res.status(200).send(html);
};
