import { defineConfig } from 'astro/config';

/** Static showcase of the 10 pajarito UI branches. No backend: "probar en vivo" links go to scripts/up.sh servers. */
export default defineConfig({
  output: 'static',
  devToolbar: { enabled: false },
  vite: { server: { fs: { allow: ['..'] } } },
});
