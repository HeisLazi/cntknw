import { cp, mkdir, rm } from 'node:fs/promises';

const output = new URL('./dist/', import.meta.url);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const name of ['index.html', 'splash.css', 'splash.js']) {
  await cp(new URL(name, import.meta.url), new URL(name, output));
}

await cp(new URL('./public/splash-media/', import.meta.url), new URL('splash-media/', output), {
  recursive: true,
});
