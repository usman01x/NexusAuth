/* ==========================================================================
   NexusAuth - Login Page Logic & 3-Attempts Lockout System
   Handles credential validation against LocalStorage, 3 failed attempt
   tracking, 60-second persistent lock timer, and active session creation.
   ========================================================================== */

"use strict";

const MAX_LOGIN_ATTEMPTS = 3;
const LOCK_DURATION_SECONDS = 60;
const LOCK_DURATION_MS = LOCK_DURATION_SECONDS * 1000;

document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  if (!loginForm) return;

  const emailInput = document.getElementById("loginEmail");
  const passwordInput = document.getElementById("loginPassword");
  const emailFeedback = document.getElementById("loginEmailFeedback");
  const passwordFeedback = document.getElementById("loginPasswordFeedback");
  const loginBtn = document.getElementById("loginBtn");

  const lockBanner = document.getElementById("lockBanner");
  const lockCountdown = document.getElementById("lockCountdown");
  const lockProgressBar = document.getElementById("lockProgressBar");

  let lockIntervalId = null;

  /**
   * Enable or disable the login form controls during an active lock.
   * @param {boolean} isLocked
   */
  function setFormLockedState(isLocked) {
    emailInput.disabled = isLocked;
    passwordInput.disabled = isLocked;
    loginBtn.disabled = isLocked;
    lockBanner.classList.toggle("d-none", !isLocked);
  }

  /**
   * Start or resume the 60-second account lock countdown timer.
   * Persists across page refreshes via LocalStorage (accountLockUntil).
   * @param {number} lockUntilTimestamp - Future timestamp in ms
   */
  function startLockCountdown(lockUntilTimestamp) {
    if (lockIntervalId) {
      clearInterval(lockIntervalId);
    }

    setFormLockedState(true);

    const updateTimer = () => {
      const remainingMs = lockUntilTimestamp - Date.now();

      if (remainingMs <= 0) {
        clearInterval(lockIntervalId);
        lockIntervalId = null;
        clearAccountLock();
        setLoginAttempts(0);
        setFormLockedState(false);
        lockProgressBar.style.width = "100%";

        showNeonAlert({
          icon: "info",
          title: "Account Unlocked",
          text: "Your 60-second cooldown has ended. You can try logging in again."
        });
        return;
      }

      const remainingSeconds = Math.ceil(remainingMs / 1000);
      const progressPercent = Math.max(0, Math.min(100, (remainingMs / LOCK_DURATION_MS) * 100));

      lockCountdown.textContent = `${remainingSeconds}s`;
      lockProgressBar.style.width = `${progressPercent}%`;
    };

    // Update immediately so there is zero delay on page load or lock trigger
    updateTimer();
    lockIntervalId = setInterval(updateTimer, 250);
  }

  /**
   * Check on initial page load if a lock is currently active in LocalStorage.
   */
  function checkExistingLock() {
    const lockUntil = getAccountLockUntil();
    if (lockUntil > Date.now()) {
      startLockCountdown(lockUntil);
    } else if (lockUntil !== 0) {
      // Lock already expired while user was away
      clearAccountLock();
      setLoginAttempts(0);
    }
  }

  // Clear validation errors as the user types
  emailInput.addEventListener("input", () => {
    setFieldState(emailInput, emailFeedback, null, "");
  });

  passwordInput.addEventListener("input", () => {
    setFieldState(passwordInput, passwordFeedback, null, "");
  });

  // Run initial lock check (prevents page refresh from bypassing the 60s lock)
  checkExistingLock();

  // Handle Login Form Submission
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    // Guard: Prevent login while lock is active
    const activeLockUntil = getAccountLockUntil();
    if (activeLockUntil > Date.now()) {
      const secondsLeft = Math.ceil((activeLockUntil - Date.now()) / 1000);
      startLockCountdown(activeLockUntil);
      await showNeonAlert({
        icon: "warning",
        title: "Account Locked",
        text: `Your account is temporarily locked. Please wait ${secondsLeft} seconds.`
      });
      return;
    }

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    // Step 1: Validate empty or malformed fields (DOES NOT count as a failed login attempt)
    if (!email || !isValidEmail(email)) {
      setFieldState(emailInput, emailFeedback, false, "Please enter a valid email address.");
      await showNeonAlert({
        icon: "error",
        title: "Invalid Email",
        text: "Please enter a valid email address before logging in."
      });
      emailInput.focus();
      return;
    }

    if (!password) {
      setFieldState(passwordInput, passwordFeedback, false, "Password is required.");
      await showNeonAlert({
        icon: "error",
        title: "Invalid Password",
        text: "Please enter your password."
      });
      passwordInput.focus();
      return;
    }

    // Step 2: Check credentials against LocalStorage registeredUsers
    const matchedUser = findUserByEmail(email);
    const isCredentialsValid = matchedUser && matchedUser.password === password;

    if (isCredentialsValid) {
      // Successful login: reset attempts & lock, create active session
      setLoginAttempts(0);
      clearAccountLock();

      setLoggedInUser({
        fullName: matchedUser.fullName,
        email: matchedUser.email,
        loginTime: new Date().toISOString()
      });

      await showNeonAlert({
        icon: "success",
        title: "Login Successful!",
        text: `Welcome back, ${matchedUser.fullName}!`,
        confirmButtonText: "Open Dashboard"
      });

      navigateWithTransition("welcome.html");
      return;
    }

    // Step 3: Handle failed login credentials (3-attempt lockout system)
    const attempts = getLoginAttempts() + 1;
    setLoginAttempts(attempts);

    setFieldState(emailInput, emailFeedback, false, "");
    setFieldState(passwordInput, passwordFeedback, false, "Incorrect email or password.");

    if (attempts === 1) {
      await showNeonAlert({
        icon: "error",
        title: "Incorrect Credentials",
        text: "Invalid email or password. Attempt 1 of 3 (2 attempts remaining)."
      });
    } else if (attempts === 2) {
      await showNeonAlert({
        icon: "warning",
        title: "Final Attempt Warning",
        text: "Invalid email or password. Attempt 2 of 3 (1 attempt remaining before a 60-second lock)."
      });
    } else if (attempts >= MAX_LOGIN_ATTEMPTS) {
      const lockUntil = Date.now() + LOCK_DURATION_MS;
      setAccountLockUntil(lockUntil);
      startLockCountdown(lockUntil);

      await showNeonAlert({
        icon: "warning",
        title: "Account Locked",
        text: "Maximum login attempts reached. Your account is temporarily locked!"
      });
    }
  });
});
