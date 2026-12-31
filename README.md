# Dotdeck

<img src="docs/logo.svg" alt="Dotdeck" width="420">

An old iPhone as a small desk display for a Windows PC, in a 3D printed stand. A homemade take on the Corsair Xeneon Edge.

![Four pages: the moon and the time, the computer's load, the mixer, and the days of the year](docs/pages.png)

The PC serves a web page on the local network and the phone shows it full screen. No jailbreak or app is needed.

- **Shows** clocks in many styles, computer load, weather, what is playing, GitHub activity and more.
- **Controls** music, volume, programs, shortcuts and timers, and in SteelSeries Sonar each channel, ChatMix and which headphones the sound goes to.
- **Is yours to change** in a builder on the PC: pages, layout, colors, about 140 fonts, 1,700 icons, moving backgrounds and 13 languages.
- **Starts with a show**: fifteen animations that become the time and then the page, or films of your own.
- **Spares the screen**: it goes black when nobody is there.

## Start

Needs Windows and Node 22 or newer. There is nothing to install. GPU figures need an NVIDIA card.

```
node server.mjs
```

It prints the address to open on the phone. In Safari, choose Share, then Add to Home Screen, and open it from there to get full screen. Set Auto-Lock to Never.

The address holds a key, stored in `key.txt` and made on first start. Anyone on the network with that address can see the figures and press the buttons. Traffic is plain HTTP, so use it at home only. `node server.mjs 127.0.0.1` keeps it on the PC.

To start it hidden every time you sign in to Windows, run `powershell -ExecutionPolicy Bypass -File autostart.ps1`. Add `-Remove` to undo. It makes a task in Windows, which starts at once instead of after all other programs.

To use it away from home, put [Tailscale](https://tailscale.com) on the PC and the phone and run this in PowerShell on the PC:

```
tailscale serve --bg --https=8447 --set-path=/k http://127.0.0.1:8377/k
```

Then http://localhost:8377/builder/phone shows the address as a code to scan. With `/k/me` at the end instead of the key, the address opens the panel only for the Tailscale account that owns the PC. The builder cannot be reached this way. Never open the port to the internet.

## Builder

Open http://localhost:8377/builder on the PC to change pages, widgets, skins, language and font. Changes are saved at once, and the phone fades over to them within a second or two. It only answers on the PC itself.

Pull a widget in the preview to move it and pull its corner to resize it. The arrow keys do the same, with Shift to resize. **Save for later** keeps a widget with its look, ready to add to any page. When the server's own code has changed, the builder shows a Restart button.

## Pages, widgets and skins

Swipe sideways to change page, and up or down in the middle of the screen to change skin. The phone remembers both, and the builder always shows the same page, skin and background as the phone: change one and the other follows (`lib/look.js`).

A page can have a skin of its own: choose it under Colors in the builder. Swiping up or down on that page then changes only that page. The eye on the open page's tab hides it on the phone, also for the page of a project. Hidden pages are gathered under the others, and you can still change them there.

- `pages/`: shown in the order you have pulled them to in the builder. A `.json` file is a page of widgets. Without `layout` it arranges up to 8 widgets by itself. With it, each widget has `at` (column, row, width and height on 12 columns and 6 rows) and may have `look`, `color`, `align`, `font`, `digits` (other number signs, such as `han`), `sep` (between the numbers of a clock) and `move` (the animation). A `.js` file is a page written in code.
- `widgets/`: one JSON file each, with `label`, `icon` (an SVG path on a `box` x `box` grid) and one of `open`, `key`, `do`, `minutes` or `show`.
- `skins/`: CSS with the colors, and if you like fonts, a moving background, bars, frames behind the widgets and a screen of lines or dots. All of it can be set in the builder, and "Surprise me" makes a new one.
- `languages/`: the words and the date format, one file per language. The builder can edit, copy and delete them.
- `fonts/`: put `.ttf`, `.otf` or `.woff2` files here, or add them in the builder. `library/` holds 128 free fonts with their licences, and `built-in.json` lists the ones the iPhone already has.
- `sonar.mjs`: reads and changes the channels in SteelSeries Sonar, for the mixer and the volume widgets that follow a channel.
- `saved.json`: the widgets you saved for later in the builder, with their looks.
- `icon-library.json`: every icon the builder's search finds, from the same two places.
- `icons.json`: the icons the builder offers first, from [Phosphor](https://phosphoricons.com) (MIT) and [Simple Icons](https://simpleicons.org) (CC0; the logos belong to their owners).

The GitHub widgets need the [GitHub CLI](https://cli.github.com), signed in on the PC (`gh auth login`). They show the account it uses, private contributions included, and update every five minutes.

The Claude widgets show how much of the week's limit is used and when it runs out at the pace of the last day. Claude Code tells other programs neither, so this is an estimate: type in the percentage from Claude's usage card once in the builder (pick one of the widgets), and the panel counts on from there with the token counts in Claude Code's logs on this PC. It takes only counts, times and model names from them. Use on claude.ai or other devices is not seen until you type in a new percentage.

Behind the pages there are dots drawn by `lib/field.js` (waves, contour lines, a planet, what the computer plays), which follow the computer's load and take their color from the skin's `--line`, or films. A film is an mp4 in `films/`, and its file name is its name. Only the black hole is in the repository ([NASA's Goddard Space Flight Center/Jeremy Schnittman](https://svs.gsfc.nasa.gov/13326/)). The others come from [Mixkit](https://mixkit.co/free-stock-video/), whose license does not let anyone pass the files on, so fetch your own: about 16 seconds, 1688 by 780, dark, and with the end faded into the beginning. A page that asks for a film you don't have gets contour lines. There is also the cover of the song, the earth or the sun right now, and your own pictures and films, which are kept in `pictures/`.

Under Shuffle in the builder, skins and backgrounds can change by themselves, each at its own pace, from all of them or only the ones with a heart. A shuffled background is on every page except the projects' own and the pages where you have chosen one yourself, and pages with their own skin keep it.

When the computer or the panel starts, thousands of grains move through a small world, become the time and leave again, and settle as the page and skin you had last: its picture and its clock, dot by dot (`lib/start.js`, drawn with WebGL). There are fifteen ways for them to come and go: a new one each time, one that suits the page's background, or always the same. A tap skips it, and it can be turned off in Settings, where one button also shows them all in a row.

Your own films can be start animations too: drop one in `starts/`, and a few seconds later it is cut to the phone's screen, without sound and black edges, and in the list in Settings. It ends by falling apart into the page. A film in `rests/` plays when the screen goes black, because you are away or because the computer went to sleep or was turned off. The finished ones are in `ready/`, where you delete or rename them, and the originals are moved to `done/` (`reels.mjs`, needs [ffmpeg](https://ffmpeg.org)). None of them follow with git.

A new, empty page can start from a ready-made one (`presets.json`).

What is fetched from the internet, and only while a widget or background uses it:

- Weather and air quality from [Open-Meteo](https://open-meteo.com) (CC BY 4.0).
- The earth: NOAA / NESDIS Center for Satellite Applications and Research (GOES-19). The sun: courtesy of NASA/SDO and the AIA, EVE, and HMI science teams.
- Ping connects to Cloudflare's 1.1.1.1.

The moon's surface is NASA's map from the [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720). `sound.ps1` measures how loud 24 pitches are in what the computer plays. It only runs while the panel shows them, and saves nothing.

## Sound

The player shows and steers music programs only. It can be the browser instead, or whatever played last: pick the song on a page in the builder, or look under Settings. Play opens Spotify if no music program is open. The sound waves listen to the device Spotify plays on, and otherwise to the one that plays, or to a Sonar channel you choose.

The Today page has the next event, things to do, what is up or down, and a Bambu Lab printer (`life.mjs`):

- The calendar needs a link in iCalendar form, such as the public link of an iCloud calendar. Click Next in the builder and paste it.
- The list of things to do is written in the builder and ticked off on the phone.
- Services takes one name and address on each line: `host:port` or a web address.
- The printer is found by itself on the same network. It needs the access code on its screen, and is only read.

The link and the code are kept in `private.json`, which is not in the repository.

Mute silences every device that plays, since programs like SteelSeries Sonar give each kind of sound a device of its own. The mixer, ChatMix and the single channels need Sonar in its classic mode, not streamer mode. Pull a channel up or down, or tap it to mute. Pull a channel up by its name to open its sound. One button goes between bass, voice, treble and boost and the bands of the equalizer (chat and mic have no boost in Sonar), and the star shows Sonar's presets with your favourites first. A page with the mixer does not change skin when you swipe up or down, and its text is always in the phone's own font. Pull it down by the name, or tap the arrow, to go back. A high boost can make loud parts of the music duck. ChatMix is pulled by its knob, and a tap sets it back to the middle. The Headphones button moves all of Sonar's channels between two devices with one tap, and shows which one is used. Choose the two and name them in the builder. Sonar's interface is not a public one, so an update can break this part.

The headphones button goes between two outputs in Sonar. Each remembers its own volumes, chat mix and equalizer, kept in `ears.json` on the PC.

## Discord

The Discord page shows your voice channels and who is in them, and has buttons to mute, deafen, turn on the camera, share the screen and leave. It talks to the Discord program on the PC and needs an application ID of your own: make an application in the [developer portal](https://discord.com/developers/applications) with the redirect `http://localhost`, write its ID in the builder, and say yes in Discord. The panel can go to the page by itself when you join a call.

## Vibration

Buttons and sliders give a small tick on an iPhone. It can be turned off under Settings.

## Sparing the screen

An OLED screen wears where it shows the same thing for a long time. After 10 minutes without use of the PC or the panel, the screen goes black but for a dim clock that moves each minute, and two hours later that goes out too. The first touch only wakes it. The time is under Settings in the builder. Everything also moves a few pixels each minute. Keep the phone's brightness low as well.

## Project pages

A real project can have a page of its own, designed for it. Claude Code makes one when a project starts, with the skill `panel-page` in `~/.claude/skills`. When a new page appears, its name takes over the screen for a few seconds and the panel goes there. The page hides after three days without changes. The builder's Projects tab can keep it, hide it, or turn the takeover off.

A page is a folder in `projects/`:

- `meta.json`: `title`, and `session` (a Claude Code session id) or `match` (a pattern for the session's name). With `needs`, a folder such as `~/GitHub/skybreak`, the page is only there on a computer that has it.
- `page.js`: a module like `projects/skybreak/page.js`. Its update function gets the project's data as the first argument.
- `data.json`: anything the page shows. `steps` is a list of `{ "text", "state", "note" }` with `done`, `now` or `left`, and `pictures` is `{ "id": { "file", "text" } }`, where a file can also be an mp4. `data.mjs` can be used instead, to read figures the project already keeps.

A project can do more than fill in a page:

- **Its own files**: anything in its folder, such as pictures, fonts, 3D models or code, through `ctx.file('name')`.
- **Its own background**: one of the panel's by name, or a shader of its own with `ctx.background({ shader })`.
- **Its own colors**: `ctx.colors({ bg, text, line })`, for its page only.
- **Its own widgets**: `widgets/<name>.json`, and `widgets/<name>.js` if it draws itself. They get a group with the project's name in the builder and can be put on any page.

`projects.mjs` adds `working`, `since`, `helpers` and, if the data has none, the steps of the session's plan. It reads the files Claude Code keeps in `~/.claude`, which are not a public format, so an update can break that part. `projects/skybreak/` is an example. It cuts short clips from the films on Skybreak's status page with ffmpeg and keeps them in `clips/`. The other project folders and the clips are not in git.

## Stand

`stand/` has the print files, for an iPhone 12 without a case in the V of an LG UltraGear monitor foot. PETG, no supports.

- `v-test.3mf`: a light test of the back edge and its two tall stops, with a line every 5 mm. Print this first, in a light color.
- `iphone-stand-plate-1.3mf`: the stand, black with a red line (two filaments).
- `iphone-stand-plate-2.3mf`: the charging plate. It has no room for a charger, so use it with a cable.
- `iphone-stand-magsafe-plate.3mf`: the same plate with a seat for a MagSafe puck, 56 mm wide and 5.3 mm thick. Printed, and it charges the phone in the stand.
- `iphone-stand-all.3mf`: both of the above in one print.

The full stand is printed and fits the foot. A first flat test piece showed that the monitor foot floats above the desk, so the stand got two 35 mm stops at the back. `stand/model/` has the source in Partdown.

`deploy.sh`, `docs/` and `tests/` come from the repo template and are not used here.
