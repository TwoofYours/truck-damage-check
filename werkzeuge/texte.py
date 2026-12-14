#!/usr/bin/env python3
"""Lokalisationstabelle pflegen (gleiche Datei in allen Repos).

Aufruf im Repo-Ordner:  python3 werkzeuge/texte.py
- sucht alle deutschen Oberflächentexte in index.html und i18n.js,
- trägt neue Begriffe als Zeile mit leeren Übersetzungen in texte.csv ein,
- entfernt Begriffe, die nicht mehr vorkommen, und meldet, wo Übersetzungen fehlen,
- erzeugt texte.js für die App.

Gefunden werden: feste Texte im HTML (außer in Bereichen mit translate="no", <pre>, <code>, <script>, <style>),
placeholder/title/aria-label/alt, und im Programm: t('…'), I18N.t('…'), toast('…'), textContent = '…',
innerHTML = '…', feste Texte in HTML-Bausteinen (`<b>Text</b>`) und
N_('…') für Datenwerte, die erst später angezeigt werden (N_ gibt den Text unverändert zurück).
texte.csv: Semikolon getrennt, UTF-8 mit BOM (öffnet sich so direkt in Excel).
"""
import csv, html.parser, io, json, os, re, sys

SPRACHEN = ['de', 'en', 'pl', 'cs', 'sk', 'hu', 'hr', 'sl', 'sr', 'bs', 'mk', 'sq', 'el', 'ro', 'bg', 'uk', 'ru', 'lt', 'lv', 'et', 'tr', 'es', 'pt', 'fr', 'it', 'da']
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class Html(html.parser.HTMLParser):
    SKIP = {'script', 'style', 'pre', 'code', 'textarea', 'svg'}
    LEER = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr', 'path', 'rect', 'circle', 'polygon'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stapel, self.funde = [], []

    def aus(self):
        return any(s for s in self.stapel)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if not self.aus() and tag not in self.SKIP:
            for k in ('placeholder', 'title', 'aria-label', 'alt'):
                if a.get(k):
                    self.funde.append(a[k].strip())
        if tag not in self.LEER:
            self.stapel.append(tag in self.SKIP or a.get('translate') == 'no')

    def handle_startendtag(self, tag, attrs):
        if not self.aus():
            for k in ('placeholder', 'title', 'aria-label', 'alt'):
                v = dict(attrs).get(k)
                if v:
                    self.funde.append(v.strip())

    def handle_endtag(self, tag):
        if tag not in self.LEER and self.stapel:
            self.stapel.pop()

    def handle_data(self, data):
        if not self.aus() and data.strip():
            self.funde.append(data.strip())


def zerlege(js):
    """Geht den Programmtext durch: liefert Zeichenketten ('…', "…", `…`) ohne Kommentare und reguläre Ausdrücke.
    Bei `…` werden ${…}-Stellen durch \x00 ersetzt; verschachtelte `…` darin werden einzeln geliefert."""
    out, i, n = [], 0, len(js)
    def vorher(k):
        k -= 1
        while k >= 0 and js[k] in ' \t\r\n': k -= 1
        return js[k] if k >= 0 else ''
    def vorlage(i):  # i zeigt hinter das öffnende `
        teile = []
        while i < n:
            c = js[i]
            if c == '\\': teile.append(js[i:i + 2]); i += 2; continue
            if c == '`': out.append(('`', ''.join(teile))); return i + 1
            if js.startswith('${', i):
                teile.append('\x00'); i = ausdruck(i + 2); continue
            teile.append(c); i += 1
        return i
    def ausdruck(i):  # bis zur passenden }
        tiefe = 1
        while i < n:
            c = js[i]
            if c in '\'"': i = zeichenkette(i); continue
            if c == '`': i = vorlage(i + 1); continue
            if c == '{': tiefe += 1
            elif c == '}':
                tiefe -= 1
                if not tiefe: return i + 1
            i += 1
        return i
    def zeichenkette(i):
        q, k, buf = js[i], i + 1, []
        while k < n and js[k] != q and js[k] != '\n':
            if js[k] == '\\': buf.append(js[k + 1] if k + 1 < n else ''); k += 2; continue
            buf.append(js[k]); k += 1
        out.append((q, ''.join(buf))); return k + 1
    while i < n:
        c = js[i]
        if js.startswith('//', i): i = js.find('\n', i); i = n if i < 0 else i; continue
        if js.startswith('/*', i): i = js.find('*/', i + 2); i = n if i < 0 else i + 2; continue
        if c in '\'"': i = zeichenkette(i); continue
        if c == '`': i = vorlage(i + 1); continue
        if c == '/' and (vorher(i) in '(,=:[!&|?{};+' or js[max(0, i - 6):i].endswith('return')):
            k, klasse = i + 1, False
            while k < n and js[k] != '\n':
                if js[k] == '\\': k += 2; continue
                if js[k] == '[': klasse = True
                elif js[k] == ']': klasse = False
                elif js[k] == '/' and not klasse: break
                k += 1
            i = k + 1; continue
        i += 1
    return out


