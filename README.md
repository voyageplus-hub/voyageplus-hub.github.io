# Voyage+ hub

The website for Voyage+: worlds, creators' pages, modules and guides. Plain files, no server. Nothing here is online until this folder is pushed to GitHub.

## Look at it

Double-click `look.bat`. It builds the site and opens it at http://localhost:8750. Close the window to stop.

## Add a creator

1. The creator fills in **Make your page** on the hub and sends the text on Discord, with a picture for each world.
2. Save the text as a file, for example `kaleido.txt`, and the pictures next to it.
3. Run `node hub.js add kaleido.txt picture1.jpg picture2.jpg`. The pictures go in the order of the worlds.

The tool checks the text. It downloads each module's latest release from GitHub and checks its signature the way Voyage+ does. It takes the module's id, version and key from there. If something is wrong it says what, and adds nothing.

To change a page that is already there, run the same command with `--replace` at the end. To take a creator off, delete their file in `creators` and build again.

## The other commands

| Command | What it does |
| --- | --- |
| `node hub.js build` | Makes the site in `docs` |
| `node hub.js check` | Looks at every listed module's release again: is it there, and is the key still the same |

## What is where

| Folder or file | What it holds |
| --- | --- |
| `site.json` | The address, the links, the world at the top of the front page, the list of guides |
| `creators` | One file for each creator |
| `pictures` | The worlds' pictures |
| `guides` | The guides, in Markdown |
| `src` | The look, the page templates and what runs in the browser |
| `tools` | `module_update.js` from Voyage+ and the Markdown reader (marked 15.0.12, MIT) |
| `docs` | The finished site. Made by the tool, so don't edit it by hand |

`modules.md`, `ai-agents.md` and `updates.md` in `guides` are copies of the ones in `modules_guide` on Voyage+'s GitHub (Dec 29 2026). When those change, copy them here again and build. `playing.md` was written for the hub from INSTALL.md of Voyage+ 1.3.

## Put it online

1. On GitHub, make a free organization. Its name is the address: `voyageplus-hub` gives https://voyageplus-hub.github.io/. If you take another name, change `address` in `site.json` and build again.
2. In it, make a public repository named `voyageplus-hub.github.io` and push this folder.
3. In the repository, open Settings, then Pages. Choose "Deploy from a branch", branch `main`, folder `/docs`.

## When Voyage+ can talk to the hub

Install shows the steps for now, because Voyage+ 1.3 does not listen to websites. `hub.json` in the finished site lists the pages and modules.
