#!/bin/sh
set -e
zig cc -target wasm32-freestanding -ffast-math -O3 -fno-stack-protector -nostdlib -Wl,--no-entry -Wl,--export-dynamic -Wl,--strip-all engine/pasture.c -o docs/pasture.wasm
