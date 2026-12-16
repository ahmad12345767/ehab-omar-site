/* The official formula sheets (نוסחאון) of the Ministry of Education, Arabic edition, new curriculum,
   as the institute publishes them (assets: ehabomar.co.il/site/material/id/3 and id/4).
   Same formulas, same wording, same order as the printed pages; only grouped into topics for the viewer.

   Items:  f(tex, note)          a formula
           L(label, tex, note)   a labelled formula
           grid([...])           short formulas side by side (strings or {m, n})
           table(head, rows)     the sequences table: rows of [label, cell, cell], a cell is tex or {m, n}
           sub(text)             a small heading inside a section
           p(text)               a line of text
           fig(svg)              a small drawing
           { z: true }           the normal-distribution table
   Text may hold inline maths between $…$. */
const R = String.raw;
const f = (m, n) => ({ m, n });
const L = (l, m, n) => ({ l, m, n });
const grid = items => ({ grid: items.map(x => typeof x === 'string' ? { m: x } : x) });
const table = (head, rows) => ({ table: { head, rows } });
const sub = h => ({ h });
const p = t => ({ p: t });
const fig = svg => ({ fig: svg });

const quadratic = L(R`المعادلة التربيعيّة: $(a\neq0)\ \ ax^2+bx+c=0$ — الجذران`, R`x_{1,2}=\dfrac{-b\pm\sqrt{b^2-4ac}}{2a}`);
const sequences = table(['المتوالية الحسابيّة', 'المتوالية الهندسيّة'], [
  ['الدستور التراجعيّ', R`\begin{cases}a_1=a\\a_{n+1}=a_n+d\end{cases}`, R`\begin{cases}a_1=a\\a_{n+1}=a_n\cdot q\end{cases}`],
  ['الحدّ النونيّ (الحدّ العامّ)', R`a_n=a_1+(n-1)d`, R`a_n=a_1\cdot q^{n-1}`],
  ['المجموع', R`S_n=\dfrac{n(a_1+a_n)}{2}`, { m: R`S_n=\dfrac{a_1(q^n-1)}{q-1}`, n: R`$q\neq1$` }],
  ['', R`S_n=\dfrac{n\,[2a_1+(n-1)d]}{2}`, { m: R`S=\dfrac{a_1}{1-q}`, n: 'مجموع متوالية لانهائيّة مجموعها متقارب' }],
]);
const product = L('مشتقّة حاصل ضرب دالّتين', R`[f(x)\cdot g(x)]'=f'(x)\cdot g(x)+f(x)\cdot g'(x)`);
const quotient = L('مشتقّة حاصل قسمة دالّتين', R`\left[\dfrac{f(x)}{g(x)}\right]'=\dfrac{f'(x)\cdot g(x)-f(x)\cdot g'(x)}{[g(x)]^2}`);
const chain = L('مشتقّة الدالّة المركّبة', R`[f(u(x))]'=f'(u)\cdot u'(x)`,
  R`$u'(x)$ هي مشتقّة $u$ حسب $x$ (مشتقّة داخليّة) وَ $f'(u)$ هي مشتقّة $f$ حسب $u$ (مشتقّة خارجيّة)`);
const condP = L('الاحتمال المشروط', R`P(A/B)=\dfrac{P(A\cap B)}{P(B)}`);
const sineLaw = L('قانون السينوس', R`\dfrac{a}{\sin\alpha}=\dfrac{b}{\sin\beta}=\dfrac{c}{\sin\gamma}=2R`, R`$R$ – نصف قطر الدائرة التي تحصر المثلّث`);
const triArea = L('مساحة المثلّث', R`S=\tfrac{1}{2}\cdot b\cdot c\cdot\sin\alpha`, R`$\alpha$ هي الزاوية المحصورة بين الضلعين $b$ وَ $c$`);
const circleArea = L('مساحة الدائرة', R`S=\pi\cdot R^2`);
const circlePer = L('محيط الدائرة', R`P=2\pi\cdot R`, R`$R$ – نصف القطر`);
const tReal = R`$t$ حقيقيّ`, tReal1 = R`$t\neq-1$، $t$ حقيقيّ`;

