# Voyage+ hub

The website for Voyage+: worlds, creators' pages, modules and guides. Plain files, no server. Nothing here is online until this folder is pushed to GitHub.

## Look at it

Double-click `look.bat`. It builds the site and opens it at http://localhost:8750. Close the window to stop.

## Add a creator

1. The creator fills in **Make your page** on the hub, or has an AI agent do it with the checklist (`guides\your-page.md`). The form saves one zip, with `page.json` and the pictures in it. They post it on Discord.
2. Download the zip and run `node hub.js add tom-hub.zip`.

The tool checks the text. It downloads each module's latest release from GitHub and checks its signature the way Voyage+ does. It takes the module's id, version and key from there. It names every picture that is small or not 16:9. If something is wrong it says what, and adds nothing.

Text and pictures sent one by one work too: `node hub.js add tom.txt picture1.jpg picture2.jpg`. The text names the pictures and says which one goes on top, so their order here doesn't matter. Keep the file names as Discord gave them.

**Published worlds only.** The tool turns down a private world. It can't tell an unlisted draft from a published world, so open the link in a private window before the page goes online. A draft says "Couldn't load this content".

To change a page that is already there, run the same command with `--replace` at the end. To take a creator off, delete their file in `creators` and build again.

## The top of the front page

The worlds, one at a time, with small pictures under them (`src\show.js`): a picture switches to its world, the name under it opens the world's page. Each visit starts at another one, picked at random. The arrows at the sides of the picture, or the dots at its foot, show the world's other pictures before anybody opens its page. Phones have no arrows there, since a swipe does it.

## A creator's page, and a page for each world

A creator's page has one short line for each world: its main picture, its short text and one button. A click on a picture opens it large, here and everywhere else. **Details** or the world's name opens the world's own page, like `/kaleidoarc/persona-neon-greed-voyage-edition/`: all its pictures, its description, its links on Discord and Voyage, its module, and the creator's other worlds. The button at its top leads back to the page the visitor came from, or to all worlds. That address is good for sharing: Discord shows the world's picture under it.

The description is Markdown (`"description"` in the creator's file, up to 10,000 characters). Creators can paste the text of their page on Voyage as it is. `T.md` in `src\templates.js` turns it into the page: HTML stays plain text, links are https only, pictures are left out, and a first heading that repeats the title is dropped.

A world's address comes from its title and stays when the title changes (`"page"` in the creator's file), as long as its link on Voyage is the same. "(Voyage+ Edition)" at the end of a title is not shown, since every world here is one. A module that belongs to one of the creator's worlds is told about on that world's page only. A module without a world of its own gets a line on the creator's page.

## Icons

`src\art\i-talk.svg` stands before Discord links and `src\art\i-out.svg` before Voyage links. They take the colour of the text. To use another icon, put a one-colour SVG there under the same name and build.

## Install, Update and Play

There is one button, the one that fits. `src\vplus.js` asks the visitor's Voyage+ which of the page's modules it has, and whether a newer version is out:

| Voyage+ says | The button |
| --- | --- |
| A module is missing | Install |
| All here, and one has a newer version | Update, with Play beside it |
| All here | Play, with the version and "up to date" under it |
| The browser keeps modules switched off | Turn it on |

Voyage+ looks for the newer version itself, at the creator's own address, once in ten minutes at most. So the button is right even when the version in `creators` is old. When the look fails, the page says "Installed" and makes no claim. The front page names every module that has an update in one line.

Install and Update open Voyage+'s own window, and the player says yes there. The hub can't install or update anything itself. An update always comes from the address and with the key that the installed copy has, whatever the hub says.

Voyage+ answers from the first version after 1.3.0 on, in Chrome and its relatives. Without an answer, Install shows the steps by hand. `src\here.html` is an empty page that lets an open **Get Voyage+** page notice that Voyage+ has arrived.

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
| `src` | The look, the page templates and what runs in the browser. `src\art` holds the site's own pictures (Discord links show `i-talk.svg`, a speech bubble, or Discord's own symbol once its file is there as `discord.svg`): the figures come from the character book in Voyage+ 1.3, and the three game pictures were taken in that version |
| `tools` | `module_update.js` from Voyage+ and the Markdown reader (marked 15.0.12, MIT) |
| `docs` | The finished site. Made by the tool, so don't edit it by hand |

`modules.md`, `ai-agents.md` and `updates.md` in `guides` are copies of the ones in `modules_guide` on Voyage+'s GitHub (Dec 29 2026). When those change, copy them here again and build. `playing.md` was written for the hub from INSTALL.md of Voyage+ 1.3.

## Change the live site

The site is at https://voyageplus-hub.github.io/. GitHub serves the folder `docs` of the branch `main` (Settings, Pages).

1. Run `node hub.js build` and look at it with `look.bat`.
2. In this folder: `git add -A`, `git commit -m "What changed"`, `git push`. The live site follows in about half a minute.

This folder signs its uploads as Sephii with GitHub's no-reply address. Leave that as it is.

`hub.json` in the finished site lists the pages and modules. The form reads it.
