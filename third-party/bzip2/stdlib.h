/* Only the allocation functions are used when BZ_NO_STDIO is enabled. */
#ifndef EDITOR_STDLIB_H
#define EDITOR_STDLIB_H
#define NULL ((void *)0)

void *malloc(unsigned size);
void free(void *ptr);

#endif
