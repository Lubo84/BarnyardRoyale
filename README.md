# Barnyard Royale

[Play Barnyard Royale](https://lubo84.github.io/BarnyardRoyale/)

A solo farmyard battle royale with 39 bots, nine districts and a ten-minute limit. Choose Hamish, Rocco or Angus and try to keep your suit clean.

## The County Fair update · v2.1

Follow the festival arches to find all nine districts. Press **M** or tap the radar, then select a destination. The blue arrow points towards your pin and shows the distance in metres. Select the pin again to clear it. The dotted line shows a bearing, so watch for buildings along the way.

Each district has a different emblem. Look for the crown at the ranch, the apple in the orchard and the snowflake at Frost Mill. Try a three-stop run before the storm reaches you.

## Playtesting

After a round, pick one change to test in the next version. Include the agent, what happened and the build number so the next test can check the same thing. Keep player feedback in a private message.

## Development

The game is a static site. Run `python3 -m http.server 8000 --directory docs` and open http://localhost:8000 in your browser. Test the rules with `node engine/test.mjs` on Node 24 or later. The WebAssembly fallback is prebuilt. After changing its C source, rebuild with `sh engine/build.sh` using Zig 0.13.

The game keeps wins and sound preferences in the current browser. No accounts or player database are required.
