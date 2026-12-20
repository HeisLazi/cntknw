import { cp, mkdir, rm } from 'node:fs/promises';

const output = new URL('./dist/', import.meta.url);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const name of ['index.html', 'Study-Next.html', 'preface.mp3', 'dorian1.mp3', 'meditations.mp3']) {
  await cp(new URL(name, import.meta.url), new URL(name, output));
}
