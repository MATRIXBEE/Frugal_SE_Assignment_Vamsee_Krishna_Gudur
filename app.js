const form = document.getElementById('registrationForm');
const submitBtn = document.getElementById('submitBtn');
const summaryErrors = document.getElementById('summaryErrors');
const toast = document.getElementById('successToast');
const closeToastBtn = document.getElementById('closeToast');
const progressLabel = document.getElementById('progressLabel');
const progressFill = document.getElementById('progressFill');
const progressTrack = document.querySelector('.progress-track');

const countrySelect = document.getElementById('country');
const stateSelect = document.getElementById('state');
const citySelect = document.getElementById('city');
const phoneCodeSelect = document.getElementById('phoneCode');

const passwordInput = document.getElementById('password');
const passwordStrengthLabel = document.getElementById('passwordStrengthLabel');
const passwordStrengthBar = document.getElementById('passwordStrengthBar');
const confirmPasswordInput = document.getElementById('confirmPassword');

const disposableDomains = ['tempmail.com', 'mailinator.com', '10minutemail.com', 'guerrillamail.com'];
let locationData = window.__LOCATION_DATA__ || {};
let geoDataLoaded = Boolean(Object.keys(locationData).length);

const errorMessages = {};
window.__formErrors = errorMessages;
let hasAttemptedSubmit = false;
const requiredKeys = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'gender',
  'country',
  'state',
  'city',
  'password',
  'confirmPassword',
  'terms',
];
const completionStatus = {};
function resetCompletionStatus() {
  requiredKeys.forEach((key) => {
    completionStatus[key] = false;
  });
}
resetCompletionStatus();

function setCompletion(key, isValid) {
  if (key in completionStatus) {
    completionStatus[key] = Boolean(isValid);
  }
}

function populateCountries() {
  countrySelect.innerHTML = '<option value="">Select country</option>';
  const countries = Object.keys(locationData).sort((a, b) => a.localeCompare(b));
  countries.forEach((country) => {
    const option = document.createElement('option');
    option.value = country;
    option.textContent = country;
    countrySelect.append(option);
  });
  populatePhoneCodes();
}

function populateStates(country) {
  stateSelect.innerHTML = '<option value="">Select state</option>';
  citySelect.innerHTML = '<option value="">Select city</option>';

  const subdivisions = locationData[country]?.subdivisions ?? [];
  if (!country || !subdivisions.length) return;

  subdivisions.forEach((subdivision) => {
    const option = document.createElement('option');
    option.value = subdivision.name;
    option.textContent = subdivision.name;
    stateSelect.append(option);
  });
}

function populateCities(country, state) {
  citySelect.innerHTML = '<option value="">Select city</option>';

  if (!country || !state) return;

  const subdivision = locationData[country]?.subdivisions?.find((entry) => entry.name === state);
  const cities = subdivision?.cities ?? [];
  cities.forEach((city) => {
    const option = document.createElement('option');
    option.value = city;
    option.textContent = city;
    citySelect.append(option);
  });
}

function populatePhoneCodes() {
  if (!phoneCodeSelect) return;
  phoneCodeSelect.innerHTML = '<option value="">Code</option>';
  Object.entries(locationData)
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([country, data]) => {
      const dial = data.phoneCode;
      if (!dial) return;
      const option = document.createElement('option');
      option.value = dial;
      option.textContent = `${dial} (${country})`;
      phoneCodeSelect.append(option);
    });
}

function syncPhoneCode(country) {
  if (!phoneCodeSelect) return;
  const dial = locationData[country]?.phoneCode;
  if (dial) {
    phoneCodeSelect.value = dial;
  }
}

function setFieldError(element, message) {
  const container = element.closest('.field') || element.closest('fieldset');
  const errorEl = container?.querySelector('.error');

  if (message) {
    container?.classList.add('invalid');
    if (errorEl) errorEl.textContent = message;
  } else {
    container?.classList.remove('invalid');
    if (errorEl) errorEl.textContent = '';
  }
}

function updateSummary() {
  if (!hasAttemptedSubmit) {
    summaryErrors.hidden = true;
    summaryErrors.textContent = '';
    return;
  }

  const messages = Object.values(errorMessages).filter(Boolean);
  if (!messages.length) {
    summaryErrors.hidden = true;
    summaryErrors.textContent = '';
    return;
  }

  summaryErrors.hidden = false;
  summaryErrors.innerHTML = `<strong>Please fix the following:</strong><ul>${messages
    .map((msg) => `<li>${msg}</li>`)
    .join('')}</ul>`;
}

function validateTextField(fieldId, label) {
  const input = document.getElementById(fieldId);
  const value = input.value.trim();
  if (!value) {
    const msg = `${label} is required.`;
    errorMessages[fieldId] = msg;
    setFieldError(input, msg);
    setCompletion(fieldId, false);
    return false;
  }
  errorMessages[fieldId] = '';
  setFieldError(input, '');
  setCompletion(fieldId, true);
  return true;
}

