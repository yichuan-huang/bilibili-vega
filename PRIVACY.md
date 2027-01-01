# Privacy

The app runs on the TV. It uses Bilibili and its delivery networks for browsing, account verification, playback, images, video comments and subtitles. Only the full edition requests danmaku and live chat when enabled. These services can see IP addresses, query terms, media identifiers and request times. Logged-in requests can be linked to an account.

Login uses Bilibili QR authorization and the system cookie store. Search history and resume positions are local and scoped to the current account or guest. Signing out clears the associated local search and resume records and cookies. Clearing application data removes saved settings. Account history sync is optional and sends the current video, part and playback position to Bilibili. Social actions require user input.

If playback goes into the background, the app can save one additional local record per account or guest. This contains a title, media identifiers, pause state, timestamp and video position when available. It excludes cast sessions, media URLs and credentials. On a cold launch, the app reads and removes the record for the current viewer. It ignores live records older than 30 minutes and video records older than 24 hours. These limits govern resumption. Removal happens on return, sign-out or clearing app data.

The viewer edition omits the receiver and its local discovery and command listeners. It ignores any existing cast and overlay preferences. The full edition enables the cast receiver by default in the foreground. Devices on the local network can discover its name, address and generated ID, send URLs and playback commands, and see playback state. Turn it off from Cast. Use a trusted network. A lookup of the original video may send a title to Bilibili. The app does not send the phone's signed URL as a search term.

Translation and segment lookup are separately disabled by default. Translation sends the selected subtitle text and target language to Google Translate. Segment lookup sends the BV ID and CID to the community service at `bsb.prts.cc` with credentials omitted. Automatic skipping has a separate switch. See [the in-app policy](docs/privacy.html) in Chinese, English and Spanish.

When the viewer goes into the background after live playback, it can read its own process's memory mapping metadata to find read-only media library pages the system can reload. The checks run locally. The app does not store, log or transmit the mapping records, library paths or addresses.

Use synthetic data for diagnostics. Keep account credentials, local network addresses, device identifiers, full playback URLs and private records out of reports and issue submissions.
