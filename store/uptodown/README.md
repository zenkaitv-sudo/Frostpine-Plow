# Frostpine Plow: Uptodown release

## Release files

| Item | Path |
| --- | --- |
| Signed APK for upload | `release/FrostpinePlow-1.0-uptodown.apk` |
| Store icon, 512 × 512 PNG | `store/uptodown/icon-512.png` |
| Six landscape gameplay previews, 1920 × 1080 PNG | `store/uptodown/screenshots/` |
| Console listing text | `store/uptodown/listing.txt` |
| Privacy policy | `PRIVACY_POLICY.md` |
| Signing key and passwords (private) | `android/frostpine-release.jks`, `android/keystore.properties` |

The APK is `com.frostpine.plow`, version `1.0` (`versionCode 1`), minSdk 26,
targetSdk 37, landscape, and signed with the release certificate whose SHA-256
starts `cd8cb522` and ends `8de150`. The signing files are ignored by
`android/.gitignore`; keep a separate secure backup so future updates can use
the same key. Do not upload the signing files to Uptodown.

The signing files are **APK credentials**, not Uptodown account credentials.
No Uptodown console login or API token is stored in this project or in the
Stack or Stop reference project. Sign in to the [Uptodown Developers Console](https://www.uptodown.dev)
with your developer account.

## Before submission

1. Review the six screenshots against the installed Android app. They are
   captures of the running game in Chrome's Android touch emulation, not
   captures from a physical phone. Replace any that differ from the app.
2. Install and play the release APK on an Android device before submitting it.
   A debug build has a different signing key, so Android may require uninstalling
   the debug build first; that removes its locally saved progress. The connected
   phone ran the debug-signed 1.0 app and its map and garage scroll correctly.
   Its saved progress was preserved, so the differently signed release APK was
   not installed over it. The release APK installed on the local emulator, but
   an emulator graphics/System UI failure prevented a visual release check.
3. Check the Uptodown **Organization** email before submitting. [Uptodown says](https://support.uptodown.com/hc/en-us/articles/360061401331-Layout-and-sections-of-the-Developers-Console)
   organization information, including that email, may appear publicly; the
   separate account login email stays private. The store screenshots here show
   a fresh game profile. The phone's screenshots with saved game progress are
   kept in the git-ignored `private-review/` folder with restricted permissions;
   they are not upload assets.

## Build and verify

Run `npm run android:release`. This follows the Stack or Stop release flow:
typecheck, build the web files, sync Capacitor, assemble the Android release
offline, copy the named APK into `release/`, and verify it with `apksigner`.
It also checks that the certificate matches the original 1.0 release key.
The script uses only existing local dependencies and requires JDK 21+ and the
Android SDK. Set `FROSTPINE_JAVA_HOME` if your default Java is older.

For each later update, increase `versionCode` and `versionName` in
`android/app/build.gradle`, then run the release command again. Keep the same
application ID and signing key. The script names the APK from Gradle's version
metadata, so the upload file matches the Android version.

## Uptodown submission

In the console, choose **Apps → Add new app**, select Android, and upload the
signed APK above. Fill the fields using `listing.txt`, upload the icon and
screenshots, then choose **Submit for review**. For later versions, use the
app's **Files → Add new version** section. Uptodown checks the package and
requires a higher version code for the newest update.

Current form details: [Uptodown publishing guide](https://support.uptodown.com/hc/en-us/articles/360053260491-How-to-publish-an-app-on-Uptodown).
