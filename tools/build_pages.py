"""
Assembles the static pages: src/<page>.html -> <page>.html at the site root.
Placeholders:  {{head:Title|Description}}  {{nav:<key>}}  {{ribbon}}  {{footer}}  {{scripts:a,b}}
               {{chev}}  {{chev-r}}  {{mark}}  {{theme-tool}} (the day/night button for the exam viewer's toolbar)
Run: python3 tools/build_pages.py
"""
import os, re, glob, time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SRC = os.path.join(ROOT, 'src')
V = time.strftime('%y%m%d%H%M%S')

CHEV = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>'
CHEV_R = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>'

# the institute's mark, redrawn: an open ring, three rising bars and the arrow breaking out
# day / night switch: a moon by day (tap for night), a sun by night
THEME_ICON = '''<svg class="ti" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="ti__moon"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></g><g class="ti__sun"><circle cx="12" cy="12" r="4.1"/><path d="M12 2.6v1.9M12 19.5v1.9M21.4 12h-1.9M4.5 12H2.6M18.65 5.35l-1.35 1.35M6.7 17.3l-1.35 1.35M18.65 18.65 17.3 17.3M6.7 6.7 5.35 5.35"/></g></svg>'''
THEME_BTN = f'<button class="theme-btn" type="button" data-theme-btn aria-pressed="false" aria-label="الوضع الليلي" title="الوضع الليلي">{THEME_ICON}</button>'
THEME_TOOL = f'<button class="tool tool--theme" type="button" data-theme-btn aria-pressed="false" aria-label="الوضع الليلي" title="الوضع الليلي (D)">{THEME_ICON}</button>'

# set before the first paint, so a night visit never flashes white: the saved choice, else the device's own setting
THEME_BOOT = """<script>(function(){var d=document.documentElement,t;try{t=localStorage.getItem('eo-theme')}catch(e){}if(t!=='dark'&&t!=='light')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';d.setAttribute('data-theme',t);if(t==='dark')document.querySelector('meta[name=theme-color]').setAttribute('content','#000000')})()</script>"""

# trial top bars (assets/css/navs.css): the chosen one is set before the page draws, so it never flickers
NAV_BOOT = """<script>(function(){var n;try{n=localStorage.getItem('eo-nav')}catch(e){}document.documentElement.setAttribute('data-nav',/^[0-5]$/.test(n||'')?n:'1')})()</script>"""

MARK = '''<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
  <path d="M33.2 13.4A15 15 0 1 0 34.6 24" stroke="#f56300" stroke-width="3.6" stroke-linecap="round"/>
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
<meta name="theme-color" content="#fbfbfd">
{THEME_BOOT}
{NAV_BOOT}
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="assets/img/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=STIX+Two+Text:ital,wght@1,400;1,500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/site.css?v={V}">
<link rel="stylesheet" href="assets/css/pages.css?v={V}">
<link rel="stylesheet" href="assets/css/navs.css?v={V}">'''

def logo():
    return f'<a class="logo" href="index.html" aria-label="معهد إيهاب عمر — الرئيسية">{MARK}<b>إيهاب عمر</b></a>'

def nav(active):
    cur = ' aria-current="page"'
    links = ''.join(f'<a href="{h}"{cur if k == active else ""}>{t}</a>' for k, h, t in NAV)
    return f'''<header class="gnav">
  <div class="container container--wide gnav__in">
    {logo()}
    <nav class="gnav__links" aria-label="القائمة الرئيسية">{links}</nav>
    <div class="gnav__end">
      {THEME_BTN}
      <a class="gnav__login" href="https://ehabomar.co.il/learn/default/index" target="_blank" rel="noopener">دخول الطلاب</a>
      <a class="btn btn--sm" href="courses.html#trial">ابدأ مجاناً</a>
      <button class="gnav__burger" type="button" aria-label="القائمة" data-menu><span></span></button>
    </div>
  </div>
</header>
<nav class="mnav" aria-label="القائمة">{links}<a class="btn" href="courses.html#trial">ابدأ التجربة المجانية</a></nav>'''

MODE = """<div class="mode" data-mode>
  <span class="mode__label">ماذا تحتاج؟</span>
  <div class="mode__seg" role="radiogroup" aria-label="ماذا تحتاج؟">
    <span class="mode__pill" aria-hidden="true"></span>
    <button type="button" role="radio" data-m="exam"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="4.5" y="2.5" width="11" height="15" rx="2"/><path d="M7.5 7h5M7.5 10h5M7.5 13h3"/></svg>النموذج</button>
    <button type="button" role="radio" data-m="sol"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="7.5"/><path d="M6.8 10.3 9 12.5l4.2-4.6"/></svg>الحل المفصّل</button>
    <button type="button" role="radio" data-m="final"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5.5h8.5M8 10h8.5M8 14.5h8.5"/><path d="M3.5 5.5 4.5 6.5 6 4.5M3.5 10l1 1 1.5-2M3.5 14.5l1 1 1.5-2"/></svg>الإجابات النهائية</button>
  </div>
</div>"""

