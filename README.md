# Demo content

The content a backend would deliver to the app: teams, shows, episodes, news, shorts, people, and their pictures, audio and video. All names are fictional.

- `content.json`: the records. Its shape is `DemoContent` in the app (`src/flows/_mocks/demoContentTypes.ts`).
- `media/`: the files the records point to (`/media/...`).

## Show the app with this content

1. Put this folder into the app folder as `demo`.
2. In the app folder run `node demo/connect.mjs`.
3. Start or build the app as usual.

To go back to the app with placeholders, remove `demo` and `public/media`.

After changing the structure of `content.json`, run `node demo/make-placeholder.mjs` to refresh the app's placeholders.

## Publish the demo site

From the app folder run `node demo/build-site.mjs /Podcast-app/ <output folder>` and publish the output folder to GitHub Pages of a repository named `Podcast-app`. The first argument is the folder in the site's address.

`site/` holds what only the published demo needs: the cache for repeat visits, the Install app button for Chrome on a computer and the pictures for its install window.

The sample voices are for non-commercial use only. Photos and video are licensed stock.
