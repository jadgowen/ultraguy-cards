import { defineConfig } from 'vite';

// base './' so the build works from any static host path.
// Port 5175 so it can run next to the 2D Ultraguy (5173) and Ultraguy 3D (5174).
export default defineConfig({ base: './', server: { port: 5175 } });
