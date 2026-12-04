MUG & MEADOW — MY REIKI JOURNEY — TEST EDITION

INSTALLATION
Upload ALL files in this ZIP, preserving the audio/ folder, into a new folder (for example reiki/) in the existing GitHub Pages website. Visit https://mugandmeadow.ca/reiki/ after deployment. Do not add a navigation link until the owner approves the test. An unlinked page is not private. No external service or account is required for the player. The logo is embedded directly in index.html; the separate PNG is supplied as a reusable asset.

TEST
1. Select timing, hand positions, transition time, and chime level.
2. Prepare my session, then press Begin practice.
3. Check playback and chimes with screen locked on Android and iPhone. Download my MP3 is the fallback for playback in the device's music player.
4. Check journal save, reload, export and completion tracking on the actual hosted origin.

AUDIO
Original flute-and-harp arrangement using the approved excerpt and additional sampled instrumental phrases; digitally synthesized birdsong, no rain or piano. The short cue is recovered from version 7. Music is encoded as independent fixed-size MP3 frames and assembled into one continuous downloadable file. At 48 kHz, frame-level rounding changes nominal duration by fractions of a second. Chime level is selected before preparing; overall volume is controlled by the device. Default: 12 positions at 3 minutes, 10 seconds to move, 1 minute opening and closing, plus a 10-second closing cue. The first transition follows the opening if enabled.

LIMITATIONS
Background playback varies by browser and operating system; a downloaded test MP3 played with the screen locked on the owner’s Android phone; hosted player and iPhone still require testing. Browser storage is local and not encrypted by this app. Export important entries; clearing browser data may erase them. Downloaded MP3s do not automatically mark days complete. Long audio may require substantial memory or storage. This is a companion to training, not treatment advice.

PRIVACY
The player stores preferences, progress and journal entries in localStorage on the user’s device. It does not send these records to a server, use analytics or require an account. Ordinary hosting access logs may still exist. Device/browser access can expose locally saved records; they are not encrypted by this app. The notice above the player and beside the journal describes these limitations. Installable/offline web app support is included in Version 8; hosted device testing is required.


MUSINGS FROM THE MEADOW
Only The Art of Becoming is included, transcribed from the supplied post. Social hashtags and sign-off are replaced by brand attribution and copyright. Future approved musings can be appended to the array in musings-content.js with a unique id, title, year, paragraphs and prompt. The initial HTML also contains the first article as a fallback for local previews. The secure publishing system is not included. Installable/offline support is included in Version 8 but awaits hosted device testing. Journal entries and favourites are local to the browser.

VERSION 8 — INSTALLATION AND PRIVATE BACKUP
The manifest and scoped service worker cache the two pages, embedded sound library, branding and musing content. Open the HTTPS test page, wait for the offline-ready message, install from the browser menu, then open the installed app online and verify its own offline-ready message. Cache storage can be cleared by the device/browser. On iPhone, installation may create a separate local data store. Back up before switching contexts.
A private JSON backup contains only Sanctuary storage keys. Restore validates the file and replaces the Sanctuary records after confirmation. The backup is not encrypted. No upload or server-side record is used.
When publishing new content, increment the service-worker cache version so installed apps can fetch the updated content. Close and reopen the app after an update.
TEST STATUS: JS syntax, HTML IDs, file references and unchanged original audio/content verified. Local HTTP browser test was blocked by the environment; installation, offline behaviour and backup/restore still require hosted testing.
