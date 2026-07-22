"""
deepen_demos.py — content-depth pass for the industry single-page demos.

Adds two high-value, conversion-boosting sections where a demo is missing them:
  • TESTIMONIALS — 3 India-context reviews (skipped if the demo already has them)
  • FAQ          — 4 industry questions in an accordion (skipped if already present)

Theme-aware: auto-detects dark vs light designs and styles the sections to match.
Uses each demo's own brand colour (from window.ParadoxChat) for accents, and
Tailwind classes (every demo already loads Tailwind). Idempotent.

USAGE
    python deepen_demos.py
"""

import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
FAMILIES = ["dental", "physiotherapy", "eye", "dermatology", "beauty", "food",
            "professional", "retail"]
MARK = "pdx-deep"

# ---- per-family content -----------------------------------------------------
CONTENT = {
    "dental": {
        "reviews": [
            ("Priya S.", "Genuinely painless root canal — I was terrified and they made it so easy. The EMI option helped a lot."),
            ("Rahul M.", "Booked on WhatsApp, seen the same day. Clean clinic, honest pricing, no upselling."),
            ("Anjali T.", "My kids actually look forward to the dentist now. Warm, friendly team."),
        ],
        "faqs": [
            ("Does the treatment hurt?", "We use modern painless techniques and sedation options — most patients feel little to nothing."),
            ("Do you offer EMI or cashless insurance?", "Yes, 0% EMI on most treatments and cashless with major insurers."),
            ("Can I get an appointment today?", "Often yes — call or WhatsApp us and we'll fit you in the same day where possible."),
            ("Is the first consultation free?", "Yes, new patients get a free check-up, digital X-ray and treatment plan."),
        ],
    },
    "physiotherapy": {
        "reviews": [
            ("Sunil K.", "Six weeks after my knee surgery I'm walking pain-free. The recovery plan was spot on."),
            ("Meera D.", "They fixed my chronic back pain when nothing else worked. Highly recommend."),
            ("Arjun P.", "Sports injury rehab that actually got me back on the field faster than expected."),
        ],
        "faqs": [
            ("Do I need a doctor's referral?", "No referral needed — you can book an assessment directly with us."),
            ("How many sessions will I need?", "It varies, but we give you an honest estimate after your first assessment."),
            ("Do you offer home visits?", "Yes, home physiotherapy is available for patients who can't travel."),
            ("Is my first assessment detailed?", "Yes — we assess, explain the cause, and build a clear recovery plan."),
        ],
    },
    "eye": {
        "reviews": [
            ("Kavita R.", "My LASIK experience was seamless — clear vision the very next morning."),
            ("Deepak N.", "Thorough eye check-up and honest advice. No pressure to buy expensive frames."),
            ("Sara J.", "Got my child's eyes tested here — patient, gentle and very professional."),
        ],
        "faqs": [
            ("Am I a candidate for LASIK?", "A quick screening tells us — book a free suitability check with our specialists."),
            ("How long does an eye test take?", "About 30–45 minutes for a comprehensive check-up."),
            ("Do you accept insurance?", "Yes, cashless options are available with leading insurers."),
            ("Do you make glasses on-site?", "Yes — a wide range of frames and lenses, often ready the same day."),
        ],
    },
    "dermatology": {
        "reviews": [
            ("Neha G.", "My acne finally cleared after years of trying everything. Real, visible results."),
            ("Ishaan V.", "Professional, hygienic and genuinely knowledgeable about skin. Worth every rupee."),
            ("Pooja L.", "The anti-ageing treatment gave me natural, glowing results — not overdone."),
        ],
        "faqs": [
            ("Is a consultation required first?", "Yes, we assess your skin and goals before recommending any treatment."),
            ("Are the treatments safe?", "All procedures are done by qualified dermatologists with medical-grade equipment."),
            ("How soon will I see results?", "It depends on the treatment — we set clear, honest expectations upfront."),
            ("Do you offer EMI?", "Yes, flexible EMI is available for treatment packages."),
        ],
    },
    "beauty": {
        "reviews": [
            ("Ritika S.", "My bridal makeup was flawless and lasted the whole day and night. Stunning work!"),
            ("Ananya B.", "Best facial in the city — relaxing, clean and my skin glowed for days."),
            ("Simran K.", "Love this place. Friendly staff, great prices and always on time."),
        ],
        "faqs": [
            ("Do I need to book in advance?", "Weekends fill fast — we recommend booking on WhatsApp a few days ahead."),
            ("Do you use branded products?", "Yes, we only use trusted, skin-safe professional brands."),
            ("Do you offer bridal packages?", "Yes — trials, day-of makeup and full bridal packages are available."),
            ("Is there parking / home service?", "Ask us — home appointments are available for select services."),
        ],
    },
    "food": {
        "reviews": [
            ("Vikram A.", "Easily the best dining experience we've had this year. Every dish was art."),
            ("Aditi M.", "Cosy, delicious and great service. Our new favourite spot for date night."),
            ("Rohan S.", "Ordered catering for 100 guests — flawless food and timing. Everyone raved."),
        ],
        "faqs": [
            ("Do you take reservations?", "Yes — book a table on WhatsApp or call us; weekends fill quickly."),
            ("Do you offer home delivery?", "Yes, we deliver via our own team and major delivery apps."),
            ("Can you cater events?", "Absolutely — from intimate gatherings to 500+ guests, with custom menus."),
            ("Are there veg / vegan options?", "Plenty — our menu clearly marks veg, vegan and Jain options."),
        ],
    },
    "professional": {
        "reviews": [
            ("Suresh & Co.", "They handled our GST and compliance flawlessly. Responsive and always on time."),
            ("Nandini R.", "Clear advice, no jargon, genuinely looked out for our business. Trustworthy."),
            ("Kabir M.", "Sorted a complex legal matter efficiently. Professional from start to finish."),
        ],
        "faqs": [
            ("How do we get started?", "Book a free 15-minute consultation — we'll understand your needs and scope the work."),
            ("Are your fees transparent?", "Yes, you get a clear, itemised quote before any work begins."),
            ("Do you work with small businesses?", "Absolutely — from startups and freelancers to established firms."),
            ("Can everything be handled online?", "Yes, most services are fully remote with secure document sharing."),
        ],
    },
    "retail": {
        "reviews": [
            ("Tanvi K.", "Beautiful collection and honest pricing. My go-to store now."),
            ("Manish P.", "Great quality and the staff helped me pick exactly what I needed."),
            ("Farah S.", "Ordered on WhatsApp and it was delivered next day. Smooth and reliable."),
        ],
        "faqs": [
            ("Do you deliver?", "Yes — fast local delivery, and we ship pan-India on select items."),
            ("Can I order on WhatsApp?", "Yes, message us photos of what you like and we'll help you order."),
            ("Do you offer exchanges?", "Yes, easy exchange within the return window on eligible items."),
            ("Are prices negotiable / on EMI?", "We offer fair fixed pricing and EMI on higher-value purchases."),
        ],
    },
}

