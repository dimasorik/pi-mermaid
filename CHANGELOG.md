# Changelog

## [Unreleased]

- `Ctrl+Alt+M` copies the last diagram's Mermaid source to the clipboard (only the definition, no
  fence). The "▸ Mermaid source" line under each diagram names both keys.
- Both keys can be set in `~/.pi/agent/pi-mermaid.json`: `sourceKey` (default `ctrl+shift+m`) and
  `copyKey` (default `ctrl+alt+m`).

## [0.2.0]

- `/diagram-save [name.svg|name.png]`: saves the conversation's last diagram to a file, in light
  colors (a self-contained SVG, or a PNG at twice the size on white). Never overwrites a file.

## [0.1.4]

- Releases publish automatically: merging a version bump to `main` tests it, publishes it to npm
  and creates the tag and GitHub release.
- The README links cc-rex under "Related".
- README lists which diagram types draw as pictures and which as Unicode art; a test keeps the
  Unicode art list true.

## 0.1.3

- Releases are published to npm from GitHub Actions with trusted publishing, with provenance; the README says how to release.

## 0.1.2

- README: a Related section linking pi-rex and java-dev-rex-plugins, and a Development section.
- Tests (pictures, Unicode art, the Markdown transform) and CI; no change to the extension itself.

## 0.1.1

- Screenshots in the README and a preview image for the pi package gallery.

## 0.1.0

- Initial version, based on @adeildo/pi-diagrams 7.3.1 without its pi-kit framework.
- Folded "▸ Mermaid source" line under each finished diagram; Ctrl+Shift+M or `/diagram-source [on|off]` expands or collapses it (default collapsed).
