# Frugal Testing – Registration Assignment

This repository contains a fully client-side registration experience plus an end-to-end automation harness that demonstrates the behaviours requested in the Frugal SE homework.

## 1. Project Structure

- `index.html`, `styles.css`, `app.js` – responsive registration form, validations, success/error UX.
- `automation/` – Playwright-based automation runner (`runAutomation.js`) and npm metadata.
- `2_Screen_Recording/automation_video.mp4` – recorded automation run.
- `3_Screenshots/` – screenshots captured during automation (`error-state.png`, `success-state.png`, `dropdown_logic.png`, `password_strength.png`).
- `4_Logs/automation_logs.txt` – timestamped automation log output.

## 2. Running the Web Demo

1. Use any static server (or simply open `index.html` in a modern browser).
2. Interact with the form – the submit button stays disabled until every required input is valid and Terms & Conditions is checked.
3. Successful submission surfaces the toast message “Registration Successful! Your profile has been submitted successfully.”

Responsive breakpoints tested: 360 px, 768 px, 1366 px.

## 3. Automation Suite

The automation flows are implemented with Playwright’s Chromium driver for speed and built-in video recording.

### Prerequisites

- Node.js 18+ installed
- One-time browser download: `npx playwright install chromium` (already run if the `ms-playwright` cache exists)

### Steps

```bash
cd automation
npm install        # installs @playwright/test if node_modules missing
cd ..
node automation/runAutomation.js
```

Artifacts land automatically:

- Screenshots inside `3_Screenshots/`
- Video recording saved to `2_Screen_Recording/automation_video.mp4`
- Detailed log appended to `4_Logs/automation_logs.txt`

### Covered Scenarios

- **Flow A – Negative:** Attempts submission without Last Name and captures inline/summary errors.
- **Flow B – Positive:** Fills every field correctly, asserts success toast, and takes `success-state.png`.
- **Flow C – Logic:** Verifies dependent dropdowns, password meter, confirm-password mismatch, and that the submit button stays disabled with invalid data. Also grabs `dropdown_logic.png` and `password_strength.png`.

Each major step is logged and mirrored in the screenshots to satisfy the PDF checklist.

## 4. Packaging Checklist

- ✅ Responsive + accessible UI
- ✅ Client-side validation & disposable email guard
- ✅ Country → State → City linkage
- ✅ Password meter + confirmation parity
- ✅ Disabled submit until every rule passes
- ✅ Success toast with specified copy
- ✅ Selenium/Playwright automation assets (screenshots, video, logs)
- ✅ README instructions (this file)

## 5. Next Steps for Final Submission

1. Zip the repo (or upload as-is) to the Drive folder named `<YourName>_Frugal_SE_Assignment` with the prescribed subfolders:
   - `1_Project_Source_Code/`
   - `2_Screen_Recording/`
   - `3_Screenshots/`
   - `4_Logs/`
   - `5_Social_Media_Proof/` *(add your proof screenshots here)*
2. Create the Word document `YourName_College_RollNumber.docx` that answers every PDF question and references the GitHub + Drive links.
3. Push everything to GitHub under `Frugal_SE_Assignment_<YourName>`.

Feel free to adapt the automation data (names, phone numbers, etc.) before sharing the final artefacts.


