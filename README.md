# Gripen

**Fly the Saab JAS 39 Gripen, in your browser.**

![The cockpit of a 39E over southern Finland](docs/images/cockpit.jpg)

One aircraft for everything: scramble from a road, share what a GlobalEye sees,
refuel in the air, stop a tank column and land on the same road again. You fly
for Sweden, Ukraine or NATO through twenty-one campaigns and 108 missions, or
make your own in the mission editor.

| | |
|---|---|
| ![Menu](docs/images/menu.jpg) | ![Briefing](docs/images/briefing.jpg) |
| ![Outside view](docs/images/chase.jpg) | ![Refuelling](docs/images/refuel.jpg) |
| ![The briefing room](docs/images/room.jpg) | ![Inside the radar aircraft](docs/images/cabin.jpg) |
| ![The three displays of a 39C](docs/images/cockpit-c.jpg) | ![Night vision](docs/images/night.jpg) |
| ![The hangar](docs/images/hangar.jpg) | ![On a phone, in Swedish](docs/images/phone.jpg) |

## Start

You need [Go](https://go.dev) 1.25 or later to build it, and nothing at all to run it.

```bash
make build
```

```bash
bin/gripen
```

Open <http://localhost:8080>. To let others on your network play:

```bash
bin/gripen -listen 0.0.0.0 -port 9000
```

The result is one static file with the whole game inside.

## The campaigns

| Campaign | |
|---|---|
| **Flight school** | Three lessons: weapons, air refuelling, landing on a road |
| **Finland** | Road bases, Finnish Hornets and an armoured thrust in the south-east |
| **North-east Finland** | Snow, darkness, a railway and bombers over the Arctic |
| **Arctic Norway** | Submarines, the Northern Fleet and bombers that sleep by the polar sea |
| **Åland** | Thousands of islands, a ferry, mines and men without badges |
| **St Petersburg** | Radars, S-400, shipyards, a power station and the bomber base |
| **Gotland** | A landing fleet, paratroops and a GlobalEye to protect |
| **The Danish straits** | Tankers without a flag, cables on the seabed, the bridge and Bornholm |
| **The Baltic states** | Drones, Danish F-35s, a shadow fleet and one long night |
| **Polish air policing** | Scrambles and identification, until they open fire |
| **Kaliningrad** | Missile batteries, the Baltic Fleet and one railway in |
| **Romania and Moldova** | Drones along the Danube, drifting mines and a flight to Chișinău, with Typhoons and Rafales |
| **Donbas** | Tank attacks and drones over the steppe, with a Ukrainian Saab 340 Erieye |
| **Crimea** | Airfields, the fleet and the bridge |
| **Kyiv** | Drones over the capital, the long column and the airfield at Hostomel |
| **Kharkiv and Kursk** | Glide bombers, a border town, and an escort where you carry the jammer |
| **Kherson** | A river to cross, the Antonivka bridge and Snake Island |
| **The Black Sea** | Grain ships, sea mines, the harbour of Odesa and a flagship |
| **The Sea of Azov** | The garrison in the steelworks, the coast railway and a convoy in shallow water |
| **Zaporizhzhia** | A power station to protect, trenches, hidden artillery and the road to the south |
| **Belarus** | Launch sites in the forest and something that is hard to see |
| **The Suwałki corridor** | Tanks from both sides, sixty-five kilometres apart |

Apart from flight school they have five missions each. All of them are fiction.

Without a campaign there is more to do:

- **Free flight:** choose place, weather, armament and company, and fly where you like.
- **Instant action:** choose what you want to meet, how much of it and in how many waves.
- **Mission editor:** place units on the map of any theatre, give them destinations and tasks, fly it, and share the mission as text or a file.

![The mission editor](docs/images/editor.jpg)

## What is in it

- **Four aircraft:** Gripen C and D with three displays, E and F with one wide display, a longer radar reach and an infrared sensor.
- **More than 40 weapons and pods** to hang where you like: Meteor, AMRAAM, IRIS-T, Brimstone, Taurus, RBS 15, laser and satellite bombs, rockets, mine capsules, naval mines, jammers, decoys and tanks.
- **A datalink:** targets that the Erieye, the GlobalEye, a wingman or a controller on the ground can see are on your map, and you can fire at them with your own radar silent.
- **Air refuelling, road bases, landings** and an autopilot that can do them for you.
- **Electronic attack:** the Arexis pod blinds the radars ahead of you, for yourself and for those who fly behind you.
- **Allies:** Finnish F/A-18s, Danish and Norwegian F-35s, British Typhoons, French Rafales, Swedish, Polish and Ukrainian aircraft. They take orders.
- **Targets in the air:** Su-24 to Su-57, MiG-29, MiG-31 and MiG-35, Tu-22M3, Tu-95 and Tu-160, helicopters, cruise missiles and drones.
- **Targets below:** tanks, carriers, fuel trucks, artillery, command posts, depots, airfields, bridges, trains, power stations, harbours and warships.
- **People:** animated pilots, technicians, controllers and soldiers in films, on the radio and on the ground.
- **Six difficulties**, from super easy to insane, with a top 10 for each.
- **English, Swedish and Ukrainian**, with recorded radio speech in all three. Choose with the flags in the corner.
- **Mouse, keyboard, gamepad and touch.** Phones, tablets and 4K televisions. Every key can be changed, and there are five themes.
- **Music for every mission**, demo mode, a hangar and built-in help.

## Controls

| | Keyboard | Mouse | Gamepad |
|---|---|---|---|
| Fly | arrow keys, `A` `D` rudder | move | left stick |
| Throttle | `W` `S` | wheel | d-pad up, down |
| Gun | `Space` | left button | right trigger |
| Release weapon | `Enter` | right button | A |
| Choose weapon | `E` `R`, `1`–`5` | | X |
| Next target, closest threat | `T`, `X` | middle button | Y, left shoulder |
| Flares | `C` | | B |
| Orders to the wingman | `Q` | | right shoulder |
| Landing gear, air brakes | `G`, `B` | | d-pad left, right |
| Refuelling probe, autopilot | `U`, `O` | | |
| Radar on or silent | `Y` | | |
| View, night vision, map | `V` `N` `M` | | |
| Pause, help | `Esc`, `F1` | | Start |

## Documentation

- [Installation](docs/INSTALL.md): building, systemd, Docker, HTTPS, the arcade launcher
- [Usage](docs/USAGE.md): options, configuration file, playing
- [Architecture](docs/ARCHITECTURE.md): how it is built, and how to add missions
- [Security](docs/SECURITY.md): the sandbox and the hardening
- [Credits](docs/CREDITS.md): what others made

It works on its own and in the [arcade launcher](https://github.com/rom/arcadelauncher).

## Licence

GPL version 3, see [LICENSE](LICENSE). Bundled material by others is listed in the credits.
