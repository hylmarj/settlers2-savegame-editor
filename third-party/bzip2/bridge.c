/* MIT. WebAssembly host for one in-memory operation with libbzip2 1.0.8. */
#include <stdlib.h>
#include "bzlib.h"

#define PAGE_SIZE 65536u
#define MEMORY_LIMIT (80u * 1024u * 1024u)

extern char __heap_base;
static unsigned cursor = (unsigned)&__heap_base;

/**
 * Allocate from the instance-local arena. Each instance handles one stream.
 * The linker also caps the linear memory at 80 MiB as a second boundary.
 * @param size Requested byte count.
 * @return Aligned storage, or NULL if the request exceeds the memory budget.
 */
void *malloc(unsigned size) {
    unsigned start = cursor;
    if (size > MEMORY_LIMIT - start) return NULL;
    unsigned end = (start + size + 15u) & ~15u;
    unsigned pages = (end + PAGE_SIZE - 1u) / PAGE_SIZE;
    unsigned current = __builtin_wasm_memory_size(0);
    if (pages > current && __builtin_wasm_memory_grow(0, pages - current) == (unsigned)-1)
        return NULL;
    cursor = end;
    return (void *)start;
}

/**
 * The arena is released with the entire wasm instance after copying the output.
 * @param ptr Unused address supplied by libbzip2.
 */
void free(void *ptr) {
    (void)ptr;
}

/**
 * An internal library assertion must abort this operation immediately.
 * @param code Assertion ID supplied by libbzip2.
 */
void bz_internal_error(int code) {
    (void)code;
    __builtin_trap();
}

/**
 * Write one level 9 stream directly after the input buffer.
 * @param input Beginning of the combined input and output allocation.
 * @param size Raw payload length.
 * @param capacity Available output bytes.
 * @return Compressed length or a negative libbzip2 error.
 */
int encode(char *input, unsigned size, unsigned capacity) {
    int status = BZ2_bzBuffToBuffCompress(input + size, &capacity, input, size, 9, 0, 30);
    return status == BZ_OK ? (int)capacity : status;
}

/**
 * Decode exactly one stream. The streaming API exposes unused input bytes,
 * so trailing junk or a second member cannot hide inside a valid SAV envelope.
 * @param input Beginning of the combined input and output allocation.
 * @param size Compressed length.
 * @param expected Uncompressed length from the SAV header.
 * @return Exact output length, or a negative error on any mismatch.
 */
int decode(char *input, unsigned size, unsigned expected) {
    bz_stream stream = {0};
    int status = BZ2_bzDecompressInit(&stream, 0, 0);
    if (status != BZ_OK) return status;
    stream.next_in = input;
    stream.avail_in = size;
    stream.next_out = input + size;
    stream.avail_out = expected;
    status = BZ2_bzDecompress(&stream);
    int exact = status == BZ_STREAM_END && !stream.avail_in && !stream.avail_out;
    BZ2_bzDecompressEnd(&stream);
    return exact ? (int)expected : BZ_DATA_ERROR;
}