function validateEmail() {
  const input = document.getElementById('email');
  const email = input.value.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let msg = '';

  if (!email) {
    msg = 'Email is required.';
  } else if (!emailRegex.test(email)) {
    msg = 'Enter a valid email address.';
  } else {
    const domain = email.split('@')[1]?.toLowerCase();
    if (disposableDomains.includes(domain)) {
      msg = 'Disposable email domains are not allowed.';
    }
  }

  errorMessages.email = msg;
  setFieldError(input, msg);
  setCompletion('email', !msg);
  return !msg;
}

function validatePhone() {
  const input = document.getElementById('phone');
  const dialSelect = phoneCodeSelect;
  const phone = input.value.trim();
  const selectedDialCode = dialSelect?.value.trim() ?? '';
  const country = countrySelect.value;
  let msg = '';
  let target = input;

  if (dialSelect && !selectedDialCode) {
    msg = 'Select a country code.';
    target = dialSelect;
  } else if (!phone) {
    msg = 'Phone number is required.';
  } else if (!/^[+\d][\d\s-]{5,}$/.test(phone)) {
    msg = 'Enter a valid phone number.';
  } else if (country && dialSelect) {
    const expectedCode = locationData[country]?.phoneCode;
    if (expectedCode && selectedDialCode !== expectedCode) {
      msg = `Use the ${expectedCode} code for ${country}.`;
      target = dialSelect;
    }
  }

  if (!msg) {
    setFieldError(input, '');
    if (dialSelect) setFieldError(dialSelect, '');
  } else {
    setFieldError(target || input, msg);
  }

  errorMessages.phone = msg;
  setCompletion('phone', !msg);
  return !msg;
}

function validateGender() {
  const radios = [...document.querySelectorAll('input[name="gender"]')];
  const isChecked = radios.some((radio) => radio.checked);
  const container = radios[0]?.closest('fieldset');
  const errorEl = document.getElementById('genderError');

  if (!isChecked) {
    const msg = 'Please select a gender option.';
    errorMessages.gender = msg;
    container?.classList.add('invalid');
    errorEl.textContent = msg;
    setCompletion('gender', false);
    return false;
  }

  errorMessages.gender = '';
  container?.classList.remove('invalid');
  errorEl.textContent = '';
  setCompletion('gender', true);
  return true;
}

function validateDropdown(selectEl, key, label) {
  if (!selectEl.value) {
    const msg = `${label} is required.`;
    errorMessages[key] = msg;
    setFieldError(selectEl, msg);
    setCompletion(key, false);
    return false;
  }
  errorMessages[key] = '';
  setFieldError(selectEl, '');
  setCompletion(key, true);
  return true;
}

function checkPasswordStrength(password) {
  const checks = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
    password.length >= 8,
  ];
  const score = checks.filter(Boolean).length;

  let label = 'Weak';
  let width = '33%';
  let color = 'var(--error)';

  if (score >= 4) {
    label = 'Strong';
    width = '100%';
    color = 'var(--success)';
  } else if (score === 3) {
    label = 'Medium';
    width = '66%';
    color = '#f6a609';
  }

  passwordStrengthLabel.textContent = `Strength: ${password ? label : '—'}`;
  passwordStrengthBar.style.width = password ? width : '0%';
  passwordStrengthBar.style.background = color;

  return score >= 5;
}

function validatePassword() {
  const value = passwordInput.value;
  let msg = '';

  if (!value) {
    msg = 'Password is required.';
  } else if (!checkPasswordStrength(value)) {
    msg =
      'Password must be 8+ chars with uppercase, lowercase, digit and special character.';
  } else {
    checkPasswordStrength(value);
  }

  errorMessages.password = msg;
  setFieldError(passwordInput, msg);
  setCompletion('password', !msg);
  return !msg;
}

function validateConfirmPassword() {
  const value = confirmPasswordInput.value;
  let msg = '';

  if (!value) {
    msg = 'Please confirm your password.';
  } else if (value !== passwordInput.value) {
    msg = 'Passwords do not match.';
  }

  errorMessages.confirmPassword = msg;
  setFieldError(confirmPasswordInput, msg);
  setCompletion('confirmPassword', !msg);
  return !msg;
}

function validateTerms() {
  const terms = document.getElementById('terms');
  const container = terms.closest('.field');
  const errorEl = document.getElementById('termsError');

  if (!terms.checked) {
    const msg = 'You must accept the Terms & Conditions.';
    errorMessages.terms = msg;
    container?.classList.add('invalid');
    errorEl.textContent = msg;
    setCompletion('terms', false);
    return false;
  }

  errorMessages.terms = '';
  container?.classList.remove('invalid');
  errorEl.textContent = '';
  setCompletion('terms', true);
  return true;
}

function formIsValid() {
  const validations = [
    validateTextField('firstName', 'First Name'),
    validateTextField('lastName', 'Last Name'),
    validateEmail(),
    validatePhone(),
    validateGender(),
    validateDropdown(countrySelect, 'country', 'Country'),
    validateDropdown(stateSelect, 'state', 'State'),
    validateDropdown(citySelect, 'city', 'City'),
    validatePassword(),
    validateConfirmPassword(),
    validateTerms(),
  ];

  return validations.every(Boolean);
}

