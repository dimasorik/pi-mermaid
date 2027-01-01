# pi-mermaid

A [pi](https://pi.dev) extension that draws ```` ```mermaid ```` blocks as diagrams in the transcript,
in the colors of your pi theme, and shows each diagram's Mermaid source under it so you can copy it.

![A flowchart drawn by pi-mermaid in a pi session](https://raw.githubusercontent.com/dimasorik/pi-mermaid/main/images/diagram.png)

- **Pictures** in terminals with inline images (Rex, Ghostty, Kitty, WezTerm, iTerm2), drawn while the
  model writes them. [Pele](https://pele.run/) lays the diagram out and resvg rasterizes it; no browser.
- **Unicode art** in other terminals (and inside tmux).
- **Folded source under each diagram**: a "▸ Mermaid source" line; `Ctrl+Shift+M` (or
  `/diagram-source [on|off]`) expands or collapses the source under every diagram. The
  state is saved in `~/.pi/agent/pi-mermaid.json` (default: collapsed).
- **Copy the source**: `Ctrl+Alt+M` copies the last diagram's Mermaid source to the clipboard.
  Both keys can be changed (see [Keys](#keys)).
- If a block does not parse, its source stays with the reason under it.
- Adds a short system-prompt section telling the model which diagram types it can use.

Display-only: the session and the model context keep the original Markdown.

## Requirements

- pi 1.5.1 or newer
- For pictures: a terminal with inline images. Other terminals get Unicode art.

## Installation

1. Install the package. pi installs its dependencies too:

   ```sh
   pi install npm:@dimasorik/pi-mermaid
   ```

2. Turn off pi's own Mermaid art, which runs before every extension, in `/settings` (Mermaid
   rendering: off) or in `~/.pi/agent/settings.json`:

   ```json
   { "markdown": { "mermaid": "off" } }
   ```

3. Start a new pi session or run `/reload`.

Update or remove it:

```sh
pi update --extensions
pi remove npm:@dimasorik/pi-mermaid
```

To work on the code, install from a local clone instead:

```sh
git clone https://github.com/dimasorik/pi-mermaid.git
cd pi-mermaid && npm install
pi install .
```

Do not install it together with `@adeildo/pi-diagrams`: both would draw the same blocks.

## Usage

Ask pi for a diagram, for example "draw the login flow as a sequence diagram". When the answer
contains a Mermaid block like this one, you see the diagram in its place:

````markdown
```mermaid
sequenceDiagram
  participant U as User
  participant A as API
  participant D as Database
  U->>A: POST /login
  A->>D: find user
  D-->>A: user
  A-->>U: session token
```
````

See [Pele's examples](https://pele.run/examples.md) for the syntax of each type.

| Mode | Diagram types |
|---|---|
| Pictures | All of them: every Mermaid type (flowchart, sequence, class, state, ER, Gantt, git graph, mindmap, timeline, journey, pie, quadrant, XY chart, Sankey, block, packet, kanban, requirement, C4, architecture, radar, treemap) and Pele's own (tree view, swimlane, Ishikawa, Cynefin, event modeling, agentflow, railroad, use case, Venn, Wardley map). |
| Unicode art | Flowchart, sequence, class, state, ER (without `subgraph`), git graph, mindmap, timeline and pie. Other types show their source with a "Diagram not drawn" note. |

Checked with every example on Pele's page (pele 1.13.0, lovely-mermaid 0.3.3).

| Command or key | What it does |
|---|---|
| `Ctrl+Shift+M` | Expand or collapse the source under every diagram. |
| `Ctrl+Alt+M` | Copy the source of the conversation's last diagram to the clipboard. |
| `/diagram-source` | Same. |
| `/diagram-source on` / `off` | Expand / collapse. |
| `/diagram-save [name.svg\|name.png]` | Save the conversation's last diagram to a file in pi's working directory (default `diagram.svg`), in light colors for docs and slides. Never overwrites a file. |

### Keys

Set other keys in `~/.pi/agent/pi-mermaid.json`, then restart pi. Keys use pi's format (see pi's
`docs/keybindings.md`); pick ones pi doesn't use itself.

```json
{
  "sourceKey": "ctrl+shift+m",
  "copyKey": "ctrl+alt+m"
}
```

With the source expanded:

![The same flowchart with its Mermaid source expanded below it](https://raw.githubusercontent.com/dimasorik/pi-mermaid/main/images/diagram-source.png)

## Troubleshooting

| Symptom | Fix |
|---|---|
| Text art instead of pictures in a terminal with images | Set Mermaid rendering to off (step 2 above). Inside tmux, text art is expected. |
| `Diagram not drawn: …` under a block | The Mermaid source doesn't parse, or in text mode is too wide; the message says why. |

## Development

pi loads `src/index.ts` directly; there is no build step. Try a change with `pi -e ./src/index.ts`.

```sh
npm install
npm run typecheck   # against pi 1.10.0's types
npm test            # draws real diagrams, as PNG pictures and as Unicode art
```

CI runs both on every pull request; `main` only accepts changes through pull requests that pass it.

Every merge to `main` releases. A pull request that changes what users get carries its version
in `package.json` (`npm version X.Y.Z --no-git-tag-version`) and a CHANGELOG entry: the next minor
for a title that starts with `feat`, else the next patch. CI's "Release version" step says which
version it wants. Changes to CI, docs, tests or dev dependencies need none and release nothing. On
`main`, the Publish workflow sees a version npm doesn't have, type-checks and tests it, publishes
it through trusted publishing (no npm token anywhere), and creates the `vX.Y.Z` tag and GitHub
release.

## Credits

The drawing code comes from [@adeildo/pi-diagrams](https://pi.dev/packages/@adeildo/pi-diagrams)
7.3.1 by adeildo, MIT licensed (see `LICENSE.pi-diagrams`). This package drops its pi-kit framework
and adds the source view.

## Related

- [pi-rex](https://github.com/dimasorik/pi-rex): pi extension that runs long commands in a Rex pane you can watch.
- [java-dev-rex-plugins](https://github.com/dimasorik/java-dev-rex-plugins): Rex plugins to build Maven projects, manage Docker, and jump to any tab.
- [cc-rex](https://github.com/dimasorik/cc-rex): runs Claude Code's long commands in a Rex pane you can watch.

## License

[MIT](LICENSE). The code from pi-diagrams is also MIT, © adeildo: [LICENSE.pi-diagrams](LICENSE.pi-diagrams).