export const FIVE = {
  key: 'five', name: 'خمس وحدات', title: 'لائحة قوانين في الرياضيّات · 5 وحدات تعليميّة',
  pdf: 'https://ehabomar.co.il/uploads/uploads/2c5870a65a610b0ecf4b4fbfc68250c6.pdf',
  sections: [
    { id: 'algebra', chip: 'الجبر', t: 'الجبر', items: [
      grid([R`(a\pm b)^2=a^2\pm2ab+b^2`, R`a^2-b^2=(a-b)(a+b)`, R`(a\pm b)^3=a^3\pm3a^2b+3ab^2\pm b^3`, R`a^3\pm b^3=(a\pm b)(a^2\mp ab+b^2)`]),
      quadratic,
    ] },
    { id: 'seq', chip: 'المتواليات', t: 'المتواليات', items: [sequences] },
    { id: 'powers', chip: 'القوى', t: 'القوى', note: R`$(b\neq0\,,\ a\neq0)$`, items: [
      grid([R`a^x\cdot a^y=a^{x+y}`, R`\dfrac{a^x}{a^y}=a^{x-y}`, R`(a^x)^y=a^{x\cdot y}`, R`\left(\dfrac{a}{b}\right)^x=\dfrac{a^x}{b^x}`,
        R`a^{-x}=\dfrac{1}{a^x}`, R`a^{\frac{m}{n}}=\sqrt[n]{a^m}\,,\ a>0`, R`(a\cdot b)^x=a^x\cdot b^x`]),
    ] },
    { id: 'logs', chip: 'اللوغريثمات', t: 'اللوغريثمات', note: 'حسب اضطرارات مجال التعريف', items: [
      grid([R`\log_a(x^b)=b\cdot\log_a x`, R`a^{\log_a x}=x`, R`\log_a(a^b)=b`, R`\log_c x=\dfrac{\log_a x}{\log_a c}`,
        R`\log_a x-\log_a y=\log_a\!\left(\dfrac{x}{y}\right)`, R`\log_a x+\log_a y=\log_a(x\cdot y)`]),
    ] },
    { id: 'growth', chip: 'التزايد والتضاؤل', t: 'التزايد والتضاؤل', items: [
      L(R`الكمّيّة بعد $t$ وحدات زمن`, R`f(t)=f(0)\cdot q^t`, R`عندما $q$ هو مُعامل التزايد/التضاؤل لوحدة زمن $t$`),
    ] },
    { id: 'prob', chip: 'الاحتمال', t: 'الاحتمال', items: [
      condP,
      L(R`قانون برنولي – الاحتمال لـ $k$ نجاحات من $n$ محاولات في التوزيع البينوميّ عندما الاحتمال للنجاح هو $p$`, R`P_n(k)=\binom{n}{k}p^k\cdot(1-p)^{n-k}`),
      f(R`\binom{n}{k}=\dfrac{n!}{k!\,(n-k)!}`),
    ] },
    { id: 'trig', chip: 'المثلّثات والهندسة', t: 'حساب المثلّثات والهندسة', items: [
      sub('المتطابقات'),
      grid([R`\sin(-\alpha)=-\sin\alpha`, R`\cos(-\alpha)=\cos\alpha`, R`\sin(\pi-\alpha)=\sin\alpha`, R`\cos(\pi-\alpha)=-\cos\alpha`,
        R`\sin\!\left(\tfrac{\pi}{2}-\alpha\right)=\cos\alpha`, R`\cos\!\left(\tfrac{\pi}{2}-\alpha\right)=\sin\alpha`,
        R`\cos2\alpha=\cos^2\alpha-\sin^2\alpha=2\cos^2\alpha-1=1-2\sin^2\alpha`, R`\sin2\alpha=2\sin\alpha\cdot\cos\alpha`,
        R`\cos(\alpha\pm\beta)=\cos\alpha\cdot\cos\beta\mp\sin\alpha\cdot\sin\beta`, R`\sin(\alpha\pm\beta)=\sin\alpha\cdot\cos\beta\pm\cos\alpha\cdot\sin\beta`,
        R`\sin\alpha-\sin\beta=2\sin\dfrac{\alpha-\beta}{2}\cdot\cos\dfrac{\alpha+\beta}{2}`, R`\sin\alpha+\sin\beta=2\sin\dfrac{\alpha+\beta}{2}\cdot\cos\dfrac{\alpha-\beta}{2}`,
        R`\cos\alpha-\cos\beta=-2\sin\dfrac{\alpha+\beta}{2}\cdot\sin\dfrac{\alpha-\beta}{2}`, R`\cos\alpha+\cos\beta=2\cos\dfrac{\alpha+\beta}{2}\cdot\cos\dfrac{\alpha-\beta}{2}`]),
      sineLaw,
      L('قانون الكوسينوس', R`c^2=a^2+b^2-2a\cdot b\cdot\cos\gamma`, R`$\gamma$ هي الزاوية المحصورة بين الضلعين $a$ وَ $b$`),
      triArea,
      f(R`S=\dfrac{a^2\cdot\sin\beta\cdot\sin\gamma}{2\cdot\sin(\beta+\gamma)}`, R`$\beta$ وَ $\gamma$ الزاويتان المجاورتان للضلع $a$`),
      circleArea, circlePer,
      L(R`طول قوس $\alpha$ راديانات`, R`\ell=\alpha\cdot R`),
      L(R`مساحة قطاع $\alpha$ راديانات`, R`S=\tfrac{1}{2}\alpha\cdot R^2`, R`$R$ – نصف القطر`),
    ] },
    { id: 'diff', chip: 'المشتقّات', t: 'المشتقّات', items: [
      grid([{ m: R`(x^t)'=t\cdot x^{t-1}`, n: tReal }, R`(\sqrt{x})'=\dfrac{1}{2\sqrt{x}}`, R`\left(\dfrac{1}{x}\right)'=-\dfrac{1}{x^2}`,
        R`(\tan x)'=\dfrac{1}{\cos^2x}`, R`(\cos x)'=-\sin x`, R`(\sin x)'=\cos x`, R`(a^x)'=a^x\cdot\ln a`, R`(\log_a x)'=\dfrac{1}{x\cdot\ln a}`]),
      product, quotient, chain,
    ] },
    { id: 'int', chip: 'التكاملات', t: 'التكاملات', items: [
      grid([{ m: R`\int x^t\,dx=\dfrac{x^{t+1}}{t+1}+C`, n: tReal1 }, R`\int\cos x\,dx=\sin x+C`, R`\int\sin x\,dx=-\cos x+C`, R`\int\dfrac{1}{\cos^2x}\,dx=\tan x+C`,
        R`\int\dfrac{1}{\sqrt{x}}\,dx=2\sqrt{x}+C`, R`\int e^x\,dx=e^x+C`, R`\int a^x\,dx=\dfrac{a^x}{\ln a}+C`, R`\int\dfrac{1}{x}\,dx=\ln|x|+C`]),
      L(R`إذا كانت $F(x)$ هي الدالّة الأصليّة للدالّة $f(x)$، عندها`, R`\int f(mx+b)\,dx=\dfrac{1}{m}F(mx+b)+C`, R`$m\neq0$`),
      f(R`\int f[u(x)]\cdot u'(x)\,dx=F[u(x)]+C`),
    ] },
    { id: 'analytic', chip: 'الهندسة التحليليّة', t: 'الهندسة التحليليّة', items: [
      sub('الخطّ المستقيم'),
      L(R`المَيل $m$ لمستقيم يمرّ عبر النقطتين $(x_1,y_1)$ وَ $(x_2,y_2)$`, R`m=\dfrac{y_2-y_1}{x_2-x_1}`, R`$x_1\neq x_2$`),
      L(R`معادلة مستقيم مَيله $m$، ويمرّ عبر النقطة $(x_1,y_1)$`, R`y-y_1=m(x-x_1)`),
      L(R`إحداثيّات النقطة $C$ التي تقسم (بتقسيم داخليّ) القطعة التي طرفاها هما $A(x_1,y_1)$، $B(x_2,y_2)$ بنسبة $\dfrac{AC}{BC}=\dfrac{k}{\ell}$`, R`\left(\dfrac{\ell x_1+kx_2}{k+\ell}\,,\ \dfrac{\ell y_1+ky_2}{k+\ell}\right)`),
      L(R`المستقيمان اللذان مَيلاهما $m_1$، $m_2$ يتعامدان إذا وفقط إذا`, R`m_1\cdot m_2=-1`),
      L(R`البُعد $d$ بين النقطتين $A(x_1,y_1)$ وَ $B(x_2,y_2)$`, R`d=\sqrt{(x_1-x_2)^2+(y_1-y_2)^2}`),
      L(R`البُعد $d$ بين النقطة $(x_0,y_0)$ والمستقيم $Ax+By+C=0$`, R`d=\dfrac{|Ax_0+By_0+C|}{\sqrt{A^2+B^2}}`),
      L(R`البُعد $d$ بين المستقيمين المتوازيين $Ax+By+C_1=0$ وَ $Ax+By+C_2=0$`, R`d=\dfrac{|C_1-C_2|}{\sqrt{A^2+B^2}}`),
      sub('الدائرة'),
      L(R`معادلة المماسّ للدائرة $(x-a)^2+(y-b)^2=R^2$ في النقطة $(x_0,y_0)$ التي على محيط الدائرة`, R`(x_0-a)\cdot(x-a)+(y_0-b)\cdot(y-b)=R^2`),
      sub('القطع المكافئ'),
      L(R`معادلة المماسّ للقطع المكافئ $y^2=2px$ في النقطة $(x_0,y_0)$ التي على القطع المكافئ`, R`y\cdot y_0=p(x+x_0)`),
      L(R`دليل القطع المكافئ الذي معادلته $y^2=2px$`, R`x=-\dfrac{p}{2}`),
      L(R`بؤرة القطع المكافئ الذي معادلته $y^2=2px$`, R`F\!\left(\dfrac{p}{2}\,,0\right)`),
      sub('القطع الناقص والقطع الزائد'),
      L('القطع الناقص', R`\dfrac{x^2}{a^2}+\dfrac{y^2}{b^2}=1`, R`بُعد البؤرة عن نقطة أصل المحاور: $c=\sqrt{a^2-b^2}$`),
      L('القطع الزائد', R`\dfrac{x^2}{a^2}-\dfrac{y^2}{b^2}=1`, R`بُعد البؤرة عن نقطة أصل المحاور: $c=\sqrt{a^2+b^2}$`),
      L('معادلات خطوط تقارب القطع الزائد', R`y=\pm\dfrac{b}{a}x`),
    ] },
    { id: 'complex', chip: 'الأعداد المركّبة', t: 'الأعداد المركّبة', items: [
      L(R`حاصل الضرب بالتمثيل القطبيّ للعددين المركّبين $z_1=r_1(\cos\theta_1+i\sin\theta_1)$ وَ $z_2=r_2(\cos\theta_2+i\sin\theta_2)$`, R`z_1\cdot z_2=r_1\cdot r_2\,[\cos(\theta_1+\theta_2)+i\sin(\theta_1+\theta_2)]`),
      L('قانون دي مواڤر', R`[R(\cos\varphi+i\sin\varphi)]^n=R^n(\cos n\varphi+i\sin n\varphi)`),
      L(R`حلول المعادلة $z^n=R(\cos\varphi+i\sin\varphi)$`, R`z_k=\sqrt[n]{R}\left[\cos\!\left(\dfrac{\varphi}{n}+\dfrac{2k\pi}{n}\right)+i\sin\!\left(\dfrac{\varphi}{n}+\dfrac{2k\pi}{n}\right)\right]`, R`$k=0,1,2,\dots,n-1$`),
    ] },
    { id: 'solids', chip: 'الأجسام في الفراغ', t: 'الأجسام في الفراغ', items: [
      L('المنشور والأسطوانة: الحجم', R`V=B\cdot h`, R`$B$ – مساحة القاعدة، $h$ – ارتفاع الجسم`),
      L('الهرم والمخروط: الحجم', R`V=\dfrac{B\cdot h}{3}`, R`$B$ – مساحة القاعدة، $h$ – ارتفاع الجسم`),
      L('المخروط القائم: مساحة الغلاف', R`M=\pi R\ell`, R`$R$ – نصف قطر الدائرة، $\ell$ – الخطّ الراسم`),
      L('الكرة: الحجم', R`V=\tfrac{4}{3}\pi R^3`, R`$R$ – نصف قطر الكرة`),
      L('الكرة: مساحة السطح الخارجيّ', R`M=4\pi R^2`, R`$R$ – نصف قطر الكرة`),
    ] },
    { id: 'vectors', chip: 'المتّجهات', t: 'المتّجهات', items: [
      L(R`طول المتّجه $\underline{u}=(u_1,u_2,u_3)$`, R`|\underline{u}|=\sqrt{\underline{u}\cdot\underline{u}}=\sqrt{u_1^2+u_2^2+u_3^2}`),
      L(R`حاصل الضرب السكالاريّ لمتّجهين $\underline{u}=(u_1,u_2,u_3)$ وَ $\underline{v}=(v_1,v_2,v_3)$`, R`\underline{u}\cdot\underline{v}=u_1\cdot v_1+u_2\cdot v_2+u_3\cdot v_3`),
      L(R`حاصل الضرب السكالاريّ عندما $\alpha$ هي الزاوية بين المتّجهين $\underline{u}$ وَ $\underline{v}$`, R`\underline{u}\cdot\underline{v}=|\underline{u}|\cdot|\underline{v}|\cdot\cos\alpha`),
      L(R`بُعد النقطة $P(x_1,y_1,z_1)$ عن المستوى $ax+by+cz+d=0$`, R`\dfrac{|a\cdot x_1+b\cdot y_1+c\cdot z_1+d|}{\sqrt{a^2+b^2+c^2}}`),
      L(R`البُعد بين المستويين المتوازيين $ax+by+cz+d_1=0$ وَ $ax+by+cz+d_2=0$`, R`\dfrac{|d_1-d_2|}{\sqrt{a^2+b^2+c^2}}`),
      L(R`الزاوية $\beta$ بين المستقيم $\underline{x}=\underline{v}+t\cdot\underline{u}$ والمستوى $ax+by+cz+d=0$ عندما $\underline{n}=(a,b,c)$`, R`\sin\beta=\dfrac{|\underline{n}\cdot\underline{u}|}{|\underline{n}|\cdot|\underline{u}|}`),
      L(R`الزاوية $\alpha$ بين المستويين $a_1x+b_1y+c_1z+d_1=0$ عندما $\underline{n_1}=(a_1,b_1,c_1)$، وَ $a_2x+b_2y+c_2z+d_2=0$ عندما $\underline{n_2}=(a_2,b_2,c_2)$`, R`\cos\alpha=\dfrac{|\underline{n_1}\cdot\underline{n_2}|}{|\underline{n_1}|\cdot|\underline{n_2}|}`),
    ] },
  ],
};

