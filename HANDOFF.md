# Handoff, 2026-12-25

Grenen `sidor-och-skins`. Inget är pushat: först ska Isak prova på telefonen och säga ja.

## Gjort

- Sidor: clock, Skybreak, Controls, Media, Work, System. Alla är ritade som klocksidan: svart, stora siffror, tunna streck, en linje.
- Media har skivomslag, tid kvar och volymstapel. System har kurvor för de senaste 90 sekunderna.
- Riktiga projekt får en egen sida i `projects/<namn>/`, gjord för projektet. Skybreak är den första. En ny sida tar över skärmen några sekunder.
- Skillen `panel-page` i `~/.claude/skills` beskriver hur Claude gör en sida, och en rad i `~/.claude/CLAUDE.md` säger när.
- 12 språk, cirka 30 fonter och egna fontfiler. Allt ändras i byggaren under Settings, även orden.
- Rött nattläge på valda tider, som StandBy på iPhone.

## Så hänger det ihop

- `server.mjs` serverar panelen på `/k/<nyckel>` och en förhandsvisning på `/builder/preview`.
- `builder.mjs` och `builder.html` är byggaren. Den svarar bara på datorn, och sparar bara när anropet kommer från dess egen sida.
- `index.html` är skalet, `lib/buttons.js` ritar widgetsidor, `lib/announce.js` är animationen när ett projekt startar.
- `projects.mjs` läser `~/.claude/sessions` och slutet av loggarna. Det är inget offentligt format och kan ändras av en uppdatering.
- `helper.ps1` läser ljud, omslag och mikrofon och utför knapparna.

## Testat och inte testat

- Testat i webbläsaren på datorn: alla sidor, svep, flera skins, nattläge, svenska, egen font, byggarens API och att fel filer nekas.
- Notiserna för nytt och klart projekt är testade med påhittade sessioner, och animationen i webbläsaren.
- Inte testat: telefonen, tid kvar med en riktig låt, att skapa och radera saker genom att klicka i byggaren.

## Kvar

- Prova på telefonen, sedan push.
- Telefonen ska öppna panelen automatiskt när datorn startar (inte undersökt).

## Bra att veta

- Ändringar i `server.mjs`, `builder.mjs`, `projects.mjs` och `helper.ps1` kräver att servern startas om. Resten laddas om av sig självt.
- Testa med en kopia av projektet och en egen `key.txt` på port 8399, så att den riktiga nyckeln aldrig behöver läsas.
