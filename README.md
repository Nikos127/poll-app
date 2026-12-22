# Poll App – Surveys

Die Poll App ist eine responsive Webanwendung zum Erstellen, Beantworten und Auswerten von Umfragen. Sie wurde als Lernprojekt im Rahmen der Developer Akademie mit Angular und Supabase entwickelt. Alle Besucher können ohne Benutzerkonto Umfragen erstellen, daran teilnehmen und die Ergebnisse ansehen.

## Funktionen

- Umfragen mit Titel, Kategorie, optionaler Beschreibung und optionalem Enddatum erstellen
- Mehrere Fragen mit jeweils mindestens zwei Antwortmöglichkeiten hinzufügen
- Einfach- oder Mehrfachauswahl pro Frage festlegen
- Aktive, abgelaufene und bald endende Umfragen anzeigen
- Umfragen nach Kategorien filtern
- Umfragen über einen direkten Link teilen
- Antworten in Supabase speichern und Ergebnisse als Balkendiagramme anzeigen
- Ergebnisse dank Supabase Realtime bei neuen Abgaben aktualisieren
- Responsive Darstellung auf Desktop, Tablet und Smartphone

## Anleitung zur Nutzung

### 1. Umfrage erstellen

1. Klicke auf der Startseite auf **New survey**.
2. Gib unter **Survey name** einen Namen für die Umfrage ein.
3. Wähle unter **Choose category** eine passende Kategorie aus.
4. Ergänze bei Bedarf eine Beschreibung und ein Enddatum.
5. Gib deine erste Frage und mindestens zwei Antwortmöglichkeiten ein.
6. Aktiviere **Allow multiple answers**, wenn mehrere Antworten auf dieselbe Frage erlaubt sein sollen.
7. Mit **Add answer** kannst du weitere Antworten hinzufügen. Mit **Add next question** erstellst du weitere Fragen.
8. Klicke auf **Publish**, um die Umfrage zu veröffentlichen. Nach erfolgreicher Veröffentlichung kannst du die Umfrage über die Bestätigung öffnen.

Alle mit einem Sternchen (*) gekennzeichneten Felder sind Pflichtfelder. Der Entwurf kann bis zur Veröffentlichung bearbeitet oder mit **Cancel** verworfen werden. Veröffentlichte Umfragen sind unveränderlich.

### 2. Umfragen finden und teilen

Unter **Your surveys** auf der Startseite findest du folgende Ansichten.

| Ansicht | Beschreibung |
| --- | --- |
| **Ending soon surveys** | Bis zu drei Umfragen, die innerhalb der nächsten 72 Stunden enden |
| **Active survey** | Laufende Umfragen sowie Umfragen ohne Enddatum |
| **Past survey** | Umfragen mit abgelaufener Frist |
| **Sort by categories** | Filtert die aktuell ausgewählte Liste nach einer bestimmten Kategorie. Mit **All Surveys** wird der Kategorienfilter aufgehoben. |

Klicke auf eine Umfrage, um ihre Detailseite zu öffnen. Zum Teilen kannst du die Adresse aus der Adressleiste deines Browsers kopieren und weitergeben.

### 3. An einer Umfrage teilnehmen

1. Öffne eine aktive Umfrage.
2. Wähle für jede Frage mindestens eine Antwort aus. Bei Fragen mit Mehrfachauswahl kannst du mehrere Antworten ankreuzen.
3. Klicke auf **Complete survey**, um deine Antworten zu speichern.
4. Die Bestätigung **Thank you for participating!** zeigt an, dass die Abgabe erfolgreich war.

Umfragen mit Enddatum sind bis zum Ende des ausgewählten Tages geöffnet. Umfragen ohne Enddatum bleiben geöffnet. Abgelaufene Umfragen sind für weitere Abgaben geschlossen. Ihre bisherigen Ergebnisse bleiben sichtbar.

### 4. Ergebnisse ansehen

Im Bereich **Survey results** siehst du die prozentuale Verteilung der Antworten pro Frage. Während der Auswahl zeigt die App eine Vorschau, die deine aktuellen Antworten berücksichtigt. Erst über **Complete survey** wird deine Abgabe gespeichert. Mit Supabase Realtime werden die Ergebnisse bei weiteren Abgaben automatisch aktualisiert.

## Verwendete Technologien

- Angular 22 mit TypeScript, Signals, Reactive Forms und Angular Router
- HTML und SCSS für die responsive Benutzeroberfläche
- Supabase mit PostgreSQL zur Speicherung der Umfragen und Antworten
- Supabase Realtime für die Aktualisierung der Ergebnisse

## Installation und lokaler Start

### Voraussetzungen

- Node.js in einer mit Angular 22 kompatiblen Version (zum Beispiel Node.js 26.x)
- npm
- Internetverbindung zum Supabase-Backend

Klone das Repository oder lade es herunter und öffne den Projektordner im Terminal.

Installiere die benötigten Pakete.

```bash
npm ci
```

Starte die Anwendung.

```bash
npm start
```

Die Anwendung ist anschließend unter [http://localhost:4200](http://localhost:4200) erreichbar. Der Entwicklungsserver übernimmt Änderungen am Quellcode automatisch.

Unter Windows PowerShell können bei gesperrten npm-Skripten die Befehle `npm.cmd ci` und `npm.cmd start` verwendet werden.

### Produktionsbuild

```bash
npm run build
```

Die für die Veröffentlichung benötigten Dateien werden im Ordner `dist/` erzeugt.

## Supabase

Die Verbindung zum bestehenden Supabase-Projekt ist im [SurveyService](src/app/survey.service.ts) hinterlegt. Supabase speichert die veröffentlichten Umfragen, Fragen, Antwortmöglichkeiten und abgegebenen Antworten.

Für den Betrieb mit einem eigenen Supabase-Projekt wird folgende Datenbankstruktur benötigt.

| Tabelle | Inhalt |
| --- | --- |
| `surveys` | Informationen zur Umfrage |
| `questions` | Fragen und die Einstellung zur Mehrfachauswahl |
| `question_options` | Antwortmöglichkeiten je Frage |
| `submissions` | Abgaben der Teilnehmenden |
| `answers` | Ausgewählte Antworten |

Die Datenbankfunktionen `publish_survey`, `submit_survey` und `get_survey_results` sind für das Veröffentlichen von Umfragen, Speichern von Antworten und Laden der Ergebnisse zuständig.

Das Datenbankschema und die Zugriffsregeln werden im Supabase-Projekt gepflegt. Für ein eigenes Backend müssen zusätzlich zur Projekt-URL und zum Publishable Key im SurveyService auch die Tabellen, Datenbankfunktionen, Row Level Security und das Realtime-Ereignis `results_updated` auf dem Kanal `survey:<id>` eingerichtet werden.

## Projektstruktur

| Pfad | Aufgabe |
| --- | --- |
| `src/app/home/` | Startseite mit Umfrageübersicht und Filtern |
| `src/app/survey-create/` | Formular zum Erstellen einer Umfrage |
| `src/app/survey-detail/` | Teilnahme und Ergebnisanzeige |
| `src/app/survey.service.ts` | Verbindung zur Supabase-Datenbank |
| `src/app/ends-in.pipe.ts` | Anzeige der verbleibenden Zeit einer Umfrage |
| `src/styles.scss` | Globale Styles und Farben |
| `public/` | Bilder und lokale Schriftarten |
