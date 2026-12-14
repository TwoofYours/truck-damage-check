# Mehrsprachigkeit (gilt für jede Änderung)

- Grundsprache ist Deutsch. Oberflächentexte werden auf Deutsch geschrieben; `i18n.js` übersetzt sie anhand von `texte.js`.
- Die Lokalisationstabelle ist `texte.csv` (Semikolon, UTF-8 mit BOM, Spalten de;en;pl;cs;sk;hu;hr;sl;sr;bs;mk;sq;el;ro;bg;uk;ru;lt;lv;et;tr;es;pt;fr;it;da). `texte.js` nie von Hand ändern.
- Nach jeder Textänderung im Repo-Ordner `python3 werkzeuge/texte.py` ausführen: trägt neue Begriffe ein, entfernt alte, erzeugt `texte.js`. Danach die leeren Übersetzungen für alle bereits gepflegten Sprachen ausfüllen und das Skript erneut ausführen.
- Feste Texte im HTML und Texte per `textContent`/`toast('…')` werden automatisch übersetzt, wenn der ganze Text ein Begriff der Tabelle ist.
- Texte mit Werten: `t('… {wert} …', {wert})`. Datenwerte, die gespeichert bleiben und nur übersetzt angezeigt werden (Bauteile, Schadensarten, Bereiche, Dokumentarten): in der Datenbank deutsch lassen, im Code mit `N_('…')` markieren, bei der Anzeige `t(…)`.
- Werte in Schaltflächen nie aus `textContent` lesen (der ist übersetzt), sondern aus `data-v`.
- Bereiche mit `translate="no"` (Werkstatt, Sammeln, Testlauf, Schnittstelle) bleiben vorerst deutsch.
- `i18n.js` und `werkzeuge/texte.py` sind in portal, truck-damage-check und document-check identisch: Änderungen in alle drei kopieren. Neue Dateien in `sw.js` (APP-Liste) aufnehmen und die Cache-Version erhöhen.
- Angeboten werden nur Sprachen, die zu mindestens 75 % übersetzt sind. Ohne eigene Wahl gilt die Gerätesprache, sonst Englisch.
