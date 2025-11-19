const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const screenshotsDir = path.join(projectRoot, '3_Screenshots');
const videoDir = path.join(projectRoot, '2_Screen_Recording');
const logsDir = path.join(projectRoot, '4_Logs');
const logFile = path.join(logsDir, 'automation_logs.txt');

const fileUrl = `file:///${path
  .resolve(projectRoot, 'index.html')
  .replace(/\\/g, '/')}`;

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

ensureDir(screenshotsDir);
ensureDir(videoDir);
ensureDir(logsDir);

const logger = fs.createWriteStream(logFile, { flags: 'a' });

function log(message) {
  const line = `${new Date().toISOString()} - ${message}`;
  console.log(line);
  logger.write(`${line}\n`);
}

async function fillBaseForm(page, { skipLastName = false } = {}) {
  await page.fill('#firstName', 'Asha');
  if (!skipLastName) {
    await page.fill('#lastName', 'Verma');
  }
  await page.fill('#email', 'asha.verma@example.com');
  await page.fill('#phone', '+91 98765 43210');
  await page.fill('#age', '24');
  await page.check('input[name="gender"][value="Female"]');
  await page.fill('#address', '221B Residency, MG Road');

  await page.selectOption('#country', 'India');
  await page.waitForTimeout(200);
  await page.selectOption('#state', 'Karnataka');
  await page.waitForTimeout(200);
  await page.selectOption('#city', 'Bengaluru');

  await page.fill('#password', 'Strong@1234');
  await page.fill('#confirmPassword', 'Strong@1234');
  await page.check('#terms');
  await page.evaluate(() => window.forceValidate && window.forceValidate());
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    recordVideo: { dir: videoDir, size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();

  let videoPath = '';

  try {
    log('Starting automation suite');
    await page.goto(fileUrl);
    log(`Opened page: ${await page.title()} @ ${fileUrl}`);

    // Flow A - Negative
    log('Running Flow A - Negative Scenario');
    await fillBaseForm(page, { skipLastName: true });
    await page.evaluate(() => {
      const form = document.getElementById('registrationForm');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await page.waitForSelector('#lastNameError:has-text("Last Name is required.")');
    await page.screenshot({ path: path.join(screenshotsDir, 'error-state.png'), fullPage: true });
    log('Captured error-state screenshot');

    // Reset form
    await page.click('button[type="reset"]');
    await page.waitForTimeout(500);

    // Flow B - Positive
    log('Running Flow B - Positive Scenario');
    await fillBaseForm(page);
    const readyState = await page.evaluate(() => ({
      formValid: document.getElementById('registrationForm').checkValidity(),
      submitDisabled: document.getElementById('submitBtn').disabled,
      errors: window.__formErrors,
      values: {
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        password: document.getElementById('password').value,
      },
    }));
    log(`Ready state before submit: ${JSON.stringify(readyState)}`);
    await page.click('#submitBtn');
    await page.waitForSelector('#successToast', { state: 'visible' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(screenshotsDir, 'success-state.png'), fullPage: true });
    log('Captured success-state screenshot');

    // Flow C - Logic validation
    log('Running Flow C - Logic Validation');
    await page.click('button[type="reset"]');
    await page.waitForTimeout(300);

    await page.selectOption('#country', 'USA');
    await page.waitForFunction(() => {
      return Array.from(document.querySelectorAll('#state option')).some(
        (opt) => opt.value === 'California'
      );
    });
    await page.selectOption('#state', 'California');
    await page.waitForFunction(() => {
      return Array.from(document.querySelectorAll('#city option')).some(
        (opt) => opt.value === 'San Francisco'
      );
    });
    await page.selectOption('#city', 'San Francisco');
    await page.screenshot({
      path: path.join(screenshotsDir, 'dropdown_logic.png'),
      fullPage: true,
    });
    log('Captured dropdown logic screenshot');

    await page.fill('#password', 'abc123');
    await page.fill('#confirmPassword', 'xyz789');
    await page.waitForFunction(
      () => document.getElementById('passwordStrengthLabel').textContent.includes('Weak')
    );
    await page.waitForSelector('#confirmPasswordError:has-text("Passwords do not match.")', {
      timeout: 2000,
    });
    await page.evaluate(() => window.forceValidate && window.forceValidate());
    await page.screenshot({
      path: path.join(screenshotsDir, 'password_strength.png'),
      fullPage: true,
    });
    log('Captured password strength screenshot');

    const invalidState = await page.evaluate(() => ({
      disabled: document.getElementById('submitBtn').disabled,
      errors: window.__formErrors,
    }));
    log(`Invalid state snapshot: ${JSON.stringify(invalidState)}`);
    if (!invalidState.disabled) {
      throw new Error('Submit button should remain disabled during invalid state.');
    }

    log('Automation completed successfully.');
    videoPath = await page.video().path();
  } catch (error) {
    log(`Automation failed: ${error.message}`);
    throw error;
  } finally {
    await page.close();
    await context.close();
    await browser.close();
  }

  if (videoPath) {
    const finalVideoPath = path.join(videoDir, 'automation_video.mp4');
    fs.copyFileSync(videoPath, finalVideoPath);
    log(`Saved automation video to ${finalVideoPath}`);
  }

  logger.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});


