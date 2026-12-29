# Voyage+ hub

The website for Voyage+: worlds, creators' pages, modules and guides. Plain files, no server. Nothing here is online until this folder is pushed to GitHub.

## Look at it

Double-click `look.bat`. It builds the site and opens it at http://localhost:8750. Close the window to stop.

## Add a creator

1. The creator fills in **Make your page** on the hub and sends the text on Discord, with up to six pictures for each world.
2. Save the text as a file, for example `kaleido.txt`, and the pictures next to it.
3. Run `node hub.js add kaleido.txt picture1.jpg picture2.jpg`. The text names the pictures and says which one goes on top, so their order here doesn't matter. Keep the file names as Discord gave them.

The tool checks the text. It downloads each module's latest release from GitHub and checks its signature the way Voyage+ does. It takes the module's id, version and key from there. If something is wrong it says what, and adds nothing.

**Published worlds only.** The tool turns down a private world. It can't tell an unlisted draft from a published world, so open the link in a private window before the page goes online. A draft says "Couldn't load this content".

A world can have its topic on Discord (`talk` in its entry). To give the pictures under a world a caption, add a `name` to each one in the creator's file and build again.

To change a page that is already there, run the same command with `--replace` at the end. To take a creator off, delete their file in `creators` and build again.

## The top of the front page

It shows one of the worlds, picked at random on each visit. A world without a picture is left out. Dungeons And Dragons has a drawn header (`"header": "crowd"` in `creators\sephii.json`). The others show their picture under their creator's colour.

## Install and Play with one click

`src\vplus.js` asks the visitor's Voyage+ which of the page's modules it has, and has it open its own install window for those that are missing. Voyage+ answers from the first version after 1.3.0 on, in Chrome and its relatives. Without an answer, Install shows the steps by hand and Play opens the world. The hub itself can't install anything: Voyage+ asks the player. `src\here.html` is an empty page that lets an open **Get Voyage+** page notice that Voyage+ has arrived.

## Light and dark

The site follows the visitor's device. The button in the header switches it, and the browser remembers the choice (`src\theme.js`). Both looks are in `src\style.css`: `light-dark(day, night)`.

## The other commands

| Command | What it does |
| --- | --- |
| `node hub.js build` | Makes the site in `docs` |
| `node hub.js check` | Looks at every listed world and module again: is the world's page there, is the module's release there, and is its key still the same |

## What is where

| Folder or file | What it holds |
| --- | --- |
| `site.json` | The address, the links, the list of guides |
| `creators` | One file for each creator |
| `pictures` | The worlds' pictures |
| `guides` | The guides, in Markdown |
| `src` | The look, the page templates and what runs in the browser. `src\art` holds the site's own pictures: the crowd and the figures come from the character book in Voyage+ 1.3, and the three game pictures were taken in that version |
| `tools` | `module_update.js` from Voyage+ and the Markdown reader (marked 15.0.12, MIT) |
| `docs` | The finished site. Made by the tool, so don't edit it by hand |

`modules.md`, `ai-agents.md` and `updates.md` in `guides` are copies of the ones in `modules_guide` on Voyage+'s GitHub (Dec 29 2026). When those change, copy them here again and build. `playing.md` was written for the hub from INSTALL.md of Voyage+ 1.3.

## Change the live site

The site is at https://voyageplus-hub.github.io/. GitHub serves the folder `docs` of the branch `main` (Settings, Pages).

1. Run `node hub.js build` and look at it with `look.bat`.
2. In this folder: `git add -A`, `git commit -m "What changed"`, `git push`. The live site follows in about half a minute.

This folder signs its uploads as Sephii with GitHub's no-reply address. Leave that as it is.

## When Voyage+ can talk to the hub

Install shows the steps for now, because Voyage+ 1.3 does not listen to websites. `hub.json` in the finished site lists the pages and modules.
