/* ==========================================================================
   NexusAuth - Shared Utilities, LocalStorage Helpers & UI Animations
   ==========================================================================
   SECURITY NOTE:
   This is an educational front-end-only demonstration project. Browser
   LocalStorage is NOT secure for storing passwords in production systems.
   Real-world applications must use server-side authentication and strong
   cryptographic password hashing (e.g., Argon2 or bcrypt).
   ========================================================================== */

"use strict";

/**
 * Meaningful LocalStorage keys used across the authentication system.
 */
const STORAGE_KEYS = {
  REGISTERED_USERS: "registeredUsers",
  LOGGED_IN_USER: "loggedInUser",
  LOGIN_ATTEMPTS: "loginAttempts",
  ACCOUNT_LOCK_UNTIL: "accountLockUntil"
};

/* ==========================================================================
   LocalStorage Management Functions
   ========================================================================== */

/**
 * Retrieve the list of all registered users from LocalStorage.
 * @returns {Array<Object>} Array of user objects ({ fullName, email, password, createdAt })
 */
function getRegisteredUsers() {
  try {
    const rawData = localStorage.getItem(STORAGE_KEYS.REGISTERED_USERS);
    if (!rawData) return [];
    const parsed = JSON.parse(rawData);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to read registeredUsers from LocalStorage:", error);
    return [];
  }
}

/**
 * Persist the array of registered users into LocalStorage.
 * @param {Array<Object>} users - Updated array of registered user objects
 */
function saveRegisteredUsers(users) {
  localStorage.setItem(STORAGE_KEYS.REGISTERED_USERS, JSON.stringify(users));
}

/**
 * Find a registered user by email (case-insensitive).
 * @param {string} email - Email address to search for
 * @returns {Object|undefined} Matching user object if found
 */
function findUserByEmail(email) {
  const normalized = email.trim().toLowerCase();
  const users = getRegisteredUsers();
  return users.find((user) => user.email.toLowerCase() === normalized);
}

/**
 * Retrieve the currently logged-in user session from LocalStorage.
 * @returns {Object|null} Active session object or null if not logged in
 */
function getLoggedInUser() {
  try {
    const rawSession = localStorage.getItem(STORAGE_KEYS.LOGGED_IN_USER);
    return rawSession ? JSON.parse(rawSession) : null;
  } catch (error) {
    console.error("Failed to read loggedInUser from LocalStorage:", error);
    return null;
  }
}

/**
 * Save the active user session to LocalStorage.
 * @param {Object} sessionData - { fullName, email, loginTime }
 */
function setLoggedInUser(sessionData) {
  localStorage.setItem(STORAGE_KEYS.LOGGED_IN_USER, JSON.stringify(sessionData));
}

/**
 * Clear ONLY the active session key (keeps registeredUsers intact).
 */
function clearLoggedInUser() {
  localStorage.removeItem(STORAGE_KEYS.LOGGED_IN_USER);
}

/**
 * Get the current count of consecutive failed login attempts.
 * @returns {number} Failed attempt count (0 or positive integer)
 */
function getLoginAttempts() {
  const raw = localStorage.getItem(STORAGE_KEYS.LOGIN_ATTEMPTS);
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
}

/**
 * Save the failed login attempts counter in LocalStorage.
 * @param {number} count - Number of failed attempts
 */
function setLoginAttempts(count) {
  localStorage.setItem(STORAGE_KEYS.LOGIN_ATTEMPTS, String(count));
}

/**
 * Get the Unix timestamp (ms) until which login is locked.
 * @returns {number} Timestamp in milliseconds (0 if not locked)
 */
function getAccountLockUntil() {
  const raw = localStorage.getItem(STORAGE_KEYS.ACCOUNT_LOCK_UNTIL);
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) || parsed <= 0 ? 0 : parsed;
}

/**
 * Save the lock expiration timestamp in LocalStorage.
 * @param {number} timestampMs - Future timestamp in milliseconds
 */
function setAccountLockUntil(timestampMs) {
  localStorage.setItem(STORAGE_KEYS.ACCOUNT_LOCK_UNTIL, String(timestampMs));
}

/**
 * Remove the temporary account lock timestamp from LocalStorage.
 */
function clearAccountLock() {
  localStorage.removeItem(STORAGE_KEYS.ACCOUNT_LOCK_UNTIL);
}

/* ==========================================================================
   Shared Validation Helpers
   ========================================================================== */

/**
 * Check that Full Name is present and does not contain only whitespace.
 * @param {string} name
 * @returns {boolean}
 */
function isValidFullName(name) {
  return typeof name === "string" && name.trim().length > 0;
}

/**
 * Validate standard email format.
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return typeof email === "string" && emailRegex.test(email.trim());
}

/**
 * Evaluate password strength and individual security rules.
 * Rules: min 8 chars, >= 1 uppercase, >= 1 number, >= 1 special char.
 * @param {string} password
 * @returns {Object} Detailed rule flags, score (0-4), and overall validity
 */
