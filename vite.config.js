import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

function classicScriptPlugin() {
  return {
    name: 'classic-inline-script',
    enforce: 'post',
    transformIndexHtml(html) {
      let scriptTag = '';
      const stripped = html.replace(
        /<script\s+type="module"\s+crossorigin>([\s\S]*?)<\/script>/i,
        (_, code) => {
          scriptTag = `<script>${code}</script>`;
          return '';
        }
      );
      if (!scriptTag) return html;
      return stripped.replace('</body>', `${scriptTag}\n</body>`);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [viteSingleFile(), classicScriptPlugin()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
});
