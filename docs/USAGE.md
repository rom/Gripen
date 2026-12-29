# Usage

## Options

Every option works in three places. Later ones win: configuration file,
environment, command line.

```bash
bin/gripen -config my.json -port 9000
```

```bash
GRIPEN_PORT=9000 bin/gripen
```

| Option | In the file | Default | |
|---|---|---|---|
| `-config` | | | JSON configuration file |
| `-listen` | `listen` | `127.0.0.1` | address; `0.0.0.0` or `::` for the network |
| `-port` | `port` | `8080` | |
| `-data-dir` | `dataDir` | `data` | where the high scores are kept |
| `-tls-cert`, `-tls-key` | `tlsCert`, `tlsKey` | | both together turn on HTTPS |
| `-redirect-port` | `redirectPort` | `0` | plain HTTP port that sends visitors to HTTPS |
| `-acme-webroot` | `acmeWebroot` | | Let's Encrypt challenges on that port |
| `-language` | `language` | the browser's | `en`, `sv` or `uk` |
| `-theme` | `theme` | `night` | `night` `day` `splinter` `amber` `contrast` |
| `-difficulty` | `difficulty` | `normal` | `supereasy` `easy` `normal` `hard` `superhard` `insane` |
| `-quality` | `quality` | `auto` | `low` `medium` `high` `ultra` |
| `-unlock-all` | `unlockAll` | off | all missions open from the start |
| `-demo` | `demo` | off | start with the demo and repeat it, for exhibitions |
| `-demo-after` | `demoAfter` | `1m30s` | idle time in the menu before the demo; `0s` = never |
| `-frame-ancestors` | `frameAncestors` | `'self'` | sites that may show the game in a frame |
| `-allowed-hosts` | `allowedHosts` | all | accepted host names |
| `-trust-proxy-headers` | `trustProxyHeaders` | off | believe `X-Forwarded-For` … |
| `-trusted-proxies` | `trustedProxies` | this machine | … from these networks |
| `-score-rate` | `scoreRate` | `20` | scores per client and minute |
| `-read-timeout` `-idle-timeout` `-shutdown-timeout` | `readTimeout` … | `15s` `2m` `10s` | |
| `-log-level` `-log-json` `-access-log` | `logLevel` `logJSON` `accessLog` | `info` | |
| `-sandbox`, `-sandbox-strict` | `sandbox`, `sandboxStrict` | on, off | see [SECURITY.md](SECURITY.md) |
| `-user`, `-group` | `user`, `group` | | switch to these when started as root |
| `-static-dir` | `staticDir` | | serve the client from a directory, for development |

`-print-config` shows what applies, `-check-config` validates it, `-healthcheck`
asks a running server whether it is well, and `-version` tells the version.
[configs/gripen.json](../configs/gripen.json) lists every setting. Unknown
names in the file are errors, so typing mistakes do not pass unnoticed.

Language, theme, difficulty and quality are starting values. Each player's own
choices are kept in their browser and win.

## Playing

The game explains itself under **Help**, in all three languages, with the keys you
have chosen. The short version:

1. **Fly** → country, aircraft, difficulty, campaign, mission. The briefing
   shows the plan and lets you change every weapon.
2. Move the mouse; the aircraft flies towards the circle. The purple marker on
   the heading scale points to the next objective.
3. `T` picks a target, `E` and `R` a weapon. Fire with `Enter` when the display
   says LOCKED.
4. `C` drops flares when the warning sounds. Turn across the missile's path.
5. `U` puts out the refuelling probe, `G` the landing gear. `O` hands the
   aircraft to the autopilot, which can also refuel and land.
6. `Q` gives orders to your wingman.

The first two missions of each campaign are open. Each one you finish opens the
next. Flight school has three short lessons and is the place to start.

## Free flight and instant action

The second entry in the menu is for flying without a campaign. **Free flight** has
no enemies and no end. **Instant action** sends the enemies you choose, in waves.
Place, weather, armament, start and wingmen are yours to decide. Country, aircraft
and difficulty are the ones chosen under **Fly**. These flights, and your own
missions, give no medals and do not count for the top 10.

## The mission editor

1. Choose place and weather under **Setting**. The map shows the real landscape,
   with roads, railway, towns and airfields. **Landscape** picks another version.
2. Choose a unit under the map, press **Place on the map** and click. Ships need
   water, vehicles need land, and bridges go where the bridges are.
3. Select a unit to change it: number, altitude, when it arrives and where it goes.
   Drag it to move it.
4. Give it a **task for the pilot**: destroy, stop before it arrives, identify, jam
   or protect. The objectives follow from the tasks. You can add a landing at the
   end or a time to hold out.
5. **To the briefing** tries the mission. Back in the editor everything is still there.

On the keyboard the arrow keys move a cross on the map, `Shift` makes the steps
longer, `Enter` places or selects and `Delete` removes.

**Save** keeps up to 60 missions in the browser. **Share or open** shows the mission as
text, to send to somebody, download as a file, or paste to open somebody else's.
Nothing is sent to the server.

## Settings

- **Game:** language, difficulty, country, aircraft, paint, flight assistance, units, films, subtitles
- **Appearance:** text size, theme, colour and size of the head-up display, graphics quality, field of view, camera shake
- **Sound:** volumes for music, effects and radio
- **Controls:** mouse as aim or as stick, sensitivity, inverted pitch, touch controls, left-handed, vibration
- **Keys:** everything can be moved

If the picture stutters, lower the quality; `auto` also lowers the resolution
by itself. A new quality level applies from the next mission.
