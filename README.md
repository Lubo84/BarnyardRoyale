# Tommy’s Barnyard Royale

[Play Tommy’s Barnyard Royale](https://lubo84.github.io/BarnyardRoyale/)

Skydive over nine districts in a solo battle against 39 bots or challenge friends at Tommy’s Ranch. Rounds last up to ten minutes. Choose Hamish, Rocco or Angus and try to keep your suit clean.

## Farm utes · v3.2

The solo storm starts closing at 35 seconds. Bots spot you sooner, strafe and shoot in bursts. Neither map gives away opponents. **P** symbols on the full map show fixed parking bays, even if someone has taken the ute.

Walk up to a ute and press **V** or tap **Drive Ute**. Use **W/S** to accelerate and reverse and **A/D** to steer, or push the touch stick. Press **V** again or tap **Exit Ute** to get out. Drivers can take damage and must exit to fire, build or collect items. There are 24 utes across the island and four in friends mode.

## Smoother controls · v3.1

Press **P** or tap **Pause** for the menu. Switch tabs during a solo round to freeze play, then come back to continue automatically. If the browser releases the mouse, click back into the game to aim or use the arrow keys. In friends mode keep the host tab visible.

Choose graphics in **How to Play** or **Pause**. **Auto** adjusts scene detail and resolution while you play. **Fast** favours responsiveness, and **High** prioritises sharpness. Text and control resolution stay independent of the 3D scene. The setting is saved on this device.

## The Crop Hopper update · v3.0

Ride the flying tractor and its hay wagon. Hit **Space** or tap **Skydive** to jump, then press again to open your patchwork chute. Steer with WASD or the touch stick. The chute opens automatically near the ground.

Run over loot to equip it. Press **E** or tap **Swap** to cycle through collected weapons. Number keys **1–4** select the Corn Blaster, rapid-fire Pea Sprayer, close-range Pumpkin Popper or long-range Carrot Scout. Look for milk to add 50 shield and boots for a 16-second speed boost.

### Play with friends

1. Choose an agent, open **Play with friends** and select **Create room**.
2. Share the invite link or room code privately with up to three friends. Each guest selects **Join room**.
3. Once everyone appears in the Hayloft, the host selects **Start match**. The first player to seven KOs wins. At ten minutes, ties go to health, then distance to the centre.

Friends mode has no bots. Players reboot after each knockout. The host runs the game, so keep the host tab visible and the device awake. The menu and map leave the round running. Leaving as host closes the room.

Room setup uses the public PeerJS service and game traffic uses WebRTC. Direct connections can share network addresses with other players. Invite only people you trust. If the service or network blocks a connection, try a different network or play solo. No chat or microphone is used.

## The County Fair update · v2.1

Follow the festival arches to find all nine districts. Press **M** or tap the radar, then select a destination. The blue arrow points towards your pin and shows the distance in metres. Select the pin again to clear it. The dotted line shows a bearing, so watch for buildings along the way.

Each district has a different emblem. Look for the crown at the ranch, the apple in the orchard and the snowflake at Frost Mill. Try a three-stop run before the storm reaches you.

## Playtesting

After a round, pick one change to test in the next version. Include the agent, what happened and the build number so the next test can check the same thing. Keep player feedback in a private message.

## Development

The game is a static site. Run `python3 -m http.server 8000 --directory docs` and open http://localhost:8000 in your browser. Test the rules with `node engine/test.mjs` on Node 24 or later. The WebAssembly fallback is prebuilt. After changing its C source, rebuild with `sh engine/build.sh` using Zig 0.13.

The game keeps wins and sound preferences in the current browser. No accounts or player database are required.