DARK_HINTS = ("bg-black", "bg-slate-9", "bg-slate-950", "bg-neutral-9", "bg-zinc-9",
              "bg-stone-9", "bg-gray-9", "bg-[#0", "bg-[#1", "#0b0b", "#050506",
              "#02030", "#04040", "#060a0", "#04060")


def is_dark(html):
    m = re.search(r"<body[^>]*>", html, re.I)
    body = m.group(0).lower() if m else ""
    head = html[:2500].lower()
    return any(h in body for h in DARK_HINTS) or any(h in head for h in DARK_HINTS)


def brand_color(html):
    m = re.search(r'ParadoxChat\s*=\s*\{[^}]*color:"(#[0-9a-fA-F]{3,6})"', html)
    return m.group(1) if m else "#0d9488"


def has_testimonials(html):
    low = html.lower()
    return any(w in low for w in ("testimonial", "in their words", "member stories",
               "customers love", "clients say", "what our", "loved by", "★★★★★",
               "happy patient"))


def has_faq(html):
    low = html.lower()
    return "<details" in low or "faq" in low or "frequently asked" in low


def build(html, family):
    dark = is_dark(html)
    acc = brand_color(html)
    sec_bg = "" if dark else "background:#f8fafc"
    card = ("background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)"
            if dark else "background:#fff;border:1px solid #eef0f3")
    txt = "#e5e7eb" if dark else "#334155"
    mut = "#9aa4b2" if dark else "#64748b"
    c = CONTENT.get(family, CONTENT["professional"])
    out = []

    if not has_testimonials(html):
        cards = "".join(
            f'<div style="{card};padding:24px;border-radius:16px"><div style="color:{acc};margin-bottom:8px">★★★★★</div>'
            f'<p style="color:{txt};font-style:italic;margin:0 0 12px">“{t}”</p><b style="color:{txt}">— {n}</b></div>'
            for n, t in c["reviews"])
        out.append(
            f'<section class="{MARK}" style="{sec_bg};padding:64px 0"><div style="max-width:1100px;margin:0 auto;padding:0 20px">'
            f'<div style="text-align:center;margin-bottom:36px"><h2 style="font-size:2rem;font-weight:800;color:{acc};margin:0">Loved by our customers</h2>'
            f'<p style="color:{mut};margin-top:8px">Real words from real people we\'ve served.</p></div>'
            f'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px">{cards}</div></div></section>')

    if not has_faq(html):
        items = "".join(
            f'<details style="{card};padding:18px 20px;border-radius:12px;margin-bottom:12px">'
            f'<summary style="font-weight:600;color:{txt};cursor:pointer;list-style:none">{q}</summary>'
            f'<p style="color:{mut};font-size:.95rem;margin:12px 0 0">{a}</p></details>'
            for q, a in c["faqs"])
        out.append(
            f'<section class="{MARK}" style="{sec_bg};padding:64px 0"><div style="max-width:760px;margin:0 auto;padding:0 20px">'
            f'<div style="text-align:center;margin-bottom:32px"><h2 style="font-size:2rem;font-weight:800;color:{acc};margin:0">Questions, answered</h2>'
            f'<p style="color:{mut};margin-top:8px">Everything you need to know before you reach out.</p></div>{items}</div></section>')

    return "\n".join(out)


def enhance(path, family):
    html = open(path, encoding="utf-8").read()
    if MARK in html:
        return "skip (done)"
    block = build(html, family)
    if not block:
        return "skip (already rich)"
    # insert before the footer if present, else before the ParadoxChat script, else </body>
    for anchor in ("<footer", "<script>window.ParadoxChat", "</body>"):
        i = html.find(anchor)
        if i != -1:
            html = html[:i] + block + "\n" + html[i:]
            break
    open(path, "w", encoding="utf-8").write(html)
    return "deepened"


def main():
    n = deep = 0
    for fam in FAMILIES:
        d = os.path.join(HERE, fam)
        if not os.path.isdir(d):
            continue
        for fn in sorted(os.listdir(d)):
            if fn.startswith("style") and fn.endswith(".html"):
                r = enhance(os.path.join(d, fn), fam)
                n += 1
                if r == "deepened":
                    deep += 1
                print(f"  {fam}/{fn}: {r}")
    print(f"\nDeepened {deep} / {n} demos.")


if __name__ == "__main__":
    main()
