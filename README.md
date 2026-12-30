# Clipsave — Video to Audio Converter

Choose or drop a local video, select MP3, M4A or WAV, and press **Extract audio**. Play and seek through the result with the browser audio player. Download saves the same audio you previewed.

Processing takes place on the device using a lazy-loaded, self-hosted FFmpeg WebAssembly worker. The app accepts MP4, M4V, MOV, WebM, MKV, AVI and OGV containers. It checks that the file contains video and audio tracks and extracts the first audio track. The conversion limits are 48 MiB and ten minutes with a verifiable duration. Codec support depends on the bundled FFmpeg build.

MP3 and M4A support selectable target bitrates from 64 to 320 kbps. WAV uses 16-bit stereo PCM at 44.1 kHz. Cancel releases the worker. Removing the file or changing output settings clears the previous player and download.

## Development

Use Node.js 22.18+ and npm.

```sh
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm run test:browser
npm run preview
```

Deploy the contents of `dist/` to a static web host. Serve JavaScript modules and WebAssembly with their correct MIME types. Playwright defaults to installed Edge. Set `BROWSER_CHANNEL=chrome` to run against installed Chrome. Browser tests use local fixtures and verify playback, downloads, file validation, cancellation and responsive layout.
