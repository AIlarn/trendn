# OPEN_QUESTIONS.md - blueprint ch. 2 & Appendix A phase 0

Questions the operator must answer (and values to supply) before launch.
Every placeholder rendered as a dashed chip on the site maps to a line here.

## Supplier & partnership (blocks the whole model)
- [ ] Does DeoDap run an affiliate/referral programme? Terms, commission,
      cookie window, payout schedule? (ch. 2.2 Q1)
- [ ] Official product feed or API? Rate limits, terms? (Q2)
- [ ] Written permission to use product images on our pages, and under what
      conditions? (Q3)
- [ ] Advertising rules: brand names, price claims, trademarks, restricted
      categories? (Q4)
- [ ] How are price/stock changes communicated, and how often? (Q5)
- [ ] Conversion reporting: dashboard/CSV/postback? Sub-IDs per product? (Q6)
- [ ] Return/refund/warranty policy URL for buyers? (Q7)
- [ ] Cookie/consent requirements on landing links? (Q8)

## Entity, tax, legal
- [ ] Legal form of the operator (proprietorship / LLP / Pvt Ltd) and the
      real name to publish on About, Terms, Grievance.
- [ ] Chartered accountant confirmation: GST registration for affiliate
      income, invoicing, ledger treatment.
- [ ] Lawyer review of all chapter-13 drafts (Privacy, Terms, Disclosure,
      Disclaimer, Cookies, Shipping/Returns, Grievance, Editorial).
- [ ] Jurisdiction city for the Terms.
- [ ] Grievance officer name, designation, hours, timelines.

## Placeholders still rendering on the site (see OPERATOR in
## src/lib/content/site.ts)
- [ ] OPERATOR.legalName
- [ ] OPERATOR.address
- [ ] OPERATOR.email
- [ ] OPERATOR.grievance.{name, designation, hours}
- [ ] Partner policy URL on /shipping-returns

## Integrations to connect before production
- [ ] PostgreSQL + least-privilege roles (sql/roles.sql from ch. 5.3)
- [ ] Upstash Redis (rate limiting)
- [ ] Cloudflare: DNS proxy, WAF, edge rate rules, Turnstile keys, Access
      for console host (AUD tag), origin pull authentication
- [ ] R2 bucket + media.trendn.in for optimised images
- [ ] Instagram Content Publishing: professional account, app permissions,
      long-lived token (stored AES-256-GCM in secret_store, never logged)
- [ ] LLM provider key for the content agent (production provider)
- [ ] Error tracking (Sentry) with scrubbing; uptime checks
- [ ] Plausible/Umami analytics + consent handling decision
- [ ] Search Console + Bing Webmaster Tools, sitemap submission