RIBBON = '<div class="ribbon">جديد: كورس فيزياء أونلاين للصف العاشر. <a href="courses.html">اعرف المزيد<i class="chev-l"></i></a></div>'

def footer():
    return f'''<footer class="footer">
  <div class="container container--wide">
    <p class="footer__note">مجمّع الامتحانات مجاني بالكامل. النماذج الأصلية صادرة عن وزارة التربية والتعليم، والحلول المفصّلة من إعداد طاقم معهد إيهاب عمر.</p>
    <div class="footer__cols">
      <div><h4>المجمّع</h4><ul>
        <li><a href="archive.html?s=bagrut">بجروت الرياضيات</a></li>
        <li><a href="archive.html?s=grade10">رياضيات العاشر</a></li>
        <li><a href="archive.html?s=grade9">رياضيات التاسع</a></li>
        <li><a href="archive.html?s=arabic">بجروت اللغة العربية</a></li>
        <li><a href="materials.html">مواد مساعدة</a></li>
      </ul></div>
      <div><h4>الدورات</h4><ul>
        <li><a href="courses.html">كورسات أونلاين</a></li>
        <li><a href="courses.html#class">دورات وجاهية</a></li>
        <li><a href="courses.html#trial">التجربة المجانية</a></li>
        <li><a href="https://ehabomar.co.il/learn/default/index" target="_blank" rel="noopener">دخول الطلاب</a></li>
      </ul></div>
      <div><h4>المعهد</h4><ul>
        <li><a href="about.html">من نحن</a></li>
        <li><a href="contact.html">تواصل معنا</a></li>
        <li><a href="https://ehabomar.co.il/site/terms" target="_blank" rel="noopener">شروط الانضمام</a></li>
        <li><a href="https://ehabomar.co.il/site/terms" target="_blank" rel="noopener">سياسة الخصوصية</a></li>
      </ul></div>
      <div><h4>تواصل</h4><ul>
        <li><a href="tel:0507403037" dir="ltr">050-740-3037</a></li>
        <li><a href="tel:0537038597" dir="ltr">053-703-8597</a></li>
        <li><a href="mailto:contact@ehabomar.co.il">contact@ehabomar.co.il</a></li>
        <li>باقة الغربية، المدخل الجنوبي</li>
      </ul></div>
    </div>
    <div class="footer__base"><span>© 2026 معهد إيهاب عمر. جميع الحقوق محفوظة.</span><span>تصميم مقترح للموقع — نسخة عرض</span></div>
  </div>
</footer>'''

LIBS = {
    'gsap': '<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js" defer></script>\n<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js" defer></script>',
    'lenis': '<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js" defer></script>',
    'data': '<script src="assets/data/exams.js" defer></script>',
    'topics-data': '<script src="assets/data/topics.js" defer></script>',
}

def scripts(names):
    names = [n.strip() for n in names if n.strip()]
    out = [LIBS['gsap'], LIBS['lenis'], '<script src="assets/js/site.js" defer></script>', '<script src="assets/js/theme.js" defer></script>', '<script src="assets/js/navs.js" defer></script>']
    for n in names:
        out.append(LIBS.get(n) or f'<script src="assets/js/{n}.js" defer></script>')
    return '\n'.join(out)

def render(text):
    text = re.sub(r'\{\{head:([^|}]*)\|([^}]*)\}\}', lambda m: head(m.group(1), m.group(2)), text)
    text = re.sub(r'\{\{nav:([a-z]*)\}\}', lambda m: nav(m.group(1)), text)
    text = text.replace('{{mode}}', MODE).replace('{{ribbon}}', RIBBON).replace('{{footer}}', footer())
    text = re.sub(r'\{\{scripts:([^}]*)\}\}', lambda m: scripts(m.group(1).split(',')), text)
    text = re.sub(r'(src="assets/(?:js|data)/[^"?]+\.js)"', lambda m: m.group(1) + '?v=' + V + '"', text)
    text = text.replace('{{theme-tool}}', THEME_TOOL)
    text = text.replace('{{chev}}', CHEV).replace('{{chev-r}}', CHEV_R).replace('{{mark}}', MARK)
    return text

for path in sorted(glob.glob(os.path.join(SRC, '*.html'))):
    name = os.path.basename(path)
    open(os.path.join(ROOT, name), 'w', encoding='utf-8').write(render(open(path, encoding='utf-8').read()))
    print('built', name)

os.makedirs(os.path.join(ROOT, 'assets/img'), exist_ok=True)
open(os.path.join(ROOT, 'assets/img/favicon.svg'), 'w').write(MARK.replace('currentColor', '#1d1d1f').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))
