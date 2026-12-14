/* Mehrsprachigkeit für Portal und Module (gleiche Datei in allen Repos).
   Grundsprache ist Deutsch: Die Seiten werden auf Deutsch geschrieben, die Übersetzungen stehen in texte.csv
   (daraus erzeugt werkzeuge/texte.py die Datei texte.js). Ohne eigene Wahl gilt die Sprache des Geräts.
   Die Wahl gilt für alle Module (gleiche Adresse, gemeinsamer Speicher).
   - Feste deutsche Texte im HTML und Texte, die per textContent/innerHTML gesetzt werden, übersetzt die Seite selbst,
     wenn der ganze Text (ohne Leerzeichen am Rand) als Begriff in der Tabelle steht.
   - Zusammengesetzte Texte mit Werten: I18N.t('Text mit {wert}', {wert}) verwenden.
   - Bereiche mit translate="no" bleiben unverändert. */
(() => {
  const SPRACHEN = [
    ['de', 'Deutsch', '<rect width="30" height="20" fill="#000"/><rect y="6.67" width="30" height="6.67" fill="#dd0000"/><rect y="13.33" width="30" height="6.67" fill="#ffce00"/>'],
    ['en', 'English', '<rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.4"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#c8102e" stroke-width="3.4"/>'],
    ['pl', 'Polski', '<rect width="30" height="20" fill="#fff"/><rect y="10" width="30" height="10" fill="#dc143c"/>'],
    ['cs', 'Čeština', '<rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#d7141a"/><path d="M0 0L15 10L0 20z" fill="#11457e"/>'],
    ['sk', 'Slovenčina', '<rect width="30" height="20" fill="#fff"/><rect y="6.67" width="30" height="6.67" fill="#0b4ea2"/><rect y="13.33" width="30" height="6.67" fill="#ee1c25"/><path d="M6.5 4.5h7v6.5a3.5 3.5 0 0 1-7 0z" fill="#ee1c25" stroke="#fff" stroke-width=".7"/><path d="M9.6 6h.8v6.6h-.8zM8.4 7.3h3.2v.7H8.4zM8.1 9h3.8v.7H8.1z" fill="#fff"/><path d="M7 12.6q1.5-1.4 3-.3 1.5-1.1 3 .3a3.5 3.5 0 0 1-6 0z" fill="#0b4ea2"/>'],
    ['hu', 'Magyar', '<rect width="30" height="20" fill="#ce2939"/><rect y="6.67" width="30" height="6.67" fill="#fff"/><rect y="13.33" width="30" height="6.67" fill="#477050"/>'],
    ['hr', 'Hrvatski', '<rect width="30" height="20" fill="#ff0000"/><rect y="6.67" width="30" height="6.67" fill="#fff"/><rect y="13.33" width="30" height="6.67" fill="#171796"/><path d="M12 5.5h6v6.5a3 3 0 0 1-6 0z" fill="#fff" stroke="#ff0000" stroke-width=".4"/><path d="M12 5.5h1.5v1.5H12zM15 5.5h1.5v1.5H15zM13.5 7h1.5v1.5h-1.5zM16.5 7H18v1.5h-1.5zM12 8.5h1.5V10H12zM15 8.5h1.5V10H15zM13.5 10h1.5v1.5h-1.5zM16.5 10H18v1.5h-1.5z" fill="#ff0000"/>'],
    ['sl', 'Slovenščina', '<rect width="30" height="20" fill="#fff"/><rect y="6.67" width="30" height="6.67" fill="#0000ff"/><rect y="13.33" width="30" height="6.67" fill="#ff0000"/><path d="M6 3.5h5v4.5a2.5 2.5 0 0 1-5 0z" fill="#0000ff" stroke="#ff0000" stroke-width=".4"/><path d="M6.6 8.4l1.9-2.6 1.9 2.6z" fill="#fff"/>'],
    ['sr', 'Српски', '<rect width="30" height="20" fill="#fff"/><rect width="30" height="6.67" fill="#c6363c"/><rect y="6.67" width="30" height="6.67" fill="#0c4076"/>'],
    ['bs', 'Bosanski', '<rect width="30" height="20" fill="#002395"/><path d="M8 0h13.6v20z" fill="#fecb00"/><g fill="#fff"><circle cx="6.6" cy="1" r=".75"/><circle cx="8.2" cy="3.4" r=".75"/><circle cx="9.8" cy="5.8" r=".75"/><circle cx="11.4" cy="8.2" r=".75"/><circle cx="13" cy="10.6" r=".75"/><circle cx="14.6" cy="13" r=".75"/><circle cx="16.2" cy="15.4" r=".75"/><circle cx="17.8" cy="17.8" r=".75"/></g>'],
    ['mk', 'Македонски', '<rect width="30" height="20" fill="#d20000"/><path d="M0 0h4l11 10zM30 0h-4L15 10zM0 20h4l11-10zM30 20h-4L15 10zM13.4 0h3.2L15 10zM13.4 20h3.2L15 10zM0 8.4v3.2L15 10zM30 8.4v3.2L15 10z" fill="#ffe600"/><circle cx="15" cy="10" r="3.4" fill="#ffe600" stroke="#d20000" stroke-width=".8"/>'],
    ['sq', 'Shqip', '<rect width="30" height="20" fill="#e41e20"/><path d="M15 4l1.6 2.2 2.8-1.4-.6 2.4 3-.4-1.8 2.2 2.2 1.2-2.8.8 1 2.4-2.6-.8-.8 2.8-1.2-1.6v3.2h-1.6v-3.2l-1.2 1.6-.8-2.8-2.6.8 1-2.4-2.8-.8 2.2-1.2-1.8-2.2 3 .4-.6-2.4 2.8 1.4z" fill="#000"/>'],
    ['el', 'Ελληνικά', '<rect width="30" height="20" fill="#0d5eaf"/><path d="M0 3.33h30M0 7.78h30M0 12.22h30M0 16.67h30" stroke="#fff" stroke-width="2.22"/><rect width="11.1" height="11.1" fill="#0d5eaf"/><path d="M5.55 0v11.1M0 5.55h11.1" stroke="#fff" stroke-width="2.22"/>'],
    ['ro', 'Română', '<rect width="10" height="20" fill="#002b7f"/><rect x="10" width="10" height="20" fill="#fcd116"/><rect x="20" width="10" height="20" fill="#ce1126"/>'],
    ['bg', 'Български', '<rect width="30" height="20" fill="#fff"/><rect y="6.67" width="30" height="6.67" fill="#00966e"/><rect y="13.33" width="30" height="6.67" fill="#d62612"/>'],
    ['uk', 'Українська', '<rect width="30" height="10" fill="#0057b7"/><rect y="10" width="30" height="10" fill="#ffd700"/>'],
    ['ru', 'Русский', '<rect width="30" height="20" fill="#fff"/><rect y="6.67" width="30" height="6.67" fill="#0039a6"/><rect y="13.33" width="30" height="6.67" fill="#d52b1e"/>'],
    ['lt', 'Lietuvių', '<rect width="30" height="20" fill="#fdb913"/><rect y="6.67" width="30" height="6.67" fill="#006a44"/><rect y="13.33" width="30" height="6.67" fill="#c1272d"/>'],
    ['lv', 'Latviešu', '<rect width="30" height="20" fill="#9e3039"/><rect y="8" width="30" height="4" fill="#fff"/>'],
    ['et', 'Eesti', '<rect width="30" height="20" fill="#fff"/><rect width="30" height="6.67" fill="#0072ce"/><rect y="6.67" width="30" height="6.67" fill="#000"/>'],
    ['tr', 'Türkçe', '<rect width="30" height="20" fill="#e30a17"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.3" cy="10" r="4" fill="#e30a17"/><polygon fill="#fff" points="14.30,10.00 15.83,9.44 15.89,7.81 16.89,9.10 18.46,8.65 17.55,10.00 18.46,11.35 16.89,10.90 15.89,12.19 15.83,10.56"/>'],
    ['es', 'Español', '<rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/>'],
    ['pt', 'Português', '<rect width="30" height="20" fill="#ff0000"/><rect width="12" height="20" fill="#006600"/><circle cx="12" cy="10" r="3.6" fill="#ffcc00"/><path d="M10.3 8.3h3.4v2.6a1.7 1.7 0 0 1-3.4 0z" fill="#fff" stroke="#ff0000" stroke-width=".6"/>'],
    ['fr', 'Français', '<rect width="10" height="20" fill="#0055a4"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ef4135"/>'],
    ['it', 'Italiano', '<rect width="10" height="20" fill="#009246"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ce2b37"/>'],
    ['da', 'Dansk', '<rect width="30" height="20" fill="#c8102e"/><rect x="9" width="3.5" height="20" fill="#fff"/><rect y="8.25" width="30" height="3.5" fill="#fff"/>'],
  ];
  // Angeboten werden nur Sprachen, die zu mindestens 75 % übersetzt sind (Deutsch immer)
  const T = window.TEXTE || {}, KEY = 'sprache', ANZ = Object.keys(T).length;
  // Bezugsgröße: Begriffe, die überhaupt in eine weitere Sprache übersetzt sind (interne, nur englische Begriffe zählen nicht mit)
  const BASIS = Object.values(T).filter(e => Object.keys(e).some(k => k !== 'en')), NB = BASIS.length;
  const AKTIV = SPRACHEN.filter(([c]) => c === 'de' || (c === 'en' ? ANZ && Object.values(T).filter(e => e.en).length / ANZ >= 0.75 : NB && BASIS.filter(e => e[c]).length / NB >= 0.75));
  const CODES = AKTIV.map(s => s[0]);
  const gespeichert = () => { try { return localStorage.getItem(KEY) || '' } catch { return '' } };
  const system = () => { for (const l of navigator.languages || [navigator.language || '']) { const c = String(l).toLowerCase().split('-')[0]; if (CODES.includes(c)) return c; } return CODES.includes('en') ? 'en' : 'de'; };
  let lang = CODES.includes(gespeichert()) ? gespeichert() : system();
  const fehlend = new Set();

  function t(s, werte){
    let r = s;
    if (lang !== 'de') { const e = T[s]; if (e && e[lang]) r = e[lang]; else fehlend.add(s); }
    return werte ? r.replace(/\{(\w+)\}/g, (m, k) => k in werte ? werte[k] : m) : r;
  }

  // ---------- Seite übersetzen (merkt sich den deutschen Text, damit ein Sprachwechsel jederzeit geht) ----------
  const ATTR = ['placeholder', 'title', 'aria-label', 'alt'], AUS = /^(SCRIPT|STYLE|TEXTAREA|PRE|CODE|svg|path)$/;
  const gesperrt = el => !el || AUS.test(el.nodeName) || !!(el.closest && el.closest('[translate="no"],script,style,textarea,pre,code,svg'));
  function wort(de){ const m = de.match(/^(\s*)([\s\S]*?)(\s*)$/); if (!m[2] || lang === 'de') return de; const e = T[m[2]]; return e && e[lang] ? m[1] + e[lang] + m[3] : de; }
  function textKnoten(n){
    if (n.__t === undefined || n.nodeValue !== n.__t) n.__de = n.nodeValue;  // vom Programm neu gesetzt: neuer Originaltext
    const neu = wort(n.__de); n.__t = neu; if (n.nodeValue !== neu) n.nodeValue = neu;
  }
  function attribute(el){
    el.__deA = el.__deA || {}; el.__tA = el.__tA || {};
    for (const a of ATTR) { if (!el.hasAttribute(a)) continue; const v = el.getAttribute(a);
      if (el.__tA[a] === undefined || v !== el.__tA[a]) el.__deA[a] = v;
      const neu = wort(el.__deA[a]); el.__tA[a] = neu; if (v !== neu) el.setAttribute(a, neu); }
  }
  function lauf(root){
    if (!root) return;
    if (root.nodeType === 3) { if (!gesperrt(root.parentElement)) textKnoten(root); return; }
    if (root.nodeType !== 1 || gesperrt(root)) return;
    attribute(root); root.querySelectorAll('[placeholder],[title],[aria-label],[alt]').forEach(el => { if (!gesperrt(el)) attribute(el); });
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => n.nodeValue.trim() && !gesperrt(n.parentElement) ? 1 : 3});
    for (let n; (n = w.nextNode());) textKnoten(n);
  }
  const beob = new MutationObserver(ms => { for (const m of ms) {
    if (m.type === 'characterData') { if (!gesperrt(m.target.parentElement)) textKnoten(m.target); }
    else if (m.type === 'attributes') { if (!gesperrt(m.target)) attribute(m.target); }
    else m.addedNodes.forEach(lauf);
  } });
  beob.observe(document.documentElement, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR});
  const html = () => { document.documentElement.lang = lang; };
  html();
  document.addEventListener('DOMContentLoaded', () => lauf(document.body));

  function setze(code){
    try { code ? localStorage.setItem(KEY, code) : localStorage.removeItem(KEY); } catch {}
    lang = CODES.includes(code) ? code : system(); html(); lauf(document.body);
    knoepfe.forEach(zeichneKnopf); dispatchEvent(new CustomEvent('sprachwechsel', {detail: lang}));
  }

  // ---------- Sprachauswahl: Fahne und Name der Sprache in der Sprache selbst ----------
  const fahne = (code, cls) => { const s = SPRACHEN.find(x => x[0] === code) || SPRACHEN[0]; return `<svg class="${cls || 'fahne'}" viewBox="0 0 30 20" aria-hidden="true">${s[2]}</svg>`; };
  const stil = document.createElement('style');
  stil.textContent = `.sprache-wahl{margin-left:auto;position:relative}.sprache-wahl+.konto{margin-left:0}
.sprache-knopf{font:inherit;font-size:13px;font-weight:600;letter-spacing:.03em;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:999px;min-height:34px;padding:4px 10px 4px 6px;display:flex;align-items:center;gap:6px;cursor:pointer}
.fahne{width:22px;height:15px;border-radius:3px;box-shadow:0 0 0 1px rgba(0,0,0,.12);flex:none;overflow:hidden}
.sprache-liste{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.35);display:flex;align-items:flex-end;justify-content:center;padding:12px}
@media (min-width:600px){.sprache-liste{align-items:center}}
.sprache-liste>div{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:18px;width:min(420px,100%);max-height:85vh;overflow:auto;padding:10px;box-shadow:0 10px 40px rgba(0,0,0,.25)}
.sprache-liste b{display:block;font-size:15px;padding:8px 10px 6px}
.sprache-liste button{font:inherit;font-size:16px;width:100%;display:flex;align-items:center;justify-content:flex-start;gap:12px;min-height:48px;padding:8px 10px;border:0;border-radius:12px;background:none;color:inherit;cursor:pointer;text-align:left}
.sprache-liste button:hover{background:var(--sunk,rgba(0,0,0,.05))}.sprache-liste button[aria-checked=true]{background:var(--ysoft,rgba(37,99,201,.12));font-weight:600}
.sprache-liste .fahne{width:30px;height:20px}.sprache-liste small{margin-left:auto;color:var(--mute);font-size:13px}`;
  document.head.append(stil);
  const knoepfe = [];
  function zeichneKnopf(b){ b.innerHTML = `${fahne(lang)}<span>${lang.toUpperCase()}</span>`; b.setAttribute('aria-label', t('Sprache') + ': ' + SPRACHEN.find(s => s[0] === lang)[1]); b.__tA = undefined; }
  function liste(){
    const eigen = gespeichert(), d = document.createElement('div'); d.className = 'sprache-liste'; d.setAttribute('translate', 'no');
    d.innerHTML = `<div role="dialog" aria-label="${t('Sprache')}"><b>${t('Sprache')}</b>
      <button type="button" role="menuitemradio" data-c="" aria-checked="${!eigen}">${fahne(system())}<span>${t('Wie das Gerät')}</span><small>${SPRACHEN.find(s => s[0] === system())[1]}</small></button>
      ${AKTIV.map(([c, n]) => `<button type="button" role="menuitemradio" data-c="${c}" aria-checked="${eigen === c}">${fahne(c)}<span lang="${c}">${n}</span></button>`).join('')}</div>`;
    d.onclick = e => { const b = e.target.closest('button'); if (b) setze(b.dataset.c); d.remove(); };
    addEventListener('keydown', function esc(e){ if (e.key === 'Escape') { d.remove(); removeEventListener('keydown', esc); } });
    document.body.append(d); (d.querySelector('[aria-checked=true]') || d.querySelector('button')).focus();
  }
  // Sprachknopf vor ein Element setzen (z. B. vor das Konto oben rechts)
  function knopf(vor){
    const w = document.createElement('div'); w.className = 'sprache-wahl'; w.setAttribute('translate', 'no');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sprache-knopf'; b.onclick = liste; w.append(b);
    knoepfe.push(b); zeichneKnopf(b); vor.parentNode.insertBefore(w, vor); return w;
  }
  window.I18N = {t, setze, knopf, sprachen: AKTIV.map(([c, n]) => ({code: c, name: n})), get sprache(){ return lang; }, fehlend, uebersetze: lauf};
})();
