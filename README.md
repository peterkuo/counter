# Tally counter (webCounter)

[Open the counter](https://peterkuo.github.io/webCounter/) · [All apps](https://peterkuo.github.io/webApps/)

A handheld tally counter for iPhone, iPad, Android phones, Android tablets and desktop browsers. Use one thumb in portrait or keep the number wheels on the left and the wide orange press plate on the right in landscape.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/webCounter/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Count

- Tap anywhere on the orange plate to add one. Tap **−** above the plate in portrait to correct a count. Keep your thumb on whichever side feels comfortable. Each tap changes the count once. With focus on the page, press **Space** to add one. A focused control keeps its own keyboard action.
- Tap the digits to set a starting value from 0 to 999999. The four wheels expand to five or six as needed. The counter stops at either limit.
- Hold **↺** for one second to reset. Release early or slide away to cancel. You have six seconds to undo before the next change.
- Sound starts off. Tap the speaker for a short synthesized click. Device volume and mute settings affect playback. Vibration depends on browser and device support.

## Privacy

The count, language and sound setting stay in local browser storage when available. Use one tab at a time. Different browsers, addresses and downloaded files may have separate counts. Clearing site data or closing a private session may erase them. The app needs no login and sends no counter values. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) logs IP addresses for security when you visit the hosted site.

## Updates and offline use

Browser tabs check for a newer release each time you open or reload the page. Installed apps keep a separate cached version. Use **? → Check for updates and install** inside the installed app to upgrade it. If the counter is in use, the update takes effect on the next launch. Clearing browser data or losing the cache can load the newest release.

To keep a version, download its offline HTML before updating. The saved file stays on that version even when connected to the internet. Keep the old file and download a new copy after updating the website.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML**. Open webCounter.html in a browser with JavaScript enabled. It works without a network or prior cache. The file contains no saved count or personal settings. Some mobile file viewers block scripts. Download it again for updates.

Choose the language first. The suggested Home Screen name follows the current interface language, such as **Counter**, **計數器** or **カウンター**. Check the suggested name before saving. Existing icons may keep their original labels. The app always launches at the same address.

For iPhone and iPad, use Safari’s Share menu and Add to Home Screen. For Android phones and tablets, open Chrome’s menu and choose Install or Add to Home screen. Launch once online over HTTPS to cache the app. Plain HTTP previews on a local network support counting but do not provide the service worker.

Automatic uses the browser’s primary language or English if unsupported. Choose from 18 languages. A link such as `?lang=ja` selects Japanese for that visit.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

The offline build also generates home-names.js and 17 localized manifests from tools/directory-names.json and the English manifest.webmanifest. Keep these generated files and offline.html with the sources. Run this build after changing any label, icon path or manifest setting.

Open [the preview](http://127.0.0.1:4173/). A different port can be passed as the last argument. To run the optional browser tests in a second terminal, make Playwright available to Node and install Microsoft Edge. The test uses a fresh browser profile. Change the URL if using a different local port.

```sh
node tools/counter-check.mjs http://127.0.0.1:4173/
```

## Publication

After release authorization, use `node tools/publish.mjs` on clean main with the confirmed origin. Fill all 18 localized display names in `tools/directory-names.json` before publishing. Both Chinese entries need Chinese text. The publisher always checks the names before changing the version or pushing. The publisher uses the sibling webapp-kit and webApps checkouts and authenticated GitHub CLI to verify the public deployment and update the shared directory. Retry the same command after fixing a failed sync. Check the live UI separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)

## Version history

Open Help (?) and expand **Version history** while online to open a previous release in a new tab or download its standalone HTML. The three latest older releases appear first. Saved settings stay separate. Older builds are fixed and do not get updates. For a confirmed release, run `node tools/publish.mjs` on a clean main branch after verifying the previous deployment. The publisher archives that release before incrementing the version. See [handoff](docs/HISTORY.md).
