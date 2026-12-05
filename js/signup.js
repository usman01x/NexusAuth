/* ==========================================================================
   NexusAuth - Signup Page Logic
   Handles real-time validation, password strength meter, duplicate email
   checks, LocalStorage user creation, and SweetAlert2 feedback.
   ========================================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const signupForm = document.getElementById("signupForm");
  if (!signupForm) return;

  const fullNameInput = document.getElementById("fullName");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const confirmPasswordInput = document.getElementById("confirmPassword");

  const fullNameFeedback = document.getElementById("fullNameFeedback");
  const emailFeedback = document.getElementById("emailFeedback");
  const passwordFeedback = document.getElementById("passwordFeedback");
  const confirmPasswordFeedback = document.getElementById("confirmPasswordFeedback");

  const strengthBar = document.getElementById("strengthBar");
  const strengthLabel = document.getElementById("strengthLabel");

  const reqLength = document.getElementById("reqLength");
  const reqUppercase = document.getElementById("reqUppercase");
  const reqNumber = document.getElementById("reqNumber");
  const reqSpecial = document.getElementById("reqSpecial");

  /**
   * Update a single checklist item's icon and met state.
   */
  function updateRequirementItem(element, isMet) {
    if (!element) return;
    const icon = element.querySelector("i");

    element.classList.toggle("met", isMet);
    if (icon) {
      icon.classList.toggle("bi-check-circle-fill", isMet);
      icon.classList.toggle("bi-circle", !isMet);
    }
  }

  /**
   * Update the password strength progress bar, label, and animated checklist.
   */
  function updatePasswordStrengthUI(password) {
    const result = evaluatePassword(password);

    updateRequirementItem(reqLength, result.length);
    updateRequirementItem(reqUppercase, result.uppercase);
    updateRequirementItem(reqNumber, result.number);
    updateRequirementItem(reqSpecial, result.special);

    strengthBar.className = "strength-bar-fill";

    if (!password) {
      strengthLabel.textContent = "Not set";
      strengthLabel.className = "small fw-semibold text-soft-muted";
      return result;
    }

    const levels = [
      { className: "strength-weak", label: "Weak", textClass: "text-danger" },
      { className: "strength-weak", label: "Weak", textClass: "text-danger" },
      { className: "strength-fair", label: "Fair", textClass: "text-warning" },
      { className: "strength-good", label: "Good", textClass: "text-info" },
      { className: "strength-strong", label: "Strong", textClass: "text-success" }
    ];

    const level = levels[result.score];
    strengthBar.classList.add(level.className);
    strengthLabel.textContent = level.label;
    strengthLabel.className = `small fw-semibold ${level.textClass}`;

    return result;
  }

  /**
   * Validate Full Name field in real time.
   */
  function validateNameField() {
    const value = fullNameInput.value;
    if (!isValidFullName(value)) {
      setFieldState(
        fullNameInput,
        fullNameFeedback,
        false,
        "Full name is required and cannot contain only spaces."
      );
      return false;
    }

    setFieldState(fullNameInput, fullNameFeedback, true, "Looks good!");
    return true;
  }

  /**
   * Validate Email format and check for duplicates in LocalStorage.
   */
  function validateEmailField() {
    const value = emailInput.value.trim();

    if (!isValidEmail(value)) {
      setFieldState(
        emailInput,
        emailFeedback,
        false,
        "Please enter a valid email address."
      );
      return false;
    }

    if (findUserByEmail(value)) {
      setFieldState(
        emailInput,
        emailFeedback,
        false,
        "This email is already registered."
      );
      return false;
    }

    setFieldState(emailInput, emailFeedback, true, "Email is available.");
    return true;
  }

  /**
   * Validate Password requirements in real time.
   */
  function validatePasswordField() {
    const value = passwordInput.value;
    const evaluation = updatePasswordStrengthUI(value);

    if (!evaluation.isValid) {
      setFieldState(
        passwordInput,
        passwordFeedback,
        false,
        "Must be 8+ chars with uppercase, number, and special character."
      );
      return false;
    }

    setFieldState(passwordInput, passwordFeedback, true, "Strong password!");
    return true;
  }

  /**
   * Validate Confirm Password matches Password.
   */
  function validateConfirmPasswordField() {
    const passwordValue = passwordInput.value;
    const confirmValue = confirmPasswordInput.value;

    if (!confirmValue) {
      setFieldState(
        confirmPasswordInput,
        confirmPasswordFeedback,
        false,
        "Please confirm your password."
      );
      return false;
    }

    if (confirmValue !== passwordValue) {
      setFieldState(
        confirmPasswordInput,
        confirmPasswordFeedback,
        false,
        "Passwords do not match."
      );
      return false;
    }

    setFieldState(confirmPasswordInput, confirmPasswordFeedback, true, "Passwords match!");
    return true;
  }

  // Real-time input listeners
  fullNameInput.addEventListener("input", validateNameField);
  emailInput.addEventListener("input", validateEmailField);

  passwordInput.addEventListener("input", () => {
    validatePasswordField();
    if (confirmPasswordInput.value.length > 0) {
      validateConfirmPasswordField();
    }
  });

  confirmPasswordInput.addEventListener("input", validateConfirmPasswordField);

  // Handle Signup Submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const fullName = fullNameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    // 1. Validate Full Name
    if (!isValidFullName(fullName)) {
      validateNameField();
      await showNeonAlert({
        icon: "error",
        title: "Registration Failed",
        text: "Full Name is required and cannot contain only spaces."
      });
      fullNameInput.focus();
      return;
    }

    // 2. Validate Email Format
    if (!isValidEmail(email)) {
      validateEmailField();
      await showNeonAlert({
        icon: "error",
        title: "Invalid Email",
        text: "Please enter a valid email address (e.g., ahmed@example.com)."
      });
      emailInput.focus();
      return;
    }

    // 3. Prevent Duplicate Email Registration
    if (findUserByEmail(email)) {
      validateEmailField();
      await showNeonAlert({
        icon: "warning",
        title: "Duplicate Email",
        text: "An account with this email address already exists. Please login instead."
      });
      emailInput.focus();
      return;
    }

    // 4. Validate Password Complexity
    const passwordEval = evaluatePassword(password);
    if (!passwordEval.isValid) {
      validatePasswordField();
      await showNeonAlert({
        icon: "error",
        title: "Invalid Password",
        text: "Password must be at least 8 characters and include 1 uppercase letter, 1 number, and 1 special character."
      });
      passwordInput.focus();
      return;
    }

    // 5. Validate Password Match
    if (password !== confirmPassword) {
      validateConfirmPasswordField();
      await showNeonAlert({
        icon: "error",
        title: "Password Mismatch",
        text: "Confirm Password does not match your password."
      });
      confirmPasswordInput.focus();
      return;
    }

    // 6. Save New Registered User to LocalStorage
    const users = getRegisteredUsers();
    users.push({
      fullName,
      email,
      password, // Educational front-end demo only
      createdAt: new Date().toISOString()
    });
    saveRegisteredUsers(users);

    // 7. Show Success Alert & Redirect to Login Page
    await showNeonAlert({
      icon: "success",
      title: "Registration Successful!",
      text: `Welcome aboard, ${fullName}! You can now log in with your credentials.`,
      confirmButtonText: "Go to Login"
    });

    navigateWithTransition("login.html");
  });
});
