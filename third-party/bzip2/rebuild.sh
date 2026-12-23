#!/bin/sh
# Rebuild the vendored, import-free codec from an authenticated release archive.
set -eu
archive=$(realpath "${1:?Supply the path to bzip2-1.0.8.tar.gz}")
cd "$(dirname "$0")"
printf '%s  %s\n' ab5a03176ee106d3f0fa90e381da478ddae405918153cca248e682cd0c4a2269 "$archive" | sha256sum --check
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
tar -xzf "$archive" -C "$work"
source_dir="$work/bzip2-1.0.8"
# Keep the C sources outside the repository. No compiler is needed by npm ci.
clang-19 --target=wasm32 -std=c99 -O3 -fwrapv -fno-strict-aliasing -mbulk-memory \
    -nostdlib -ffreestanding -DBZ_NO_STDIO -I. -I"$source_dir" \
    -Wl,--no-entry,--strip-all,--max-memory=83886080,--export-memory \
    -Wl,--export=malloc,--export=encode,--export=decode \
    bridge.c "$source_dir"/blocksort.c "$source_dir"/bzlib.c "$source_dir"/compress.c \
    "$source_dir"/crctable.c "$source_dir"/decompress.c "$source_dir"/huffman.c \
    "$source_dir"/randtable.c -o "$work/codec.wasm"
{
    printf 'export default "'
    base64 -w 0 "$work/codec.wasm"
    printf '";\n'
} > module.ts
