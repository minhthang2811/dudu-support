# DuDu Badminton website

The public web pages for [DuDu Badminton](https://minhthang2811.github.io/dudu-support/), the iPhone
and iPad warm-up, strength and stretching coach. The app's own code is in a private repository; this
one holds the site and the pages App Store Connect links to.

## Pages

| File | URL | Used for |
|---|---|---|
| `index.html` | https://minhthang2811.github.io/dudu-support/ | Marketing URL (English) |
| `vi/index.html` | https://minhthang2811.github.io/dudu-support/vi/ | Marketing page (Vietnamese) |
| `warm-up.html` | https://minhthang2811.github.io/dudu-support/warm-up | The follow-along warm-up guide |
| `vi/khoi-dong-cau-long.html` | https://minhthang2811.github.io/dudu-support/vi/khoi-dong-cau-long | The same guide in Vietnamese |
| `support.html` | https://minhthang2811.github.io/dudu-support/support | Support URL |
| `privacy-policy.html` | https://minhthang2811.github.io/dudu-support/privacy-policy | Privacy Policy URL |

**Don't move `support` or `privacy-policy`.** App Store Connect points at both, and the app links to
them from Profile → Settings (App Review asks for the privacy policy to be reachable inside the app,
guideline 5.1.1). Both pages are in English with a Vietnamese section at the end.

## Publishing

GitHub Pages serves the root of `main` as it is: plain HTML, one stylesheet (`assets/site.css`) and
one script (`assets/site.js`). `.nojekyll` turns Jekyll off, so there is no build step, and what you see
locally is what goes live. Push to `main` and the site updates within a minute or two.

English and Vietnamese pages come in pairs. Change both, and keep the `hreflang` links in each
`<head>` and in `sitemap.xml` pointing at each other.

## Keeping the pages true

- The eight moves, their timings and their wording are the app's Match-Day Warm-Up at the Quick length
  (`CareLibrary.swift`). The player on the guide reads them from the page's own list. The posters in
  `assets/warm-up-poster-*.png` are pictures of the same list, so redraw them if it changes.
- Numbers to check at each release: 67 moves, 212 stickers, iOS 17.
- Health claims follow the app's science page (`ScienceSource.swift`): strength and balance are the answer
  to injuries, stretching is for range of motion, and nothing promises more than its source.
- The site loads nothing from any other server: no fonts, no analytics, no embeds. The privacy policy
  says GitHub is the only one that receives a visit, so adding any of those means changing the policy.

## Keeping the privacy policy true

The policy says DuDu has no servers of its own and that the only place it sends
anything is the player's private iCloud (CloudKit container
`iCloud.com.minhthang.dudu`, via `CKSyncEngine`, end-to-end encrypted record
fields). DuDu is a native SwiftUI app with no third-party SDKs, so that holds as
long as:

- the only network traffic is CloudKit sync to the private database, which the
  player can switch off in Profile → Settings → iCloud sync;
- the only other way out is a link the user taps in Profile → Settings, which
  Safari opens;
- the voice coach keeps using Apple's on-device `AVSpeechSynthesizer`;
- nothing is added that phones home (analytics, crash reporting, ads) and no
  other kind of data is synced.

If any of that changes, the privacy policy here, the App Review notes and the
App Privacy answers in App Store Connect have to change together.
