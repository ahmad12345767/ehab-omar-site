"""
Assembles the static pages: src/<page>.html -> <page>.html at the site root.
Placeholders:  {{head:Title|Description}}  {{header:<nav-key>}}  {{footer}}  {{scripts:a,b}}
               {{arrow}}  {{arrow-r}}  {{mark}}
Run: python3 tools/build_pages.py
"""
import os, re, glob, time
V = time.strftime('%y%m%d%H%M%S')

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SRC = os.path.join(ROOT, 'src')

ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 8h-13M6 3.2 1.5 8 6 12.8"/></svg>'
ARROW_R = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 8h13M10 3.2 14.5 8 10 12.8"/></svg>'
CHIP = f'<span class="btn__chip">{ARROW}{ARROW}</span>'

# refined version of the institute's mark: an open ring, three rising bars and the arrow breaking out
MARK = '''<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
  <path d="M33.2 13.4A15 15 0 1 0 34.6 24" stroke="#ff7a2a" stroke-width="3.6" stroke-linecap="round"/>
  <rect x="11.2" y="21.5" width="3.4" height="7.5" rx="1.2" fill="currentColor"/>
  <rect x="16.6" y="17.8" width="3.4" height="11.2" rx="1.2" fill="currentColor"/>
  <rect x="22" y="14" width="3.4" height="15" rx="1.2" fill="currentColor"/>
  <path d="M12.5 17.2 27.6 6.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M22.6 5.4 28.4 5.6 27.4 11.3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>'''

NAV = [
    ('home', 'index.html', 'الرئيسية'),
    ('exams', 'exams.html', 'المجمّع'),
    ('courses', 'courses.html', 'الدورات'),
    ('materials', 'materials.html', 'مواد مساعدة'),
    ('about', 'about.html', 'من نحن'),
    ('contact', 'contact.html', 'تواصل'),
]

def head(title, desc):
    return f'''<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#06070f">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Alexandria:wght@200;300;400;500;600&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&family=Amiri:wght@400;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/site.css?v={V}">
<link rel="stylesheet" href="assets/css/pages.css?v={V}">'''

def logo():
    return f'''<a class="logo" href="index.html" aria-label="معهد إيهاب عمر — الرئيسية">{MARK}<span class="logo__word"><span class="logo__name">إيهاب عمر</span><span class="logo__sub">معهد الرياضيات · باقة الغربية</span></span></a>'''

def header(active):
    cur = ' aria-current="page"'
    links = ''.join(f'<a href="{href}"{cur if key == active else ""}>{label}</a>' for key, href, label in NAV)
    mlinks = ''.join(f'<a href="{href}"><span class="mono">0{i + 1}</span>{label}</a>' for i, (key, href, label) in enumerate(NAV))
    return f'''<div class="topbar" data-theme="dark"><a href="courses.html"><b>جديد</b> كورس فيزياء أونلاين للصف العاشر {ARROW}</a><span class="mono">BAQA AL-GHARBIYYE · SINCE DECADES</span></div>
<header class="hdr is-offset" data-on="dark">
  <div class="wrap hdr__in">
    {logo()}
    <nav class="nav" aria-label="القائمة الرئيسية">{links}</nav>
    <div class="hdr__actions">
      <a class="hdr__login" href="https://ehabomar.co.il/learn/default/index" target="_blank" rel="noopener">دخول الطلاب</a>
      <a class="btn btn--sm" href="courses.html#trial">جرّب مجاناً{CHIP}</a>
      <button class="burger" type="button" aria-label="فتح القائمة" data-menu-open><span></span></button>
    </div>
  </div>
</header>
<div class="menu" data-theme="dark" aria-hidden="true">
  <div class="wrap menu__top">{logo()}<button class="menu__close" type="button" aria-label="إغلاق القائمة" data-menu-close><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 2l12 12M14 2 2 14"/></svg></button></div>
  <div class="wrap menu__body">
    <nav class="menu__links">{mlinks}</nav>
    <div class="menu__side">
      <div><h4>تواصل</h4><a href="tel:0507403037" class="mono">050-740-3037</a><br><a href="mailto:contact@ehabomar.co.il" class="mono">contact@ehabomar.co.il</a></div>
      <div><h4>العنوان</h4>باقة الغربية، المدخل الجنوبي</div>
      <div><a class="btn" href="courses.html#trial">ابدأ التجربة المجانية{CHIP}</a></div>
    </div>
  </div>
</div>'''

