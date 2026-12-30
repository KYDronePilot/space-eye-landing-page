# SpaceEye landing page

The site at [spaceeye.app](https://spaceeye.app), for
[SpaceEye](https://github.com/KYDronePilot/SpaceEye) and the native Mac and iPhone
apps in [SpaceEye-Swift](https://github.com/KYDronePilot/SpaceEye-Swift).

[![The top of the site: the latest satellite image of the United States fills the page, with the headline "Live Earth from space, on your desktop." and a window for picking another view](.github/screenshot.jpg)](https://spaceeye.app)

It is a [Jekyll](https://jekyllrb.com) site with no build step of its own: the
styles and the script are plain files, served as they are.

## Where things are

| Path | What is in it |
| --- | --- |
| `_config.yml` | Links to the stores and repos, the app's name and description, and four switches (below) |
| `_includes/home/` | The sections of the home page, one file each, in the order `index.html` lists them |
| `_data/views.yml` | The views offered in the picker at the top of the home page |
| `_data/satellites.yml` | The five satellites and what each one covers |
| `_pages/` | What's New (the changelog of the SpaceEye repo, fetched when the site is built) and the privacy policy |
| `assets/css/site.css` | The look of the whole site, with its colours and type at the top |
| `assets/js/site.js` | The live imagery and the small working pictures; the page works without it |
| `assets/img/`, `assets/badges/` | Images that are part of the site, and the badges of the stores and GitHub |

## Switches

All are in `_config.yml`.

- `microsoft_store_available`: set to `true` to offer the Windows app in the
  Microsoft Store. While it is `false`, the site doesn't mention the store: a
  GitHub badge takes the place of the store's, and goes to the latest release.
- `iphone.available`: set to `true` once SpaceEye for iPhone is out on the App
  Store. Until then the site says it is coming soon. After, it shows the App
  Store badge, Safari's own banner for the app on iPhones, and an answer for
  people who have EarthWatch.
- `live_imagery`: when `true`, the home page shows the latest satellite images
  from `imagery_base`, the server the apps download them from. The picture
  behind the top of the page starts as the one in `assets/img/` and changes to
  the latest one once it has downloaded, so the page still looks right if the
  server can't be reached. Set to `false` to use only the images in the site.
- `show_github_stars`: when `true`, the visitor's browser asks GitHub's API how
  many stars the SpaceEye repo has. Nothing is shown if no answer arrives.

## Mac and Windows

The page shows a visitor the kind of computer they have, Mac or Windows, and the
switch in the "At home on Mac and Windows" section changes it. Which of the two
is on show is the `data-platform` attribute of the page. Anything with the class
`on-mac` or `on-windows` is only seen with that one.

## Preview it

```bash
bundle install
bundle exec jekyll serve
```

Then open <http://localhost:4000>.

## Deploy

Pushing to `master` builds the site and publishes it to the `gh-pages` branch,
with the [workflow](.github/workflows/build-jekyll.yml) in this repo. Pull
requests are built as well, but not published. The built site is attached to
each run for a week, as an artifact named `site`.

## Issues

Found something wrong with the site, or with one of the apps? Please open an
issue in the [SpaceEye repo](https://github.com/KYDronePilot/SpaceEye/issues).

## Credits

- The site began as Emil Baehr's
  [Automatic App Landing Page](https://github.com/emilbaehr/automatic-app-landing-page)
  template, which the [license](LICENSE) is from.
- The full disk image of the Earth in `assets/img/` is a GOES-19 GeoColor image
  from [NOAA STAR](https://www.star.nesdis.noaa.gov/star/index.php).
- The pictures of the apps (`desktop-*` and `iphone-*` in `assets/img/`) are made
  from the same captures as the screenshots in the stores.