function evaluatePassword(password) {
  const value = typeof password === "string" ? password : "";
  const rules = {
    length: value.length >= 8,
    uppercase: /[A-Z]/.test(value),
    number: /[0-9]/.test(value),
    special: /[^A-Za-z0-9\s]/.test(value)
  };

  const score = Object.values(rules).filter(Boolean).length;
  const isValid = rules.length && rules.uppercase && rules.number && rules.special;

  return {
    ...rules,
    score,
    isValid
  };
}

/**
 * Update Bootstrap input validation classes and custom feedback message.
 * @param {HTMLElement} inputEl
 * @param {HTMLElement|null} feedbackEl
 * @param {boolean|null} isValid - true for valid, false for invalid, null to reset
 * @param {string} message
 */
function setFieldState(inputEl, feedbackEl, isValid, message = "") {
  if (!inputEl) return;

  inputEl.classList.remove("is-valid", "is-invalid");
  if (isValid === true) {
    inputEl.classList.add("is-valid");
  } else if (isValid === false) {
    inputEl.classList.add("is-invalid");
  }

  if (feedbackEl) {
    feedbackEl.textContent = message;
    feedbackEl.classList.remove("text-error", "text-success-neon");
    if (isValid === true && message) {
      feedbackEl.classList.add("text-success-neon");
    } else if (isValid === false && message) {
      feedbackEl.classList.add("text-error");
    }
  }
}

/* ==========================================================================
   SweetAlert2 Dark Purple Theme Helper
   ========================================================================== */

/**
 * Display a styled SweetAlert2 popup matching the NexusAuth neon theme.
 * @param {Object} options - SweetAlert2 configuration options
 * @returns {Promise} SweetAlert2 result promise
 */
function showNeonAlert(options) {
  if (typeof Swal === "undefined") {
    alert(options.text || options.title || "Notification");
    return Promise.resolve({ isConfirmed: true });
  }

  const neonSwal = Swal.mixin({
    customClass: {
      popup: "swal-neon-popup",
      title: "swal-neon-title",
      htmlContainer: "swal-neon-html",
      confirmButton: "swal-neon-confirm",
      cancelButton: "swal-neon-cancel"
    },
    buttonsStyling: false,
    background: "#1A1045",
    color: "#F8FAFC"
  });

  return neonSwal.fire(options);
}

/* ==========================================================================
   Shared UI & Animation Initializers
   ========================================================================== */

/**
 * Enable smooth show/hide password toggles on all toggle buttons.
 */
function initPasswordToggles() {
  const toggleButtons = document.querySelectorAll("[data-toggle-password]");

  toggleButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const targetId = button.getAttribute("data-toggle-password");
      const targetInput = document.getElementById(targetId);
      const icon = button.querySelector("i");

      if (!targetInput || !icon) return;

      const isHidden = targetInput.type === "password";
      targetInput.type = isHidden ? "text" : "password";

      icon.classList.toggle("bi-eye-fill", !isHidden);
      icon.classList.toggle("bi-eye-slash-fill", isHidden);

      button.classList.remove("is-toggled");
      // Trigger reflow so the pop animation replays cleanly on every click
      void button.offsetWidth;
      button.classList.add("is-toggled");
    });
  });
}

/**
 * Generate lightweight floating glowing particles in the background scene.
 */
function initParticles() {
  const container = document.getElementById("particlesContainer");
  if (!container) return;

  // Respect user's reduced motion preference
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const particleCount = window.innerWidth < 576 ? 12 : 20;
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < particleCount; i += 1) {
    const particle = document.createElement("span");
    const size = Math.floor(Math.random() * 5) + 3; // 3px to 7px
    const leftPercent = Math.random() * 100;
    const duration = Math.random() * 10 + 10; // 10s to 20s
    const delay = Math.random() * -18; // Start staggered across viewport

    particle.className = i % 2 === 0 ? "particle" : "particle particle-purple";
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.left = `${leftPercent}%`;
    particle.style.animationDuration = `${duration}s`;
    particle.style.animationDelay = `${delay}s`;

    fragment.appendChild(particle);
  }

  container.appendChild(fragment);
}

/**
 * Navigate to another page with a smooth fade-out transition.
 * @param {string} targetUrl - Destination relative URL
 */
function navigateWithTransition(targetUrl) {
  const shell = document.querySelector(".page-shell");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!shell || prefersReducedMotion) {
    window.location.href = targetUrl;
    return;
  }

  shell.classList.add("is-leaving");
  setTimeout(() => {
    window.location.href = targetUrl;
  }, 260);
}

/**
 * Attach smooth page fade-out transitions to marked anchor links.
 */
function initPageTransitions() {
  const links = document.querySelectorAll("a[data-transition]");
  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("#")) return;

      event.preventDefault();
      navigateWithTransition(href);
    });
  });
}

// Initialize shared visuals and interactions once DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  initParticles();
  initPasswordToggles();
  initPageTransitions();
});
