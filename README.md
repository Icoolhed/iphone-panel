# iphone-panel

An old iPhone as a small desk display for a Windows PC, in a 3D printed stand. A homemade take on the Corsair Xeneon Edge.

The PC serves a web page on the local network and the phone shows it full screen. It shows the clock, GPU, CPU and memory load, and the current track, with buttons for music and volume. No jailbreak or app is needed.

## Start

Needs Windows and Node 22 or newer. There is nothing to install. GPU figures need an NVIDIA card.

```
node server.mjs
```

It prints the address to open on the phone. In Safari, choose Share, then Add to Home Screen, and open it from there to get full screen. Set Auto-Lock to Never.

The address holds a key, stored in `key.txt` and made on first start. Anyone on the network with that address can see the figures and press the buttons. Traffic is plain HTTP, so use it at home only. `node server.mjs 127.0.0.1` keeps it on the PC.

To start it hidden every time you sign in to Windows, run `powershell -ExecutionPolicy Bypass -File autostart.ps1`. Add `-Remove` to undo.

## Builder

Open http://localhost:8377/builder on the PC to change pages, widgets, skins, language and font. Changes are saved at once and the phone reloads by itself. It only answers on the PC itself.

## Pages, widgets and skins

Swipe sideways to change page, and up or down in the middle of the screen to change skin. The phone remembers both.

- `pages/`: in name order. A `.json` file is a page of up to 8 widgets; a `.js` file like `01-clock.js` is a page written in code.
- `widgets/`: one JSON file each, with `label`, `color`, `icon` (an SVG path on a `box` x `box` grid) and one of `open`, `key`, `do`, `minutes` or `show`.
- `skins/`: CSS with the colors.
- `icons.json`: the icons the builder offers, from [Phosphor](https://phosphoricons.com) (MIT) and [Simple Icons](https://simpleicons.org) (CC0; the logos belong to their owners).

## Stand

`stand/` has the print files, for an iPhone 12 without a case in the V of an LG UltraGear monitor foot. PETG, no supports.

- `v-test.3mf`: a light test of the back edge and its two tall stops, with a line every 5 mm. Print this first, in a light color.
- `iphone-stand-plate-1.3mf`: the stand, black with a red line (two filaments).
- `iphone-stand-plate-2.3mf`: the charging plate.
- `iphone-stand-all.3mf`: both of the above in one print.

The full stand has not been printed yet; the second test piece fits the foot. A first flat test piece showed that the monitor foot floats above the desk, so the stand got two 35 mm stops at the back. `stand/model/` has the source in Partdown.

`deploy.sh`, `docs/` and `tests/` come from the repo template and are not used here.
