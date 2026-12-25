# Handoff, 2026-12-25

Grenen `sidor-och-skins`. Inget är pushat: först ska Isak prova på telefonen och säga ja.

## Gjort

- Sidor, widgets och skins är egna filer. Sidor byts med svep i sidled, skin med svep upp eller ner.
- Svepen följer fingret. En markör visas bara vid svep.
- 5 sidor (clock, Controls, Media, Work, System), 30 widgets, 6 skins (red, amber, ice, mint, mono, rose).
- Byggaren på http://localhost:8377/builder: sidor, widgets, skins, språk (engelska, svenska) och font.
- Allt är på engelska som standard.

## Så hänger det ihop

- `server.mjs` serverar panelen på `/k/<nyckel>` och bygget av en förhandsvisning på `/builder/preview`.
- `builder.mjs` och `builder.html` är byggaren. Den svarar bara på datorn, och sparar bara när anropet kommer från dess egen sida.
- `index.html` är skalet (svep, skins, omladdning), `lib/buttons.js` ritar widgetsidor, `pages/01-clock.js` är klocksidan.
- `helper.ps1` läser ljud och mikrofon och utför knapparna.

## Testat och inte testat

- Testat i webbläsaren på datorn: sidbyte, skinbyte, byggaren (öppna, byta sida och skin, byta namn) och att utomstående anrop nekas.
- Inte testat: känslan på telefonen efter de senaste ändringarna, att dra om ordningen i byggaren, att skapa och radera saker där, och de flesta nya knapparna (Calculator, Files, Emoji med flera).

## Kvar

- Prova på telefonen, sedan push.
- Telefonen ska öppna panelen automatiskt när datorn startar (inte undersökt).
- Hållaren är inte utskriven.

## Bra att veta

- Skriptändringar i `index.html` ska provas i webbläsaren: `node --check` missade att en omskrivning tagit bort två funktioner.
- Testa med en kopia av projektet och en egen `key.txt` på port 8399, så att den riktiga nyckeln aldrig behöver läsas.