const rightTriangle = `<svg viewBox="0 0 220 104" role="img" aria-label="مثلّث قائم الزاوية: الوتر c، الضلع القائم a، الضلع القائم b، والزاوية α">
  <path d="M40 16 L40 86 L190 86 Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M40 76 h10 v10" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M164 86 A26 26 0 0 0 166.5 75" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <text x="152" y="80" class="i">α</text>
  <text x="118" y="42" class="i">c</text><text x="128" y="44">الوتر</text>
  <text x="30" y="55" class="i" text-anchor="end">a</text><text x="30" y="70" text-anchor="end">الضلع القائم</text>
  <text x="115" y="100" class="i" text-anchor="middle">b</text><text x="150" y="100">الضلع القائم</text>
</svg>`;

export const FOUR = {
  key: 'four', name: 'أربع وحدات', title: 'لائحة قوانين في الرياضيّات · 4 وحدات تعليميّة',
  pdf: 'https://ehabomar.co.il/uploads/uploads/c4215fe0f10f6f4d77c87519791dc5e6.pdf',
  sections: [
    { id: 'algebra', chip: 'الجبر', t: 'الجبر', items: [
      grid([R`(a\pm b)^2=a^2\pm2ab+b^2`, R`a^2-b^2=(a-b)(a+b)`]),
      quadratic,
    ] },
    { id: 'seq', chip: 'المتواليات', t: 'المتواليات', items: [sequences] },
    { id: 'powers', chip: 'القوى', t: 'القوى', note: R`$(b\neq0\,,\ a\neq0)$`, items: [
      grid([R`a^x\cdot a^y=a^{x+y}`, R`\dfrac{a^x}{a^y}=a^{x-y}`, R`(a^x)^y=a^{x\cdot y}`, R`(a\cdot b)^x=a^x\cdot b^x`, R`\left(\dfrac{a}{b}\right)^x=\dfrac{a^x}{b^x}`, R`a^{-x}=\dfrac{1}{a^x}`]),
    ] },
    { id: 'growth', chip: 'التزايد والتضاؤل', t: 'التزايد والتضاؤل', items: [
      L(R`الكمّيّة بعد $t$ وحدات زمن`, R`f(t)=f(0)\cdot q^t`, R`عندما $q$ هو مُعامل التزايد / التضاؤل في وحدة زمن $t$`),
      f(R`q=1\pm\dfrac{p}{100}`, R`$p$ – النسبة المئويّة للتزايد / للتضاؤل في وحدة زمن`),
    ] },
    { id: 'logs', chip: 'اللوغريثمات', t: 'اللوغريثمات', note: 'حسب اضطرارات مجال التعريف', items: [
      grid([R`a^{\log_a x}=x`, R`\log_a(a^b)=b`, { m: R`\log_a x=b`, n: R`تُكافئ $a^b=x$` },
        R`\log_a x-\log_a y=\log_a\!\left(\dfrac{x}{y}\right)`, R`\log_a x+\log_a y=\log_a(x\cdot y)`, R`\log_a(x^b)=b\cdot\log_a x`]),
    ] },
    { id: 'analytic', chip: 'الهندسة التحليليّة', t: 'الهندسة: المستقيم والدائرة', items: [
      L(R`المَيل $m$ لمستقيم يمرّ عبر النقطتين $(x_1,y_1)$ وَ $(x_2,y_2)$، ولا يعامد المحور $x$`, R`m=\dfrac{y_2-y_1}{x_2-x_1}`),
      L(R`معادلة مستقيم مَيله $m$، ويمرّ عبر النقطة $(x_1,y_1)$`, R`y-y_1=m(x-x_1)`),
      L(R`إحداثيّاتُ نقطةِ المنتصف $M(x_M,y_M)$ لقطعةٍ طرفاها هما $A(x_1,y_1)$ وَ $B(x_2,y_2)$`, R`x_M=\dfrac{x_1+x_2}{2}\ ,\ \ y_M=\dfrac{y_1+y_2}{2}`),
      L(R`البُعد $d$ بين النقطتين $A(x_1,y_1)$ وَ $B(x_2,y_2)$`, R`d=\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}`),
      L(R`المستقيمان اللذان مَيلاهما $m_1$ وَ $m_2$ يتعامدان إذا وفقط إذا`, R`m_1\cdot m_2=-1`),
      L(R`معادلة الدائرة التي مركزها $(a,b)$ ونصف قطرها $R$`, R`(x-a)^2+(y-b)^2=R^2`),
      L(R`الزاوية الحادّة $\alpha$ التي بين مستقيم من الصيغة $y=mx+b$ والمحور $x$`, R`\tan\alpha=|m|`),
    ] },
    { id: 'trig', chip: 'المثلّثات', t: 'الدوالّ المثلّثيّة والمتطابقات', items: [
      L('الدوالّ المثلّثيّة في المثلّث القائم الزاوية', R`\sin\alpha=\dfrac{a}{c}\ ,\ \ \cos\alpha=\dfrac{b}{c}\ ,\ \ \tan\alpha=\dfrac{a}{b}`),
      fig(rightTriangle),
      L('نظريّة فيثاغورس', R`a^2+b^2=c^2`),
      sub('متطابقات مثلّثيّة'),
      grid([R`\sin(90^\circ-\alpha)=\cos\alpha`, R`\cos(90^\circ-\alpha)=\sin\alpha`, R`\sin(180^\circ-\alpha)=\sin\alpha`, R`\cos(180^\circ-\alpha)=-\cos\alpha`]),
      sineLaw,
    ] },
    { id: 'shapes', chip: 'المساحات والحجوم', t: 'أشكال في المستوى وأجسام في الفراغ', items: [
      sub('أشكال في المستوى'),
      triArea,
      L('مساحة متوازي الأضلاع', R`S=a\cdot h`, R`$h$ – الارتفاع على الضلع $a$`),
      L('مساحة شبه المنحرف', R`S=\dfrac{(a+b)\cdot h}{2}`, R`$a,b$ – قاعدتا شبه المنحرف، $h$ – الارتفاع`),
      circleArea, circlePer,
      sub('الأجسام في الفراغ'),
      L('حجم المنشور', R`V=B\cdot h`),
      L('حجم الهرم', R`V=\dfrac{B\cdot h}{3}`, R`$B$ – مساحة القاعدة، $h$ – ارتفاع الجسم`),
    ] },
    { id: 'vectors', chip: 'المتّجهات', t: 'المتّجهات', items: [
      p(R`في حالة معطى فيها المتّجهان $\underline{u}=(u_1,u_2,u_3)$ وَ $\underline{v}=(v_1,v_2,v_3)$:`),
      L('طول المتّجه', R`|\underline{u}|=\sqrt{\underline{u}\cdot\underline{u}}`),
      f(R`|\underline{u}|=\sqrt{(u_1)^2+(u_2)^2+(u_3)^2}`),
      L('حاصل الضرب السكالاريّ', R`\underline{u}\cdot\underline{v}=u_1\cdot v_1+u_2\cdot v_2+u_3\cdot v_3`),
      f(R`\underline{u}\cdot\underline{v}=|\underline{u}|\cdot|\underline{v}|\cdot\cos\alpha`, R`$\alpha$ هي الزاوية بين المتّجهين $\underline{u}\,,\underline{v}$`),
      L(R`الزاوية $\alpha$ بين المتّجهين $\underline{u}\,,\underline{v}$`, R`\cos\alpha=\dfrac{\underline{u}\cdot\underline{v}}{|\underline{u}|\cdot|\underline{v}|}`),
    ] },
    { id: 'diff', chip: 'المشتقّات', t: 'المشتقّات', items: [
      grid([{ m: R`(x^t)'=t\cdot x^{t-1}`, n: tReal }, R`\left(\dfrac{a}{x}\right)'=-\dfrac{a}{x^2}`, R`(\sqrt{x})'=\dfrac{1}{2\sqrt{x}}`, R`(e^x)'=e^x`, R`(\ln x)'=\dfrac{1}{x}`,
        { m: R`[(f(x))^t]'=t\cdot[f(x)]^{t-1}\cdot f'(x)`, n: tReal }, R`\left[\dfrac{1}{f(x)}\right]'=-\dfrac{f'(x)}{[f(x)]^2}`, R`[\sqrt{f(x)}]'=\dfrac{f'(x)}{2\sqrt{f(x)}}`,
        R`[e^{f(x)}]'=e^{f(x)}\cdot f'(x)`, R`[\ln(f(x))]'=\dfrac{f'(x)}{f(x)}`]),
      product, quotient, chain,
    ] },
    { id: 'int', chip: 'التكاملات', t: 'التكاملات', note: R`$(m\neq0)$`, items: [
      grid([{ m: R`\int x^t\,dx=\dfrac{x^{t+1}}{t+1}+C`, n: tReal1 }, { m: R`\int(mx+b)^t\,dx=\dfrac{(mx+b)^{t+1}}{m\cdot(t+1)}+C`, n: tReal1 },
        R`\int\dfrac{a}{x^2}\,dx=-\dfrac{a}{x}+C`, R`\int\dfrac{a}{(mx+b)^2}\,dx=\dfrac{-a}{m\cdot(mx+b)}+C`,
        R`\int e^x\,dx=e^x+C`, R`\int e^{mx+b}\,dx=\dfrac{e^{mx+b}}{m}+C`,
        R`\int\dfrac{1}{x}\,dx=\ln|x|+C`, R`\int\dfrac{1}{mx+b}\,dx=\dfrac{\ln|mx+b|}{m}+C`]),
    ] },
    { id: 'prob', chip: 'الاحتمال', t: 'الاحتمال', items: [
      condP,
      L(R`احتمال $A$ وأيضًا $B$ عندما $A$ وَ $B$ هما حدثان مستقلّان`, R`P(A\cap B)=P(A)\cdot P(B)`),
    ] },
    { id: 'stats', chip: 'الإحصاء', t: 'الإحصاء', items: [
      p(R`$f_1,f_2,\dots,f_n$ هي تكرارات $x_1,x_2,\dots,x_n$ بالتلاؤم، وَ $N=f_1+f_2+\dots+f_n$.`),
      L('المعدّل', R`\bar{x}=\dfrac{x_1f_1+x_2f_2+\dots+x_nf_n}{N}`),
      L('الانحراف المعياريّ', R`S=\sqrt{\dfrac{(x_1-\bar{x})^2\cdot f_1+(x_2-\bar{x})^2\cdot f_2+\dots+(x_n-\bar{x})^2\cdot f_n}{N}}`),
      L(R`مُعامل التناسب $r$`, R`r=\dfrac{1}{N\cdot S_x\cdot S_y}\big[(x_1-\bar{x})(y_1-\bar{y})+\dots+(x_N-\bar{x})(y_N-\bar{y})\big]`),
      f(R`r=\dfrac{1}{N}\big[(z_x)_1(z_y)_1+\dots+(z_x)_N(z_y)_N\big]`),
      L(R`المَيل $m$ لمستقيم الانحدار`, R`m=r\cdot\dfrac{S_y}{S_x}`),
      L('معادلة مستقيم الانحدار', R`y-\bar{y}=m(x-\bar{x})`),
      L('الدرجة المعياريّة', R`z=\dfrac{x-\bar{x}}{S}`),
    ] },
    { id: 'normal', chip: 'التوزيع الطبيعيّ', t: 'التوزيع الطبيعيّ', items: [
      grid([R`P(z_1<z<z_2)=P(z<z_2)-P(z<z_1)`, R`P(z>z_x)=1-P(z<z_x)`, R`P(z>z_x)=P(z<-z_x)`]),
      { z: true },
    ] },
  ],
};
