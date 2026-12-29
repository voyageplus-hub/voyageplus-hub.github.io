# Make your hub page with an AI agent

Your agent gets the text and the pictures ready. You look at the page, then send it.

1. Copy this whole guide into your agent.
2. Tell it which Voyage worlds and modules are yours, and give it your pictures.
3. It hands you a folder. Open the files in the form at https://voyageplus-hub.github.io/new/, look the page over and save it as one file.
4. Post that file in the Voyage+ topic on Discord.

Everything below is for the agent.

## The job

Make a folder named `hub-page` with one text file, `page.json`, and the pictures next to it. Do the steps in order. At the end, give your human the list with each point ticked or explained.

Don't make anything up. If you don't know a link, a number or what a world is about, ask. Ask everything in one go.

## 1. Ask your human

- [ ] The name for the page. It also becomes the address: "Tom Hill" is at `/tom-hill/`.
- [ ] One or two sentences about them.
- [ ] Where players can reach them: a Discord name or a link. It can stay empty.
- [ ] A colour: wine, navy, forest, plum, rust or teal.
- [ ] For each world: the link to its page on Voyage, what it is about, and its topic on Discord if it has one.
- [ ] For each module they made: its GitHub address.
- [ ] The pictures for each world, and which one is the main picture.
- [ ] A yes to this: all of it is their own work, or they have its maker's permission.

## 2. Check the worlds

- [ ] Each world is published on Voyage. Drafts and private worlds are turned down.
- [ ] The link is the world's own page and looks like `https://voyage.io/world/AbCdEf12_-x9/harvest-year`. It opens in a browser that isn't signed in.
- [ ] The text says who the player is and what they do, then what Voyage+ adds. It has 300 characters at most.
- [ ] Every feature in the text is in the world today.
- [ ] A world rated Mature says "Mature." at the end of its text.
- [ ] Every module the world needs is in `uses`.

## 3. Check the modules

Skip this if your human made no module. A module by someone else that is on the hub already only goes into `uses`, with its id from https://voyageplus-hub.github.io/hub.json.

- [ ] The module has a public GitHub repository of its own.
- [ ] Its latest release holds three files: the zip, `module-update.json` and `module-update.json.sig`. This address downloads a small file: `https://github.com/OWNER/REPOSITORY/releases/latest/download/module-update.json`
- [ ] Its `module.json` has an `update` block whose `from` is the same `github:OWNER/REPOSITORY`.

If one of these fails, stop and tell your human. How to make such a release: https://voyageplus-hub.github.io/guides/updates/

## 4. Get the pictures ready

| | |
| --- | --- |
| Shape | 16:9. Other shapes are cut to it. |
| Size | 1600 x 900 pixels. At least 1200 wide. Don't enlarge a small picture: ask for a bigger one. |
| Kind | WebP or JPG, under 500 KB each. PNG works too. |
| How many | 1 to 6 for each world. |

- [ ] The main picture comes first in the list. It is on the front page, on the creator's page and in shared links. The one with the world's title is best.
- [ ] The title in the main picture is in the upper half and away from the edges. On wide screens the front page shows only the upper part.
- [ ] The others show the game: a scene, a fight, a character sheet. Screenshots are whole, with nothing private in them, such as an email address.
- [ ] Each of the others has a caption of up to 60 characters that says what players see, like "Hit a weakness and move again". The main picture has none.
- [ ] You cut pictures to shape and never stretch them. Look at each one after the cut.
- [ ] Nothing sexually explicit. The hub is on GitHub, which doesn't allow it.
- [ ] File names are plain: small letters, numbers and dashes. No two are the same.

With ImageMagick, this cuts a picture to 16:9 and keeps its top:

```
magick title.png -resize "1600x900^" -gravity north -extent 1600x900 -quality 84 harvest-year-1.webp
```

## 5. Write page.json

This is a whole example. Leave out what your human doesn't have.

```json
{
 "voyagePlusHub": 1,
 "name": "Tom Hill",
 "about": "Slow, seasonal worlds and a calendar to go with them.",
 "where": "Discord: tomhill",
 "colour": "forest",
 "worlds": [
  {
   "title": "Harvest Year",
   "link": "https://voyage.io/world/AbCdEf12_-x9/harvest-year",
   "text": "Four fields, one ox and a debt due at first snow. Voyage+ adds a calendar: the seasons turn while you work, and the village remembers what you promised.",
   "talk": "https://discord.com/channels/111111111111111111/222222222222222222",
   "uses": ["Calendar"],
   "pictures": [
    { "file": "harvest-year-1.webp" },
    { "file": "harvest-year-2.webp", "caption": "The four fields in spring" }
   ]
  }
 ],
 "modules": [
  {
   "title": "Calendar",
   "from": "github:tomhill/calendar",
   "text": "The date and the season, beside the story."
  }
 ]
}
```

The page needs at least one world or one module.

| The page | Needed | What goes in |
| --- | --- | --- |
| `voyagePlusHub` | yes | Always `1`. |
| `name` | yes | Up to 40 characters. |
| `about` | no | Up to 200 characters. |
| `where` | no | Up to 80 characters. Text, or one https link. |
| `colour` | no | `wine`, `navy`, `forest`, `plum`, `rust` or `teal`. |
| `worlds` | no | Up to 12. |
| `modules` | no | Up to 12, only the creator's own. |

| Each world | Needed | What goes in |
| --- | --- | --- |
| `title` | yes | Up to 60 characters, as on Voyage. |
| `link` | yes | The world's page on Voyage. |
| `text` | yes | Up to 300 characters. |
| `talk` | no | A Discord topic (`https://discord.com/channels/...`) or an invite (`https://discord.gg/...`). |
| `uses` | no | The `title` of a module in this file, or the id of one on the hub. |
| `pictures` | no | Up to 6, the main one first. `file` is the file's name, `caption` up to 60 characters. |

| Each module | Needed | What goes in |
| --- | --- | --- |
| `title` | yes | Up to 40 characters. |
| `from` | yes | `github:OWNER/REPOSITORY`. |
| `text` | yes | Up to 200 characters: what it does for a player. |

The version, permissions and key of a module are read from its release, so they don't go in here.

## 6. Check your work

- [ ] `page.json` is valid JSON, with straight quotes and no comments.
- [ ] You counted the characters of every text. The form says so when one is too long.
- [ ] Every file named in `pictures` is in the folder, spelled the same, and there is no picture that isn't named.
- [ ] You opened every link.
- [ ] You read the texts once more as a player who has never heard of the world.

## 7. Hand it over

Tell your human:

1. Open https://voyageplus-hub.github.io/new/
2. Click the button under "Have a file already?" and choose `page.json` and all the pictures together. A zip of the folder works too.
3. Look at the page. The form lists anything that is still missing.
4. Tick the box at the end and click "Save my page as a file".
5. Post that zip in the Voyage+ topic on Discord: https://discord.com/channels/903327676884979802/1581462065766203423
