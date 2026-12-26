# Love in Letters

An independently built, offline web experience inspired by the idea of revealing a portrait made from multilingual messages. It does not use the original site's code, branding, or photo.

## Run it (Windows, macOS or Linux)

1. Extract the ZIP file.
2. Open the `word-portrait` folder.
3. Double-click `index.html` (use a recent Chrome, Edge, Firefox or Safari).
4. Select **Choose a photo** and choose your own JPG, PNG or WebP image.
5. Enter the recipient's name and a personal message.
6. Choose a color mood and photo framing.
7. Press **Play reveal** to see the animation from the beginning.

No internet, API key, account, Node.js, Python, or server is required to run the finished page. The original demo is a heart illustration; uploading your own picture replaces it.

## Interact with your portrait

- Watch the text field zoom out and its color gradually form your photo.
- Tap/click a word to zoom into the image and see its language and phrase.
- Drag the zoomed-in picture to pan around. On a mouse, scroll to zoom.
- Use **+**, **−**, and the fit button to change the view.
- Pause, replay or scrub the timeline.
- With the canvas focused, use the plus/minus keys to zoom, arrows to pan, Enter to inspect the center word, and Escape to reset.
- If your device has reduced motion enabled, the app skips directly to the portrait.

## Send the gift to someone

Click **Save gift page**. It downloads `love-in-letters-gift.html`, containing all the code, message and a compressed copy of your uploaded image. Send that file directly to your recipient. They can download it and open it in a web browser. The recipient view hides the editor and keeps the interactive portrait controls.

The saved gift is not encrypted and contains the actual photograph. Anyone you send it to can extract the photo from the HTML, so only share it with someone you trust.

If you want a URL instead of an attachment, deploy the generated gift HTML as `index.html` to a static web host, preferably with appropriate private access controls for personal photos. The app itself does not host or upload files.

**Save portrait PNG** downloads a still, 2160 × 2700 pixel text mosaic. It does not include the animation or custom message. To make a video, record the animation using your device's screen recorder. No soundtrack is included.

## Project structure

```
word-portrait/
├── index.html           # Ready-to-open bundled web app
├── build.py             # Generates index.html from source; no dependencies
├── README.md
├── src/
│   ├── template.html    # HTML layout
│   ├── styles.css       # Visual design and responsive layout
│   ├── languages.js     # 60 phrases in different languages
│   └── app.js           # Canvas rendering, animation, exploration, export
└── tests/
    ├── render-check.cjs # Offline canvas rendering check
    └── smoke.cjs        # Optional browser end-to-end test
```

## Edit the code in VS Code

Open the extracted folder in VS Code and edit the source files under `src/`. Run:

```bash
python build.py
```

On Windows, use `py build.py` if the `python` command is unavailable. Reload `index.html` after each rebuild. Python 3 is needed only for rebuilding, not for opening the app.

Alternatively, run a local server:

```bash
python -m http.server 8000
```

Open http://localhost:8000 in your browser.

## How the animation works

1. The JavaScript array contains 60 common translations of "I love you".
2. A seeded pseudorandom generator lays out thousands of these phrases across an offscreen canvas. The precise phrase count depends on the fonts installed on your device.
3. The photograph is fitted to the portrait dimensions and converted into a monochromatic luminance map tinted with the chosen color palette.
4. Canvas compositing (source-in) fills the glyph mask using the luminance map. Only the words appear, not a conventional photo overlay.
5. A smooth exponential change in camera scale and a gradual transition from the plain word field to the photo-colored word field reveal the portrait.
6. The selected screen point is converted to a world coordinate and matched against stored phrase rectangles. The corresponding word glows and a label displays the language.

The final photo is formed by real rendered text, rather than an image with text drawn loosely over it.

## Tests

Syntax verification and the offline canvas test passed during creation. The latter rendered 8,850 phrases with the fonts in the test environment, verified the canvas was populated, and exercised word selection and reset. The full browser test could not run in the creation environment because Chromium's executable was missing.

If you want to run the tests yourself, install Node.js and these **development-only** packages:

```bash
npm install --no-save --package-lock=false @napi-rs/canvas playwright
node tests/render-check.cjs
npx playwright install chromium
node tests/smoke.cjs
```

The browser test covers file upload, interaction, exporting the PNG, opening the exported gift HTML, and mobile viewport layout.

## Notes and limitations

- Best results come from a close-up, clear, well-lit portrait with a simple background.
- The 4:5 canvas can crop landscape images by default. Choose "Show the entire photo" to avoid cropping.
- All image processing happens on the device in the browser. Images larger than 35 MB are rejected; accepted photos are resized to a maximum long edge of 1800 px for portability.
- The app is an original implementation with its own visual design, not the reel's branded interface.
- Translations are common forms; some languages have different gender, formality, or dialect variants. Rendering depends on local font support for the various scripts.
- It uses Canvas and does not require a backend. Performance can vary on older mobile devices.
- No audio, original reel footage or assets are included.
