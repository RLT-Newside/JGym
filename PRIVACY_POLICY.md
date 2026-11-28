# Privacy Policy — JGym

**Last Updated:** 2026-11-28

## 1. Who We Are

JGym is a free, open-source fitness tracking application developed by Justin Marty (RLT-Newside). Source code is available at https://github.com/RLT-Newside/JGym.

## 2. Data We Collect

JGym stores the following data **locally on your device only**:

- Workout sessions (exercises, sets, reps, weight lifted)
- Custom exercises with muscle group associations
- Nutrition data (food entries, calories, protein, carbs, fat)
- Water intake logs
- Body weight history
- Activity/cardio entries
- Training plans and preferences
- App settings (theme, supporter status)

**All data remains on your device.** We do not operate servers that receive or store your data. If you set up the optional homelab sync (section 3), a copy goes to a server you run yourself.

## 3. Third-Party Services

JGym makes the following optional network requests:

### OpenFoodFacts (barcode scanning)
- **When:** Only when you scan a product barcode
- **What is sent:** The product barcode number
- **Recipient:** OpenFoodFacts (https://world.openfoodfacts.org)
- **Purpose:** Look up nutrition information for scanned products
- **You can opt out:** Enter nutrition data manually instead of scanning

### AI food photo scan (opt-in)
- **When:** Only when you take or choose a food photo with "Scan Photo", after you have configured an AI server and explicitly agreed to send photos to it
- **What is sent:** The food photo (and the API key you entered, if any)
- **Recipient:** The server you configure — a model you host yourself (e.g. Ollama) or a third party such as Anthropic. JGym cannot verify who operates that server and has no control over how it handles your photos
- **Purpose:** Estimate calories and macros for the photographed food
- **You can opt out:** Don't use "Scan Photo", or revoke consent via "Change AI server / revoke consent" in the scanner. The API key is stored on your device only and is excluded from "Export All" backups

### Homelab sync server (opt-in)
- **When:** Only after you enter a server address and token under Settings → Homelab Sync; then when the app starts or returns to the foreground and shortly after a workout is saved, if the server is reachable
- **What is sent:** A full backup of your JGym data (the same content as "Export All") and the token you entered
- **Recipient:** The server at the address you enter — normally the JGym sync server you run yourself, e.g. in your homelab. We never receive this data
- **Purpose:** Keep a backup you can restore, and provide statistics for your own Prometheus and Grafana
- **You can opt out:** Don't set up the sync, or tap "Disconnect" in Settings → Homelab Sync. The address and token are stored on your device only and are excluded from backups. Backups already stored on your server stay there until you delete them

### GitHub API (update check & supporter verification)
- **When:** On app startup
- **What is sent:** No personal data (plain GET requests)
- **Purpose:** Check for app updates and verify supporter activation codes

## 4. Data We Do NOT Collect

- No user accounts or registration
- No analytics or behavioral tracking
- No advertising identifiers
- No location data
- No device identifiers sent to servers
- No cookies

## 5. Your Rights

### Access
All your data is visible directly in the app at all times.

### Export (Data Portability)
Settings → Export All — downloads all your data as a portable JSON file.

### Deletion (Right to Erasure)
Settings → Delete All Data — permanently removes all stored data from your device. This action is irreversible.

### Withdraw Consent
You may uninstall the app at any time. All locally stored data is removed with the app.

## 6. Data Retention

Data is retained on your device until you manually delete it or uninstall the app. There is no automatic expiration.

## 7. Data Security

Your data is stored in the browser's localStorage on your device. On Android, this data is sandboxed within the app and inaccessible to other apps.

## 8. Children's Privacy

JGym is intended for users aged 13 and older. We do not knowingly collect data from children under 13. If you are under 13, please do not use this app without parental consent.

## 9. Changes to This Policy

We may update this privacy policy from time to time. Changes will be reflected in the "Last Updated" date above and in the app's release notes.

## 10. Contact

For privacy questions or data requests:
- GitHub Issues: https://github.com/RLT-Newside/JGym/issues
- Email: See repository contact information
