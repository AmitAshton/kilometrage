# PWA with on-device storage only

The app is a static PWA hosted on GitHub Pages, with all lease data and Odometer Readings stored only in the phone's browser storage (plus manual JSON export/import for backup). We chose this over a native SwiftUI app (needs Xcode, and either a $99/year developer account or re-installing every 7 days) and over a backend (cost, and personal data leaving the device). Odometer Readings are entered by hand because XPENG offers no public API and iOS sandboxing prevents reading another app's data.

## Consequences

- No iOS home-screen widget and no sync between devices.
- The repo is public (free GitHub Pages), so no personal lease values are hard-coded; they are entered once on first launch.
- Clearing Safari data or removing the home-screen app deletes everything not exported.
