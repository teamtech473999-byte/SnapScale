# SnapScale

A small, local-first Windows desktop image conversion utility built with Tauri 2, Rust, React and TypeScript.

## Current MVP functionality

- Select multiple images with the native file picker.
- Convert supported JPG/JPEG, PNG, WebP, BMP, TIFF and GIF inputs to PNG.
- GIF conversion decodes the first frame only.
- Preserve decoded transparency where the input format supports it.
- Save into a selected output directory without overwriting existing files.
- Batch queue with per-file success/error states.
- All image decoding and conversion happens locally.

**Not yet implemented:** Real-ESRGAN upscaling, HEIC/HEIF and AVIF decoding, watch folders, context menu, tray, metadata preservation, background removal, auto-crop, and before/after image comparison. These are follow-on features; do not advertise them as available in this MVP.

## Requirements for local development

- Windows 10/11 (recommended for desktop packaging)
- Node.js 20+
- Rust stable + MSVC build tools
- Microsoft Edge WebView2 Runtime

```powershell
npm install
npm run tauri -- dev
```

## Build Windows installers

```powershell
npm install
npm run tauri -- build
```

Installer outputs are generated under `src-tauri/target/release/bundle/`.

## Build using GitHub Actions

1. Create a new public GitHub repository named `SnapScale`.
2. Upload/push all files from this project to the repository's main branch.
3. Open **Actions** and enable workflows if GitHub asks.
4. Select **Build SnapScale for Windows** and click **Run workflow**.
5. When the run succeeds, open its summary and download `SnapScale-Windows-Installers`.
6. The artifact contains the Windows `.exe` installer and `.msi` package.

For a tagged release, create and push a version tag such as `v0.1.0`. The workflow will build again. Configure code signing before distributing broadly; unsigned builds may trigger Windows SmartScreen warnings. Microsoft Store publication requires a Partner Center account, appropriate package/signing configuration, testing, and Store review.

## Privacy

The conversion backend has no network client and does not upload images. The UI uses a system font stack and no remote assets. Files remain on the local computer.

## License

MIT. Review dependency licenses and add your publisher details before public commercial distribution.
