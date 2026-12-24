# 从开源字体 Noto Sans SC 里取出用到的字：一份给网页用（woff2 子集），一份给 3D 用（轮廓折线）
import re, sys, json, glob, os, subprocess
from html.parser import HTMLParser
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else root + '/node_modules/@fontsource'
html = open(root + '/index.html', encoding='utf8').read()
js = ''.join(open(f, encoding='utf8').read() for f in glob.glob(root + '/src/**/*.js', recursive=True))
BOLD = {'b', 'button'}
HEAD = {'h1', 'h2', 'h3'}
class P(HTMLParser):
    def __init__(s): super().__init__(); s.st = []; s.r = set(); s.b = set(); s.d = set()
    def handle_starttag(s, t, a):
        if t not in ('meta', 'link', 'input', 'br', 'hr'): s.st.append(t)
    def handle_endtag(s, t):
        while s.st and s.st.pop() != t: pass
    def handle_data(s, d):
        if s.st and s.st[-1] in ('script', 'title', 'style'): return
        (s.d if HEAD & set(s.st) else s.b if BOLD & set(s.st) else s.r).update(d)
p = P(); p.feed(html)
# 立体世界里额外会用到的字
EXTRA, EB, ER = (open(f'{root}/tools/extra{k}.txt', encoding='utf8').read() for k in ('', '-b', '-r'))
clean = lambda x: {c for c in x if c > ' '}
r3 = clean(p.r) | clean(ER); b3 = clean(p.b) | clean(EB); d3 = clean(p.d) | clean(EXTRA)
web = ''.join(sorted(clean(html) | {c for c in js if ord(c) > 0x2000} | set(map(chr, range(32, 127))) | r3 | b3 | d3))
def flat(q0, q1, q2, tol):
    dx = q0[0] - 2 * q1[0] + q2[0]; dy = q0[1] - 2 * q1[1] + q2[1]
    n = max(1, int(((dx * dx + dy * dy) ** 0.5 / (4 * tol)) ** 0.5 + 0.999))
    for i in range(1, n + 1):
        t = i / n; u = 1 - t
        yield (u * u * q0[0] + 2 * u * t * q1[0] + t * t * q2[0], u * u * q0[1] + 2 * u * t * q1[1] + t * t * q2[1])
def outline(font, ch, tol):
    gs = font.getGlyphSet(); name = font.getBestCmap().get(ord(ch))
    if not name: return None
    pen = DecomposingRecordingPen(gs); gs[name].draw(pen); out = []; cur = []; em = font['head'].unitsPerEm
    for op, a in pen.value:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op == 'qCurveTo':
            pts = list(a)
            if pts[-1] is None:
                pts = pts[:-1]; st = ((pts[-1][0] + pts[0][0]) / 2, (pts[-1][1] + pts[0][1]) / 2); cur = [st]; pts.append(st)
            for i in range(len(pts) - 1):
                c = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((c[0] + pts[i + 1][0]) / 2, (c[1] + pts[i + 1][1]) / 2)
                cur.extend(flat(cur[-1], c, e, tol))
        elif op == 'curveTo': raise SystemExit('cubic outline not expected')
        elif op in ('closePath', 'endPath'):
            q = []
            for x in cur:
                x = (round(x[0] * 1000 / em), round(x[1] * 1000 / em))
                if not q or q[-1] != x: q.append(x)
            if len(q) > 1 and q[0] == q[-1]: q.pop()
            # 去掉共线点
            k = [q[i] for i in range(len(q)) if (q[i][0] - q[i - 1][0]) * (q[(i + 1) % len(q)][1] - q[i][1]) != (q[i][1] - q[i - 1][1]) * (q[(i + 1) % len(q)][0] - q[i][0])]
            if len(k) > 2: out.append([v for x in k for v in x])
            cur = []
    return [round(font['hmtx'][name][0] * 1000 / em), out]
def job(a):
    w, chars, tol = a
    key = web + '|' + ''.join(chars); kf = f'{root}/tools/.cache-{w}.json'; out = f'{root}/public/fonts/p{w[0]}.woff2'
    if os.path.exists(kf) and os.path.exists(out):
        c = json.load(open(kf, encoding='utf8'))
        if c['key'] == key: return w, c['d'], c['m'], 'cached'
    f = f'{src}/zcool-kuaile/files/zcool-kuaile-chinese-simplified-400-normal.woff2' if w == 'd' else f'{src}/noto-sans-sc/files/noto-sans-sc-chinese-simplified-{w}-normal.woff2'
    font = TTFont(f); d = {}; miss = ''
    for c in chars:
        o = outline(font, c, tol)
        if o is None: miss += c
        else: d[c] = o
    h = font['hhea']; em = font['head'].unitsPerEm; m = [h.ascent / em, -h.descent / em]
    subprocess.check_call([sys.executable, '-m', 'fontTools.subset', f, '--text=' + web, '--flavor=woff2', f'--output-file={out}', '--layout-features='])
    json.dump({'key': key, 'd': d, 'm': m}, open(kf, 'w', encoding='utf8'), ensure_ascii=False)
    return w, d, m, f'{len(d)} glyphs, font {os.path.getsize(out)}, missing ' + miss.encode('unicode_escape').decode()
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    data = {}
    with ProcessPoolExecutor(3) as ex:
        for w, d, m, info in ex.map(job, [('400', sorted(r3), 6), ('700', sorted(b3), 5), ('d', sorted(d3), 3)]): data[w] = d; data['m' + w] = m; print(w, info)
    json.dump(data, open(root + '/src/glyphs.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('json', os.path.getsize(root + '/src/glyphs.json'))
