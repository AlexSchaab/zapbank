# ZapBank

Inoffizielle Begleit-App für die Monopoly Zapped Edition, deren iOS-App auf neueren Geräten nicht mehr läuft. ZapBank würfelt, kennt alle Positionen und Konten, führt durch jeden Zug, liest die Bankkarten aus dem Spiel auf dem Touchscreen und bringt 119 eigene Minispiele mit. Spielbrett, Figuren, Besitzkarten, Häuser und Hotels bleiben echt auf dem Tisch. Reines HTML, CSS und JavaScript ohne Build-Schritt.

Fanprojekt mit eigenem Code, eigener Grafik und eigenen Minispielen. Nicht mit Hasbro verbunden, von Hasbro weder geprüft noch unterstützt. MONOPOLY ist eine Marke von Hasbro.

- `card.js`: Kartenerkennung (zwei leitfähige Punkte, von allen vier Seiten)
- `bank.js`: Regeln und Spielstand: Würfeln, Felder, Miete, Häuser, Hypotheken, Handel, Rückgängig
- `play.js`: Ablauf der Minispiele, geteilter Bildschirm und Stufen nach Alter
- `runde.js`: zehn Spiele für zwei bis vier Leute gleichzeitig, je ein Knopf pro Person
- `scheck.js`: Schecks für Spieler 5 und 6 im 6-Spieler-Modus: Unterschrift aufnehmen, grob vergleichen, Flug
- `olympia.js`: sechs Disziplinen allein gegen drei Computer
- `physik.js`, `physikspiele.js`: kleine Physik und zehn Spiele zum Malen, jedes Level wird vorher vom Programm gelöst
- `modern2.js`, `modern3.js`: fünfzehn weitere moderne Spiele
- `modern.js`: zehn moderne Minispiele mit 3D-Grafik
- `games.js`, `arcade.js`: je 20 Minispiele (`secs` und `goal` je Spiel, `shared` = gemeinsames Feld, `most` = mehr Punkte gewinnt)
- `ausbruch.js`: Ausbruch aus dem Gefängnis mit zufälligem Grundriss und fünf Varianten
- `laute.js`: Geräusche wie das Niesen beim Ausbruch
- `stimme.js`, `stimmspiele.js`: Mikrofon, Lautstärke und die Wörter „links“ und „rechts“, alles auf dem Gerät, und die Spiele damit
- `runde.js`, `runde2.js`: 20 Spiele für zwei bis sechs Personen gleichzeitig und zwei Stimmspiele reihum (`playAll`)
- `koop.js`: fünf Koop-Spiele, zwei Personen mit verschiedenen Aufgaben und einem Ziel (`koopView`), allein übernimmt Emil die andere Aufgabe
- `neigung.js`, `neigungsspiele.js`: Neigungssensor mit Nullstellung und fünf Spiele für eine Person
- Tempo: `TEMPO` in `bank.js` legt fest, wie schnell eine Partie vorbei ist (Ereignisse, Rechnungen, Steuern, Mieten)
- `auftakt.js`: Startbild mit Trommeln und Fanfare, Ton aus Web Audio
- `draw.js`: Zeichenhelfer
- `rand.js`: das Brett am Bildschirmrand: Lage der echten Felder neben dem Gerät, Streifen, Pfeil und Figuren
- `rahmen.js`: hält das Bild auf Tablets im Querformat fest, weil Safari keine Sperre kennt
- `app.js`: Oberfläche
- `sw.js`: Offline-Betrieb. Bei jeder Änderung `CACHE` und `VERSION` in `app.js` hochzählen, `NEU` anpassen, bei `AB` prüfen, ob laufende Partien passen, dann `node stempel.mjs` ausführen. Danach bietet die App die neue Version an.
- `stempel.mjs`: schreibt die Prüfsummen aller Dateien in `sw.js`. Ohne passende Prüfsummen lädt kein Gerät die Version.
- `wache.js`: holt nach einem misslungenen Wechsel die Sicherung und die vorige Version zurück.

Kaufpreise und Steuern stehen in `bank.js` und lassen sich in der App ändern. Mieten, Hauspreise und Hypotheken fragt die App beim ersten Mal von der Besitzkarte ab und merkt sie sich auf dem Gerät.

Lokal starten: `python3 -m http.server 8000`, dann `http://localhost:8000` öffnen.

## Veröffentlichen mit GitHub Pages

Im Repository unter Settings > Pages als Quelle „Deploy from a branch“, Branch `main`, Ordner `/ (root)` wählen. Alle Pfade sind relativ, die App läuft daher unter jedem Unterpfad.

## Installieren

- iPad und iPhone: Adresse in Safari öffnen, Teilen, „Zum Home-Bildschirm“.
- Android: Adresse in Chrome öffnen, Menü, „App installieren“.

Die Schrift Rubik steht unter der SIL Open Font License (`fonts/LICENSE.txt`).
