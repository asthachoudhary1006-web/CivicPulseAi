/* ==========================================================================
   CivicPulse AI - Authentication Page Logic (Login & Register)
   Phase 1: Client-side validation & demo navigation.
   Phase 2: Will send POST requests to Flask /api/login and /api/register.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  // Password show/hide toggle buttons
  document.querySelectorAll(".toggle-pwd").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-target");
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";
      btn.textContent = isPassword ? "Hide" : "Show";
    });
  });

  // Citizen / Admin role toggle tabs (or default role via data-default-role)
  const loginForm = document.getElementById("loginForm");
  let selectedRole =
    (loginForm && loginForm.getAttribute("data-default-role")) || "citizen";
  const roleTabs = document.querySelectorAll(".role-tab");
  const loginHeading = document.getElementById("loginHeading");
  const loginHint = document.getElementById("loginDemoHint");

  roleTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      roleTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      selectedRole = tab.getAttribute("data-role");

      if (loginHeading) {
        loginHeading.textContent =
          selectedRole === "admin" ? "Admin Portal Login" : "Citizen Login";
      }
      if (loginHint) {
        loginHint.textContent =
          selectedRole === "admin"
            ? "Phase 2 preview: Enter any valid email and password (6+ chars) to open the Admin Dashboard."
            : "Phase 2 preview: Enter any valid email and password (6+ chars) to open the Citizen Dashboard.";
      }
    });
  });

  // Login Form Submit
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;
      let valid = true;

      const emailErr = document.getElementById("loginEmailErr");
      const pwdErr = document.getElementById("loginPwdErr");

      if (!email || !email.includes("@")) {
        emailErr.classList.add("show");
        valid = false;
      } else {
        emailErr.classList.remove("show");
      }

      if (!password || password.length < 6) {
        pwdErr.classList.add("show");
        valid = false;
      } else {
        pwdErr.classList.remove("show");
      }

      if (!valid) return;

      // Save demo session name for dashboard greeting
      localStorage.setItem("civicpulse_demo_user", email.split("@")[0]);
      localStorage.setItem("civicpulse_demo_role", selectedRole);

      showToast(`Signed in as ${selectedRole}. Redirecting...`);
      setTimeout(() => {
        window.location.href =
          selectedRole === "admin"
            ? "admin-dashboard.html"
            : "citizen-dashboard.html";
      }, 650);
    });
  }

  // Citizen Register Form Submit
  const registerForm = document.getElementById("registerForm");
  if (registerForm) {
    registerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("regName").value.trim();
      const email = document.getElementById("regEmail").value.trim();
      const phone = document.getElementById("regPhone").value.trim();
      const password = document.getElementById("regPassword").value;
      const confirm = document.getElementById("regConfirm").value;

      let valid = true;
      const toggleErr = (id, show) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle("show", show);
      };

      toggleErr("regNameErr", name.length < 2);
      if (name.length < 2) valid = false;

      toggleErr("regEmailErr", !email || !email.includes("@"));
      if (!email || !email.includes("@")) valid = false;

      toggleErr("regPhoneErr", phone.replace(/\D/g, "").length < 10);
      if (phone.replace(/\D/g, "").length < 10) valid = false;

      toggleErr("regPwdErr", password.length < 6);
      if (password.length < 6) valid = false;

      toggleErr("regConfirmErr", password !== confirm);
      if (password !== confirm) valid = false;

      if (!valid) return;

      localStorage.setItem("civicpulse_demo_user", name);
      localStorage.setItem("civicpulse_demo_role", "citizen");
      showToast("Account created (Phase 1 preview)! Redirecting to dashboard...");
      setTimeout(() => {
        window.location.href = "citizen-dashboard.html";
      }, 800);
    });
  }
});
