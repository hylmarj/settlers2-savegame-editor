# Offline bzip2 codec

The editor embeds **libbzip2 1.0.8** by Julian Seward under the [bzip2 license](LICENSE).
The original sources come from [the upstream release](https://sourceware.org/pub/bzip2/bzip2-1.0.8.tar.gz).
The editor-specific C adapter, header and build script are covered by the [project MIT license](../../LICENSE).

The base64 string in `module.ts` contains an import-free WebAssembly module.
Vite includes it directly in the offline HTML. The editor compiles the module
only when reading or writing a compressed RttR save. Each call creates a
fresh instance, bounds the input and output sizes, then copies the result
out of the instance. The module has no network, filesystem or other host
bindings. A host policy must allow WebAssembly compilation.

The editor accepts one complete stream per payload. The C adapter uses the
streaming decoder to check both the end marker and the number of unconsumed
bytes. Rejecting trailing bytes avoids silently discarding data on export.
The maximum linear memory per call is 80 MiB. This covers the 32 MiB raw
limit, compressed buffer, codec workspace and stack.

## Reproducing the module

Normal builds and tests use the checked-in module. To reproduce it, use
Debian 13 with clang-19 and lld-19 (both 19.1.7-3+b1), GNU coreutils and tar.
Run the following from the repository root in a clean checkout.

```sh
curl -fSsL https://sourceware.org/pub/bzip2/bzip2-1.0.8.tar.gz -o /tmp/bzip2-1.0.8.tar.gz
sh third-party/bzip2/rebuild.sh /tmp/bzip2-1.0.8.tar.gz
git diff --exit-code -- third-party/bzip2/module.ts
npm test -- tests/unit/bzip.test.ts
```

The script verifies the archive SHA-256 before extraction and compiles the
unmodified library with file I/O disabled. Different compiler versions may
produce different machine code. Review the adapter and the upstream changes
before updating the checksum or the checked-in binary.
