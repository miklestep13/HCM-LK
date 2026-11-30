"""Один HTML только с карьерными треками.

Берет сборку dist/hcm-ui/browser и оставляет оболочку (шапка, меню) и страницы треков.
Остальные разделы в файл не кладутся: в меню они есть, открывается короткая заглушка.
"""
import base64, mimetypes, os, re, sys

SRC, DST = sys.argv[1], sys.argv[2]
KEEP = {'career', 'careers', 'careerhr', 'packempty'}

def b64(data: bytes) -> str:
    return base64.b64encode(data).decode()

def mime(path: str) -> str:
    ext = path.rsplit('.', 1)[-1].lower()
    return {'webp': 'image/webp', 'woff2': 'font/woff2', 'woff': 'font/woff', 'svg': 'image/svg+xml',
            'ico': 'image/x-icon', 'png': 'image/png', 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'gif': 'image/gif'}.get(ext) or mimetypes.guess_type(path)[0] or 'application/octet-stream'

cache = {}
def data_uri(rel):
    rel = rel.split('?')[0].split('#')[0]
    p = os.path.join(SRC, rel)
    if not os.path.isfile(p):
        return None
    if rel not in cache:
        cache[rel] = 'data:%s;base64,%s' % (mime(rel), b64(open(p, 'rb').read()))
    return cache[rel]

ASSET_RE = re.compile(r'(?<![\w/.-])((?:assets|media)/[A-Za-z0-9_\-./]+\.(?:webp|png|jpe?g|svg|gif|woff2?|ico))')

def inline_assets(text: str) -> str:
    def rep(m):
        u = data_uri(m.group(1))
        return u if u else m.group(0)
    return ASSET_RE.sub(rep, text)

def css_urls(css: str) -> str:
    def rep(m):
        u = m.group(2).strip()
        if u.startswith(('data:', 'http', '#')):
            return m.group(0)
        d = data_uri(u.lstrip('./'))
        return 'url("%s")' % d if d else m.group(0)
    return re.sub(r'url\((["\'])([^)\'"]+)\1\)', rep, css)

CHUNK_RE = re.compile(r'(["\'])\./(chunk-[A-Z0-9]+\.js)\1')
REF_RE = re.compile(r'\./(chunk-[A-Z0-9]+\.js)')
STATIC_RE = re.compile(r'(?:from|import)"\./(chunk-[A-Z0-9]+\.js)"')
ROUTE_RE = re.compile(r'path:"([^"]+)"[\s\S]{0,500}?import\("\./(chunk-[A-Z0-9]+\.js)"\)')

def fix_js(js: str) -> str:
    js = CHUNK_RE.sub(r'\1\2\1', js)
    js = js.replace('"legacy/index.html?embed=1&ng="', '"about:blank#embed=1&ng="')
    js = js.replace("'legacy/index.html?embed=1&ng='", '"about:blank#embed=1&ng="')
    return inline_assets(js)

files = {f: open(os.path.join(SRC, f), encoding='utf-8').read() for f in os.listdir(SRC) if f.endswith('.js')}
main = next(f for f in files if re.match(r'main-[A-Z0-9]+\.js$', f))
css_file = next(f for f in os.listdir(SRC) if re.match(r'styles-[A-Z0-9]+\.css$', f))
main_text = files[main]
seeds = {chunk for path, chunk in ROUTE_RE.findall(main_text) if path in KEEP}
missing = KEEP - {path for path, _ in ROUTE_RE.findall(main_text)}
if missing:
    raise SystemExit('в сборке нет маршрутов: ' + ', '.join(sorted(missing)))

include = set()
stack = list(set(STATIC_RE.findall(main_text)) | seeds)
while stack:
    name = stack.pop()
    if name in include or name not in files:
        continue
    include.add(name)
    for ref in REF_RE.findall(files[name]):
        if ref not in include:
            stack.append(ref)

imap = {c: 'data:text/javascript;base64,' + b64(fix_js(files[c]).encode()) for c in sorted(include)}
main_js = fix_js(main_text)
css = css_urls(open(os.path.join(SRC, css_file), encoding='utf-8').read())

html = open(os.path.join(SRC, 'index.html'), encoding='utf-8').read()
html = re.sub(r'<link rel="modulepreload"[^>]*>\s*', '', html)
html = re.sub(r'<base href="[^"]*">\s*', '', html)
html = re.sub(r'<link rel="stylesheet"[^>]*>\s*', '', html)
html = re.sub(r'<noscript>.*?</noscript>\s*', '', html, flags=re.S)
html = re.sub(r'<script src="main-[A-Z0-9]+\.js" type="module"></script>', '', html)
fav = data_uri('favicon.ico')
html = html.replace('href="favicon.ico"', 'href="%s"' % fav if fav else 'href="data:,"')
html = css_urls(html)

import json
boot = (
    '<script>(function(){if(!/[?&]export=career\\b/.test(location.href)){var hash=location.hash;'
    'if(!hash||hash==="#"||hash==="#/"||hash==="#/home")hash="#/career";'
    'hash+=hash.indexOf("?")<0?"?export=career":"&export=career";'
    'location.replace(location.pathname+location.search+hash);}})();'
    'window.__legacySrc=function(){return "about:blank";};</script>\n'
)
head_add = (
    '<style>%s</style>\n' % css.replace('</style', '<\\/style') +
    '<script type="importmap">%s</script>\n' % json.dumps({'imports': imap}) +
    boot
)
body_add = '<script type="module">%s</script>\n' % main_js.replace('</script', '<\\/script')
html = html.replace('</head>', head_add + '</head>', 1).replace('</body>', body_add + '</body>', 1)
html = html.replace('<title>Q.HCM</title>', '<title>Карьерный трек · Q.HCM</title>', 1)

open(DST, 'w', encoding='utf-8').write(html)
js_bytes = sum(len(files[c].encode()) for c in include) + len(main_text.encode())
print('chunks', len(include), 'of', len(files) - 1, 'js MB', round(js_bytes / 1e6, 2),
      'assets', len(cache), 'file MB', round(len(html.encode()) / 1e6, 2))
