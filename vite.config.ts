import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import tailwindcss from '@tailwindcss/vite';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';
import viteReact from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [
    tsconfigPaths(),
    tanstackStart({
      // Keep the existing SSR error wrapper as the TanStack Start server entry.
      server: { entry: 'server' },
    }),
    nitro(),
    viteReact(),
    tailwindcss(),
  ],
});