def html_texte(s):
    p = Html(); p.feed(s); return [f for f in p.funde if '\x00' not in f]


def bis_ende(js, i, schluss):
    """Ausdruck ab i bis zur schließenden Klammer (schluss=')') bzw. bis ; oder Zeilenende (schluss=';')."""
    tiefe, k, n = 0, i, len(js)
    while k < n:
        c = js[k]
        if c in '\'"`':
            q = c; k += 1
            while k < n and js[k] != q:
                k += 2 if js[k] == '\\' else 1
        elif c in '([{': tiefe += 1
        elif c in ')]}':
            if tiefe == 0: return js[i:k]
            tiefe -= 1
        elif schluss == ';' and tiefe == 0 and c in ';\n': return js[i:k]
        k += 1
    return js[i:k]


def ohne_vergleich(x):  # 'werkstatt' in rolle === 'werkstatt' ist kein Anzeigetext
    q = r"""('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")"""
    return re.sub(q + r'\s*[!=]==|[!=]==\s*' + q, '', x)


def literale(js):
    funde = []
    for m in re.finditer(r"(?:\bt|I18N\.t|toast|\bN_|\bbusy)\(", js):
        for art, x in zerlege(ohne_vergleich(bis_ende(js, m.end(), ')'))):
            if '\x00' not in x: funde.append(x)
    for m in re.finditer(r"\.textContent\s*=\s*", js):
        for art, x in zerlege(ohne_vergleich(bis_ende(js, m.end(), ';'))):
            if art != '`' and '<' not in x: funde.append(x)
    for art, x in zerlege(js):  # feste Texte in HTML-Bausteinen, z. B. `<button>Löschen</button>`
        if '<' in x and '>' in x and x.strip() not in funde and not re.search(r'\{\w+\}', x):
            funde += html_texte(x)
    return [f.strip() for f in funde]


def sinnvoll(s):
    if re.match(r'\s*[\w-]+="', s) or s.startswith('/') or '>>' in s or '\\n' in s or re.match(r'\s*[.#@:]', s) or ('{' in s and ':' in s and ';' in s):  # CSS
        return False
    return bool(s) and re.search(r'[A-Za-zÄÖÜäöüß]{2}', s) and not re.fullmatch(r'[A-Z0-9_\-. /]+|https?://\S+|[\w.-]+\.(js|png|html)', s)


def main():
    src = open('index.html', encoding='utf-8').read()
    src = src[src.find('<body'):] if '<body' in src else src  # nur die sichtbare Seite
    teile = re.split(r'(<script[^>]*>.*?</script>)', src, flags=re.S)
    p = Html(); p.feed(''.join(x for x in teile if not x.startswith('<script'))); funde = list(p.funde)
    for x in teile:
        if x.startswith('<script'):
            funde += literale(x)
    if os.path.exists('i18n.js'):
        funde += literale(re.sub(r'/\*.*?\*/', '', open('i18n.js', encoding='utf-8').read(), flags=re.S))
    funde = list(dict.fromkeys(f for f in funde if sinnvoll(f)))

    zeilen = {}
    if os.path.exists('texte.csv'):
        with open('texte.csv', encoding='utf-8-sig', newline='') as f:
            for r in csv.DictReader(f, delimiter=';'):
                if r.get('de'):
                    zeilen[r['de']] = {k: (r.get(k) or '') for k in SPRACHEN}
    unbenutzt = [k for k in zeilen if k not in funde]
    for k in unbenutzt:  # nicht mehr verwendete Begriffe fliegen raus (alte Stände stehen in der Git-Historie)
        del zeilen[k]
    neu = [f for f in funde if f not in zeilen]
    for f in neu:
        zeilen[f] = {k: '' for k in SPRACHEN}; zeilen[f]['de'] = f
    with open('texte.csv', 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, fieldnames=SPRACHEN, delimiter=';'); w.writeheader(); w.writerows(zeilen.values())

    texte = {k: {l: v[l] for l in SPRACHEN[1:] if v[l]} for k, v in zeilen.items()}
    with open('texte.js', 'w', encoding='utf-8') as f:
        f.write('/* Erzeugt aus texte.csv mit werkzeuge/texte.py, nicht von Hand ändern. */\nwindow.TEXTE = ' + json.dumps(texte, ensure_ascii=False, separators=(',', ':')) + ';\n')

    luecken = {l: [k for k, v in zeilen.items() if not v[l]] for l in SPRACHEN[1:]}
    print(f'{len(zeilen)} Begriffe, {len(neu)} neu')
    for f in neu:
        print('  neu:', f)
    for l, ks in luecken.items():
        if ks:
            print(f'  {l}: {len(ks)} ohne Übersetzung')
    if unbenutzt:
        print(f'  {len(unbenutzt)} entfernt, weil nicht mehr im Code:', ' | '.join(unbenutzt[:20]))
    return 1 if any(luecken.values()) else 0


if __name__ == '__main__':
    sys.exit(main())
