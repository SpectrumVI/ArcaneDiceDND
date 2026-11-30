# Design QA — ArcaneDice

final result: passed

## Visual review

- Reference with the requested locations marked: `C:\Users\commi\AppData\Local\Temp\codex-clipboard-c781b7b0-313e-4e9b-9f05-4f763f4a100a.png` (1930 × 643). Red outlines are review markup, not part of the design.
- Torn-paper sample: `C:\Users\commi\AppData\Local\Temp\codex-clipboard-f66f9cba-c999-4144-a745-a2884fd1a311.png` (600 × 400).
- Desktop implementation: `frontend/test-results/home-torn-edges-reference-size.png` (1930 × 643, guest state).
- Standard desktop implementation: `frontend/test-results/home-dark-fantasy-check.png` (1252 × 702).
- Mobile implementation: `frontend/test-results/home-dark-fantasy-mobile.png` (390 × 844).
- Common texture on the directory route: `frontend/test-results/directory-dark-fantasy-check.png` (1240 × 890).
- Side-by-side reference and implementation: `frontend/test-results/home-tear-reference-comparison.png`.

## Checklist

- **Torn edge:** the top and bottom of the hero use separate raster PNGs with transparent, irregular contours on both sides. The contours are baked into the image pixels; CSS only positions and sizes the images.
- **Shared background:** a locally bundled, darkened paper texture is applied to the global page background and remains visible across routes, including the header and footer. The source is ambientCG Paper 002, CC0.
- **Visual style:** charcoal, warm paper and brass tones maintain the dark-fantasy direction. No neon rune artwork or decorative CSS cutout is used.
- **Layout and type:** the hero stays full width and frameless; the editorial serif title remains two lines. Controls and cards retain 5px radii.
- **Content accuracy:** the invented “1 284” user claim and seeded session cards are removed. The demo API starts without sample user sessions or view totals; test data exists only in automated fixtures.
- **Interaction:** hero links still open the directory and guild. The session preview shows an honest empty state until a master publishes a session.

## Checks

- Full Playwright suite: 9 passed, including raster-edge loading and shared texture checks on the home and directory routes.
- Production build: passed.
- Prettier check: passed.
- Home page captured at the reference viewport and at standard desktop and mobile sizes.

## Comparison note

The implementation uses the supplied tavern illustration rather than the painting in the account-state reference. The reference is signed in and the QA capture is logged out; only the right side of the navigation differs. These do not affect the requested two-sided torn edge or shared background texture.
