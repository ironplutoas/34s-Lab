import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://34s-lab.netlify.app',
  output: 'static',
  markdown: {
    shikiConfig: {
      theme: 'github-light',
      wrap: true
    }
  }
});