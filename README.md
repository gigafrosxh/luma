# Luma

Deutschsprachiger Desktop-Chat für Windows und macOS mit Streaming, lokalem Chatverlauf und Modellwechsel zwischen Qwen3.8 27B, Qwen3.6 27B, Qwen3.6 35B-A3B, GPT-OSS 20B und Qwen4 35B-A3B.

## Installation

Lade das passende ZIP aus den [Releases](https://github.com/gigafrosxh/luma/releases/latest) und entpacke es vollständig.

- Windows x64 – Öffne Luma.exe im entpackten Ordner.
- macOS – Wähle arm64 für Apple Silicon oder x64 für Intel und starte Luma.command im entpackten Ordner.

Die Pakete sind nicht als Luma signiert oder notarisiert. macOS kann den Start blockieren.

## Zugang und Daten

Du brauchst einen eigenen API-Key für ai-api.fnsndn.at. Trage ihn unten links unter „API-Key“ ein oder setze AI_API_KEY vor dem Start. Der gespeicherte Schlüssel wird mit Electron safeStorage verschlüsselt. Chatverläufe liegen lokal unverschlüsselt vor. Beim Senden gehen die Nachricht und der jüngste Gesprächsverlauf per HTTPS an den Server.

Wähle das Modell oben im Chat. Der Denkmodus ist für Qwen verfügbar. Die Modelle müssen auf dem Server installiert und freigegeben sein. Die App verwendet weiterhin ein Kontextbudget auf Basis von 16.384 Tokens.

## Entwicklung

Mit Node.js und npm im Projektordner ausführen.

    npm ci
    npm start
    npx electron test.js

Der Test verwendet simulierte Antworten. Für den Paketbau auf Windows mit Python 3 erwartet build.py die Windows-x64-Installation von Electron sowie die beiden offiziellen macOS-ZIPs zu Electron 45.5.0 im Projektordner. Die ZIP-Prüfsummen werden mit dem Electron-Paket abgeglichen. Der Build startet mit npm run package.

## Statistik ab Version 1.1.0

Öffne „Statistik“ in der Seitenleiste. Die Heatmap zeigt 26 Wochen. Du kannst nach Chat, Modell und Datum filtern. Die Erfassung beginnt mit der ersten neuen Antwort. Wenn du einen Chat löschst, entfernst du auch seine Statistik.

Luma verwendet die Tokenzahlen des Servers, sofern verfügbar. ≈ kennzeichnet Schätzungen, – fehlende Werte und * unvollständige Cache-Daten. Cache-Tokens sind Teil des Inputs. Für die Stromschätzung gib die mittlere Serverleistung in Watt ein. Die Berechnung verwendet die gesamte Antwortdauer einschließlich Wartezeit und ersetzt keine Messung.