function toggleSubmit() {
  const ready =
    form.checkValidity() &&
    !Object.values(errorMessages).some(Boolean) &&
    document.getElementById('terms').checked;

  submitBtn.disabled = !ready;
  updateProgressIndicator();
}

function updateProgressIndicator() {
  if (!progressFill || !progressLabel) return;
  const total = requiredKeys.length;
  const completed = requiredKeys.filter((key) => completionStatus[key]).length;
  const percent = Math.round((completed / total) * 100);
  progressFill.style.width = `${percent}%`;
  progressLabel.textContent =
    percent === 100 ? 'All set! Ready to submit.' : `${percent}% complete`;
  progressTrack?.setAttribute('aria-valuenow', String(percent));
}

function showToast() {
  toast.style.display = 'block';
  setTimeout(() => (toast.style.display = 'none'), 6000);
}

function hideToast() {
  toast.style.display = 'none';
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  hasAttemptedSubmit = true;
  const isValid = formIsValid();
  updateSummary();
  if (!isValid) {
    toggleSubmit();
    return;
  }

  summaryErrors.hidden = true;
  summaryErrors.textContent = '';
  showToast();
  form.reset();
  passwordStrengthLabel.textContent = 'Strength: —';
  passwordStrengthBar.style.width = '0%';
  Object.keys(errorMessages).forEach((key) => (errorMessages[key] = ''));
  document
    .querySelectorAll('.invalid')
    .forEach((node) => node.classList.remove('invalid'));
  hasAttemptedSubmit = false;
  resetCompletionStatus();
  toggleSubmit();
});

form.addEventListener('reset', () => {
  setTimeout(() => {
    hasAttemptedSubmit = false;
    summaryErrors.hidden = true;
    summaryErrors.textContent = '';
    passwordStrengthLabel.textContent = 'Strength: —';
    passwordStrengthBar.style.width = '0%';
    Object.keys(errorMessages).forEach((key) => (errorMessages[key] = ''));
    document
      .querySelectorAll('.invalid')
      .forEach((node) => node.classList.remove('invalid'));
    resetCompletionStatus();
    toggleSubmit();
  }, 0);
});

[
  ['firstName', () => validateTextField('firstName', 'First Name')],
  ['lastName', () => validateTextField('lastName', 'Last Name')],
  ['email', validateEmail],
  ['phone', validatePhone],
  ['country', () => validateDropdown(countrySelect, 'country', 'Country')],
  ['state', () => validateDropdown(stateSelect, 'state', 'State')],
  ['city', () => validateDropdown(citySelect, 'city', 'City')],
  ['password', validatePassword],
  ['confirmPassword', validateConfirmPassword],
].forEach(([id, fn]) => {
  const el = document.getElementById(id);
  const inputDriven = ['firstName', 'lastName', 'email', 'phone', 'password', 'confirmPassword'].includes(id);
  const eventName = inputDriven ? 'input' : 'change';
  el.addEventListener(eventName, () => {
    fn();
    updateSummary();
    toggleSubmit();
  });
  if (id === 'password') {
    el.addEventListener('input', () => {
      checkPasswordStrength(passwordInput.value);
    });
  }
});

confirmPasswordInput.addEventListener('input', () => {
  validateConfirmPassword();
  updateSummary();
  toggleSubmit();
});

document.querySelectorAll('input[name="gender"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    validateGender();
    updateSummary();
    toggleSubmit();
  });
});

document.getElementById('terms').addEventListener('change', () => {
  validateTerms();
  updateSummary();
  toggleSubmit();
});

countrySelect.addEventListener('change', (event) => {
  populateStates(event.target.value);
  validateDropdown(countrySelect, 'country', 'Country');
  syncPhoneCode(event.target.value);
  validatePhone();
  updateSummary();
  toggleSubmit();
});

stateSelect.addEventListener('change', (event) => {
  populateCities(countrySelect.value, event.target.value);
  validateDropdown(stateSelect, 'state', 'State');
  updateSummary();
  toggleSubmit();
});

citySelect.addEventListener('change', () => {
  validateDropdown(citySelect, 'city', 'City');
  updateSummary();
  toggleSubmit();
});

if (phoneCodeSelect) {
  phoneCodeSelect.addEventListener('change', () => {
    validatePhone();
    updateSummary();
    toggleSubmit();
  });
}

passwordInput.addEventListener('blur', validatePassword);
confirmPasswordInput.addEventListener('blur', validateConfirmPassword);

closeToastBtn.addEventListener('click', hideToast);

if (geoDataLoaded) {
  populateCountries();
} else {
  summaryErrors.hidden = false;
  summaryErrors.innerHTML =
    '<strong>Notice:</strong> Unable to load location data. Please refresh the page.';
}

toggleSubmit();
updateProgressIndicator();
window.forceValidate = () => {
  formIsValid();
  toggleSubmit();
  updateSummary();
};


