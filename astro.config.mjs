// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Adresse finale du site : sert au sitemap et aux balises Open Graph.
  site: 'https://mimi-dr.github.io',
  integrations: [sitemap()],
  vite: { plugins: [tailwindcss()] },
});
