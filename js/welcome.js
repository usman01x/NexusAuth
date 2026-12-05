/* ==========================================================================
   NexusAuth - Welcome Dashboard Logic
   Enforces session protection, renders the active user's name and profile
   details from LocalStorage, and handles confirmed logout without deleting
   registered user accounts.
   ========================================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const welcomeShell = document.getElementById("welcomeShell");
  const welcomeUserName = document.getElementById("welcomeUserName");
  const welcomeUserEmail = document.getElementById("welcomeUserEmail");
  const welcomeLoginTime = document.getElementById("welcomeLoginTime");
  const userAvatarInitials = document.getElementById("userAvatarInitials");

  const logoutBtn = document.getElementById("logoutBtn");
  const navLogoutBtn = document.getElementById("navLogoutBtn");

  // 1. Session Protection: Block unauthorized access if no active session exists
  const activeUser = getLoggedInUser();
  if (!activeUser || !activeUser.fullName || !activeUser.email) {
    window.location.replace("login.html");
    return;
  }

  // Reveal protected dashboard once session is verified
  if (welcomeShell) {
    welcomeShell.classList.remove("auth-protected-hidden");
  }

  /**
   * Compute up to 2 uppercase initials from a user's full name.
   * @param {string} fullName
   * @returns {string}
   */
  function getInitials(fullName) {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "U";
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  /**
   * Format ISO login timestamp into a readable local date & time string.
   * @param {string} isoString
   * @returns {string}
   */
  function formatLoginTime(isoString) {
    if (!isoString) return "Just now";
    const parsedDate = new Date(isoString);
    if (Number.isNaN(parsedDate.getTime())) return "Just now";
    return parsedDate.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short"
    });
  }

  // 2. Populate Dashboard with Registered User's Details
  if (welcomeUserName) {
    welcomeUserName.textContent = activeUser.fullName;
  }
  if (welcomeUserEmail) {
    welcomeUserEmail.textContent = activeUser.email;
  }
  if (welcomeLoginTime) {
    welcomeLoginTime.textContent = formatLoginTime(activeUser.loginTime);
  }
  if (userAvatarInitials) {
    userAvatarInitials.textContent = getInitials(activeUser.fullName);
  }

  /**
   * Confirm logout via SweetAlert2, clear active session only, and redirect.
   */
  async function handleLogout() {
    const result = await showNeonAlert({
      icon: "question",
      title: "Logout Confirmation",
      text: "Are you sure you want to end your active session?",
      showCancelButton: true,
      confirmButtonText: "Yes, Logout",
      cancelButtonText: "Stay Logged In"
    });

    if (!result.isConfirmed) return;

    // Clear ONLY loggedInUser; registeredUsers remains preserved in LocalStorage
    clearLoggedInUser();

    await showNeonAlert({
      icon: "success",
      title: "Logout Successful",
      text: "You have been safely logged out.",
      confirmButtonText: "Back to Login"
    });

    navigateWithTransition("login.html");
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", handleLogout);
  }
  if (navLogoutBtn) {
    navLogoutBtn.addEventListener("click", handleLogout);
  }
});