def footer():
    return f'''<footer class="ftr" data-theme="dark">
  <div class="wrap">
    <div class="ftr__grid">
      <div class="ftr__lead">
        {logo()}
        <p>معهد ومنصّة لتعليم الرياضيات من الصف السابع حتى البجروت. أكبر مجمّع لامتحانات البجروت بحلول مفصّلة باللغة العربية، مجاناً.</p>
        <div class="ftr__news"><a class="btn btn--sm" href="exams.html">تصفّح المجمّع{CHIP}</a></div>
      </div>
      <div><h4>المجمّع</h4><ul>
        <li><a href="archive.html?s=bagrut">بجروت رياضيات</a></li>
        <li><a href="archive.html?s=grade10">رياضيات العاشر</a></li>
        <li><a href="archive.html?s=grade9">رياضيات التاسع</a></li>
        <li><a href="archive.html?s=arabic">بجروت العربية</a></li>
        <li><a href="materials.html">مواد مساعدة</a></li>
      </ul></div>
      <div><h4>المعهد</h4><ul>
        <li><a href="courses.html">الدورات أونلاين</a></li>
        <li><a href="courses.html#class">دورات وجاهية</a></li>
        <li><a href="about.html">من نحن</a></li>
        <li><a href="https://ehabomar.co.il/site/terms" target="_blank" rel="noopener">شروط الانضمام</a></li>
        <li><a href="https://ehabomar.co.il/site/terms" target="_blank" rel="noopener">سياسة الخصوصية</a></li>
      </ul></div>
      <div><h4>تواصل</h4><ul>
        <li><a href="tel:0507403037" class="mono">050-740-3037</a></li>
        <li><a href="tel:0537038597" class="mono">053-703-8597</a></li>
        <li><a href="mailto:contact@ehabomar.co.il" class="mono">contact@ehabomar.co.il</a></li>
        <li>باقة الغربية، المدخل الجنوبي</li>
        <li class="mono">@Ehab.omer20</li>
      </ul></div>
    </div>
    <div class="ftr__word" aria-hidden="true">إيهاب عمر<span>.</span></div>
    <div class="ftr__base">
      <span>© 2026 معهد إيهاب عمر. جميع الحقوق محفوظة.</span>
      <span class="concept-tag">تصميم مقترح للموقع — نسخة عرض</span>
    </div>
  </div>
</footer>
<div class="cursor" aria-hidden="true"><div class="cursor__ring"></div><div class="cursor__dot"></div><div class="cursor__label"></div></div>
<div class="grain" aria-hidden="true"></div>'''

LIBS = {
    'gsap': '<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js" defer></script>\n<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js" defer></script>\n<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js" defer></script>',
    'data': '<script src="assets/data/exams.js" defer></script>',
}

def scripts(names):
    out = [LIBS['gsap'], '<script src="assets/js/site.js" defer></script>']
    for n in names:
        n = n.strip()
        if not n:
            continue
        out.append(LIBS.get(n) or f'<script src="assets/js/{n}.js" defer></script>')
    return '\n'.join(out)

def render(text):
    text = re.sub(r'\{\{head:([^|}]*)\|([^}]*)\}\}', lambda m: head(m.group(1), m.group(2)), text)
    text = re.sub(r'\{\{header:([a-z]*)\}\}', lambda m: header(m.group(1)), text)
    text = text.replace('{{footer}}', footer())
    text = re.sub(r'\{\{scripts:([^}]*)\}\}', lambda m: scripts(m.group(1).split(',')), text)
    text = re.sub(r'(src="assets/(?:js|data)/[^"?]+\.js)"', lambda m: m.group(1) + '?v=' + V + '"', text)
    text = text.replace('{{chip}}', CHIP).replace('{{arrow}}', ARROW).replace('{{arrow-r}}', ARROW_R).replace('{{mark}}', MARK)
    return text

for path in sorted(glob.glob(os.path.join(SRC, '*.html'))):
    name = os.path.basename(path)
    html = render(open(path, encoding='utf-8').read())
    open(os.path.join(ROOT, name), 'w', encoding='utf-8').write(html)
    print('built', name)

os.makedirs(os.path.join(ROOT, 'assets/img'), exist_ok=True)
open(os.path.join(ROOT, 'assets/img/favicon.svg'), 'w').write(MARK.replace('currentColor', '#0d0f1a').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))
