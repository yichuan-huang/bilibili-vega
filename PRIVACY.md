# Privacy

The app runs on the TV. It uses Bilibili and its delivery networks for browsing, account verification, playback, images, comments, subtitles and chat. These services can see IP addresses, query terms, media identifiers and request times. Logged-in requests can be linked to an account.

Login uses Bilibili QR authorization and the system cookie store. Search history and resume positions are local and scoped to the current account or guest. Signing out clears the associated local search and resume records and cookies. Clearing application data removes saved settings. Account history sync is optional and sends the current video, part and playback position to Bilibili. Social actions require user input.

The cast receiver is enabled by default in the foreground. Devices on the local network can discover its name, address and generated ID, send URLs and playback commands, and see playback state. Turn it off from Cast. Use a trusted network. A lookup of the original video may send a title to Bilibili. The app does not send the phone's signed URL as a search term.

Translation and segment lookup are separately disabled by default. Translation sends the selected subtitle text and target language to Google Translate. Segment lookup sends the BV ID and CID to the community service at `bsb.prts.cc` with credentials omitted. Automatic skipping has a separate switch. See [the in-app policy](docs/privacy.html) in Chinese, English and Spanish.

Use synthetic data for diagnostics. Keep account credentials, local network addresses, device identifiers, full playback URLs and private records out of reports and issue submissions.
