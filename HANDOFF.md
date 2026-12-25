# Handoff, 2026-12-25

Repot är publikt sedan 2026-12-25. `main` och `sidor-och-skins` är på samma version. Egna sidor och widgetar är inte incheckade.

## Gjort

- Sidor: clock, Skybreak, Controls, Media, Work, System, GitHub. Alla är ritade som klocksidan: svart, stora siffror, tunna streck, en linje. Efter sista sidan kommer den första.
- Media har skivomslag, tid kvar och volymstapel. System har kurvor för de senaste 90 sekunderna.
- GitHub visar bidrag, dagar i rad och öppna pull requests. Siffrorna läses med `gh` var femte minut (`github.mjs`).
- Riktiga projekt får en egen sida i `projects/<namn>/`, gjord för projektet. Skybreak är den första. En ny sida tar över skärmen några sekunder.
- Skillen `panel-page` i `~/.claude/skills` beskriver hur Claude gör en sida, och en rad i `~/.claude/CLAUDE.md` säger när.
- 12 språk, cirka 140 fonter (110 följer med i `fonts/library/`) och egna fontfiler. Allt ändras i byggaren under Settings, även orden.
- Widgetar flyttas och ändrar storlek direkt i byggarens förhandsvisning (12 kolumner, 6 rader), och har egen stil, färg och sida. Klocksidan är också en vanlig sida nu.
- Byggaren visar ändringar direkt och sparar i bakgrunden. När serverns kod har ändrats visar den en Restart-knapp.
- Rött nattläge på valda tider, som StandBy på iPhone.

- Telefonen laddas aldrig om vid ändringar, utan tonar över (`apply` i `index.html`). Den laddas bara om när `index.html` eller `lib/` ändras.
- Rörliga prickar bakom sidorna (`lib/field.js`) följer datorns belastning, trycken och svepen.
- Skybreak visar klipp ur spelets filmer. De klipps med ffmpeg till `projects/skybreak/clips/`.

- Klockan har tio utseenden (bland annat timmar över minuter, sekunder, millisekunder, analog och kinesiska ord), val av tecken mellan siffrorna, animation, typsnitt och siffror (`clock`, `swap` och `SCRIPTS` i `lib/buttons.js`).
- 18 kinesiska typsnitt. Filerna innehåller bara tecknen som panelen visar. Nya kinesiska ord kräver att typsnitten hämtas om med de tecknen.
- Fler widgetar: volymreglage, tidtagarur, nedräkning, anteckning, kalender, väder (Open-Meteo, bara ortens namn skickas), andra tidszoner, nätverk, disk och Windows-kommandon.
- Vädret visar bara temperaturen, men `look` kan lägga till högsta och lägsta (`range`) eller himlen i ord (`outlook`). Nya väderwidgetar utan egen ort följer väderwidgeten (`places` i `server.mjs`).
- Fler widgetar: kommande timmar, kommande dagar, solens bana, månen med rätt fas, känns som, regn, vind, luftkvalitet, ljudstaplar, årets prickar, egen bild, ping, VRAM och grafikeffekt.
- Fler bakgrunder i `lib/field.js` (läge under 10 är prickar, från 10 mjuka), plus jorden och solen just nu, låtens omslag och egna bilder och filmer (`backdrop` i `index.html`, `pictures/`).
- Varje bakgrund är ett eget litet grafikprogram som görs i förväg (`prepare`), och bakgrunder tonar över vid sidbyte. Kurvornas historik ligger i servern (`state.past`).
- `sound.ps1` lyssnar på datorns ljud, bara medan panelen visar det.
- Färdiga sidor i `presets.json` visas på en tom sida i byggaren.
- Projektsidornas CSS gäller hela panelen. Undvik klassnamn som en projektsida använder, till exempel `sky`.
- Byggaren har Undo (100 steg, försvinner vid omstart), Reset page (`originals.json`), namnbyte på skins, sidor som dras i ordning (`order` i `settings.json`) och sökning bland datorns program.

## Så hänger det ihop

- `server.mjs` serverar panelen på `/k/<nyckel>` och en förhandsvisning på `/builder/preview`.
- `builder.mjs` och `builder.html` är byggaren. Den svarar bara på datorn, och sparar bara när anropet kommer från dess egen sida.
- `index.html` är skalet, `lib/buttons.js` ritar widgetsidor, `lib/announce.js` är animationen när ett projekt startar.
- `projects.mjs` läser `~/.claude/sessions` och slutet av loggarna. Det är inget offentligt format och kan ändras av en uppdatering.
- `helper.ps1` läser ljud, omslag och mikrofon och utför knapparna.

## Testat och inte testat

- Senaste omgången är testad i WebKit på datorn, samma motor som i iPhone: alla sidor, film, svep, tryck, språk- och fontbyte utan omladdning.
- Testat i webbläsaren på datorn: alla sidor, svep, flera skins, nattläge, svenska, egen font, byggarens API och att fel filer nekas.
- Notiserna för nytt och klart projekt är testade med påhittade sessioner, och animationen i webbläsaren.
- Byggaren är genomklickad i Zen (Firefox-motorn): sidor, widgetar, skins, typsnitt, inställningar, ångra och återställ.
- Inte testat: hur mjukt de nya bakgrunderna går på telefonen, telefonen i övrigt, tid kvar med en riktig låt, och att öppnade program alltid lägger sig främst (fungerade i två av försöken, men datorn användes samtidigt).

## Kvar

- Prova på telefonen.
- Telefonen ska öppna panelen automatiskt när datorn startar (inte undersökt).

## Bra att veta

- Ändringar i `server.mjs`, `builder.mjs`, `projects.mjs` och `helper.ps1` kräver att servern startas om. Resten laddas om av sig självt.
- Testa med en kopia av projektet och en egen `key.txt` på port 8399, så att den riktiga nyckeln aldrig behöver läsas.

## Sparing the screen, and movement that never turns back

- The phone goes black, but for a dim clock that moves each minute, when neither the computer (`idle` in `helper.ps1`) nor the panel has been used for `rest` minutes (`settings.json`, 10 if empty, `off` for never). The first touch only wakes it. A timer that ends wakes it too.
- In `lib/field.js`, never multiply `t` by something that changes with time or load. The product jumps, and further the longer the panel has been on. Add it up instead, like `fall`, or use a sum whose slope is always positive, like the rain.
- Animations for numbers: simple ones are two states in `MOVES`, the others are functions in `SHOWS` (`lib/buttons.js`). Their names are in `MOVES` in `builder.html`.

## PlayStation

- `psn.mjs` läser nivå, platina, speltid och spelet just nu från Sonys inofficiella apptjänst. `psn-login.mjs` loggar in; bara förnyelsenyckeln sparas, i `~/.secrets/psn.json`. Läs aldrig den filen.
- Widgetar `ps-*`, sidan `27-playstation.json` och en färdig sida i `presets.json`.
- Testat med påhittade svar. Inte testat med ett riktigt konto eller riktiga omslag. Servern måste startas om.
