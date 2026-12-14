# Truck Damage Check

Web-Modul zur Schadensdokumentation an LKWs, läuft komplett auf dem Gerät (iPhone, Android, Laptop), auch offline. Kennzeichen-Erkennung: PaddleOCR PP-OCRv5 (Apache 2.0) mit onnxruntime-web, lokal im Browser.

**Ablauf:** Fahrer, Kennzeichen (eintippen oder per Foto lesen), Fahrzeugart → bereits gemeldete Schäden ansehen → Bereich am Fahrzeug wählen → Foto, Schadstelle antippen, Bauteil, Art, Schwere → an die Werkstatt senden (auch offline, wird nachgesendet).

> Eine automatische Schadenserkennung gibt es noch nicht; Schadstellen werden per Tipp markiert. Für automatische Erkennung ein trainiertes Schadensmodell (z. B. RT-DETR, YOLOX oder YOLO mit passender Lizenz) ergänzen; die Schnittstelle bleibt gleich.

Adresse: https://twoofyours.github.io/truck-damage-check/

## Nutzung auf dem iPhone
Seite in Safari öffnen, einmal ein Kennzeichen per Foto lesen lassen, dann Teilen → „Zum Home-Bildschirm“. Danach startet die App offline.

## Aufruf aus anderer Software
- **Link:** `?kennzeichen=HH-AB-1234&zurueck=https://ihre-app.de/rueckgabe` → „Protokoll übergeben“ öffnet `zurueck?ergebnis=<JSON>` (ohne Fotos).
- **iframe:** `frame.contentWindow.postMessage({ aktion: 'analysieren', bild: datei, id: 1 }, '*')` → Antwort `{ typ: 'truckdamage.ergebnis', anfrage: 1, ergebnis: {...} }`.
- **JavaScript:** `await TruckDamageCheck.analysieren(blob)`, `await TruckDamageCheck.kennzeichen(blob)`.

## Dateien
`index.html` (App), `worker.js` (Modell im Hintergrund), `sw.js` (Offline-Speicher), `engine/` (Cactus-Engine 4.2.2 als WebAssembly + `mirage.cact`).

## Sammelmodus (Trainingsdaten)
Reiter „Sammeln“: Foto aufnehmen, Rahmen um jeden Schaden ziehen, Art wählen (Delle, Kratzer, Riss / Loch Plane, Bruch, Verformung, Fehlteil, Lackschaden, Sonstiges), speichern. Auch Fotos ohne Schaden speichern. Viele Fotos auf einmal: „ZIP-Datei einlesen“ (z. B. heruntergeladener Google-Drive-/SharePoint-Ordner, inkl. Unterordner); Ordnernamen wie „Delle“ oder „Plane“ werden als Schadensart vorgeschlagen. Je Foto wird das Fahrzeug gewählt (LKW / Zugmaschine, Trailer / Auflieger, Transporter, unklar; Vorschlag aus Ordnername, sonst die letzte Wahl) und in `fotos.csv` exportiert. Je Rahmen wird zusätzlich das Bauteil gewählt (Reifen / Rad, Karosserie / Aufbau, Plane, Licht / Leuchte, Scheibe / Glas, Spiegel, Stoßstange / Unterfahrschutz, Ladebordwand, Tür / Klappe, Sonstiges; erweiterbar), exportiert in `schaeden.csv`. Eigene Schadensarten lassen sich mit „+ Neue Art“ ergänzen; sie werden hinten an `data.yaml` angehängt. Die Fotos liegen lokal im Browser (IndexedDB), bis sie als ZIP heruntergeladen oder geteilt werden: `images/`, `labels/` (YOLO-Format: Klasse cx cy b h, normiert), `data.yaml`, `fotos.csv`. Import z. B. in Roboflow, CVAT oder Label Studio; Training z. B. mit RT-DETR.

## Kennzeichen per Foto
Neben dem Kennzeichen-Feld: „Foto“. Die App liest das Kennzeichen mit PaddleOCR PP-OCRv5 (lokal, onnxruntime-web). Für dunkle oder kontrastarme Fotos werden mehrere Bildvarianten gelesen (aufgehellt, Original, Schatten herausgerechnet) und das häufigste/sicherste Ergebnis übernommen; Alternativen sind antippbar. Die Texterkennung (ca. 13 MB) wird erst beim ersten Kennzeichen-Foto geladen. JS: `await TruckDamageCheck.kennzeichen(file)`.

## Vorschläge importieren
Eine ZIP-Datei kann neben den Bildern eine `vorschlaege.json` enthalten: `[{"file": "bild.jpg", "ordner": "…", "fz": "LKW / Zugmaschine", "kz": "MÜ-ND 60", "boxes": [["Kratzer", "Stoßstange / Unterfahrschutz", [x0, y0, x1, y1]]], "hinweis": "…"}]` (Koordinaten 0–1). Beim Einlesen sind die Rahmen vorausgefüllt und werden nur noch geprüft.

## Datenbank (Supabase)
Anmeldung per E-Mail-Link oder Code (ohne Passwort). Meldungen (Kennzeichen, Art, Bauteil, Schwere, Position, Notiz, Fahrzeug nutzbar ja/nein, Foto) gehen über „An Werkstatt senden“ in die Datenbank (Projekt LKW-Module, Frankfurt). Fahrer sehen beim Eintippen des Kennzeichens die bereits gemeldeten offenen Schäden. Reiter „Werkstatt“ (Rolle werkstatt/admin): Schäden nach Fahrzeug, live aktualisiert, Entscheidung reparieren/belassen, Stand, Notiz, CSV-Export für Monday mit Fotolinks (7 Tage gültig).

## Grafiken
- LKW- und Trailer-Sinnbild: aus dem amtlichen Zusatzzeichen 1048-14 („nur Sattelkraftfahrzeuge“) der StVO, als amtliches Werk gemeinfrei (§ 5 UrhG).
- Transporter- und Pkw-Icon: [Material Design Icons](https://github.com/Templarian/MaterialDesign) (`van-utility`, `car-side`), Apache License 2.0.
