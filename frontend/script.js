/* ==========================================================================
   CivicPulse AI - Shared localStorage Helpers & UI Utilities (Phase 2)
   Demo-only client-side storage (no MySQL or Flask backend connected yet).
   ========================================================================== */

const ISSUES_STORAGE_KEY = "civicpulse_issues";
const SESSION_STORAGE_KEY = "civicpulse_demo_session";

const DEFAULT_ISSUES = [
  {
    id: "CP-2026-1001",
    title: "Deep Pothole – MG Road",
    category: "Potholes",
    location: "MG Road, Near Central Bus Stand",
    coordinates: "12.9716, 77.5946",
    department: "Roads & Infrastructure",
    priority: "Critical",
    status: "In Progress",
    description:
      "Large pothole on the left lane causing traffic congestion and posing a safety hazard to two-wheelers during peak evening hours.",
    date: "2026-12-22",
    photo: ""
  },
  {
    id: "CP-2026-1003",
    title: "Water Pipeline Leak – Ward 5",
    category: "Water Leakage",
    location: "Ward 5, 4th Cross Lakeview Layout",
    coordinates: "12.9891, 77.5512",
    department: "Water Supply",
    priority: "High",
    status: "Submitted",
    description:
      "Continuous clean drinking water leaking from an underground pipe joint right beside the corner medical store.",
    date: "2026-12-24",
    photo: ""
  },
  {
    id: "CP-2026-1004",
    title: "Streetlight Outage – Lane 3",
    category: "Streetlight",
    location: "Lane 3, Shanti Nagar",
    coordinates: "12.9569, 77.5988",
    department: "Electrical & Lighting",
    priority: "Medium",
    status: "Resolved",
    description:
      "Three consecutive LED streetlight poles stopped working after sunset, leaving the entire pedestrian stretch dark.",
    date: "2026-12-18",
    photo: ""
  }
];

const CATEGORY_DEPARTMENT_MAP = {
  Potholes: "Roads & Infrastructure",
  Garbage: "Sanitation & Waste",
  "Water Leakage": "Water Supply",
  Streetlight: "Electrical & Lighting",
  Drainage: "Drainage & Sewerage"
};

const CATEGORY_PRIORITY_MAP = {
  Potholes: "High",
  Garbage: "Medium",
  "Water Leakage": "High",
  Streetlight: "Medium",
  Drainage: "High"
};

/* ---------- localStorage Helpers ---------- */
function getIssues() {
  try {
    const raw = localStorage.getItem(ISSUES_STORAGE_KEY);
    if (!raw) {
      saveIssues(DEFAULT_ISSUES);
      return DEFAULT_ISSUES.map((item) => ({ ...item }));
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      saveIssues(DEFAULT_ISSUES);
      return DEFAULT_ISSUES.map((item) => ({ ...item }));
    }
    return parsed;
  } catch (err) {
    return DEFAULT_ISSUES.map((item) => ({ ...item }));
  }
}

function saveIssues(issues) {
  localStorage.setItem(ISSUES_STORAGE_KEY, JSON.stringify(issues));
}

function resetDemoIssues() {
  saveIssues(DEFAULT_ISSUES);
  return DEFAULT_ISSUES.map((item) => ({ ...item }));
}

function generateTrackingId(existingIssues) {
  const list = Array.isArray(existingIssues) ? existingIssues : getIssues();
  const usedIds = new Set(list.map((i) => String(i.id || "").toUpperCase()));
  let maxSeq = 1004;

  list.forEach((item) => {
    const match = String(item.id || "").match(/^CP-2026-(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  });

  let next = maxSeq + 1;
  while (usedIds.has(`CP-2026-${next}`)) {
    next += 1;
  }
  return `CP-2026-${next}`;
}

function getDepartmentForCategory(category) {
  return CATEGORY_DEPARTMENT_MAP[category] || "General Municipal Cell";
}

function getPriorityForCategory(category) {
  return CATEGORY_PRIORITY_MAP[category] || "Medium";
}

/* ---------- Demo Session Helpers ---------- */
function saveDemoSession(session) {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch (err) {
    // Ignore storage errors for demo session
  }
}

function getDemoSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

/* ---------- Safe Rendering & Badges ---------- */
function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value == null ? "" : String(value);
  return div.innerHTML;
}

function renderStatusBadge(status) {
  const normalized = String(status || "Submitted");
  let cls = "status-submitted";
  if (normalized === "In Progress") cls = "status-in-progress";
  else if (normalized === "Resolved") cls = "status-resolved";
  return `<span class="badge ${cls}">${escapeHtml(normalized)}</span>`;
}

function renderPriorityBadge(priority) {
  const normalized = String(priority || "Medium").toLowerCase();
  const allowed = ["critical", "high", "medium", "low"];
  const cls = allowed.includes(normalized) ? `priority-${normalized}` : "priority-medium";
  return `<span class="priority-badge ${cls}">${escapeHtml(priority || "Medium")}</span>`;
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return escapeHtml(dateStr);
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

/* ---------- Toast Notification ---------- */
function showToast(message) {
  let toast = document.getElementById("cpToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "cpToast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(window.__cpToastTimer);
  window.__cpToastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

/* ---------- Shared Complaint Details Modal ---------- */
function openIssueModal(issueId) {
  const issue = getIssues().find((item) => item.id === issueId);
  if (!issue) return;

  let backdrop = document.getElementById("issueDetailModal");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "issueDetailModal";
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalIssueTitle">
        <div class="modal-header">
          <div>
            <span class="tracking-id" id="modalIssueId"></span>
            <h2 id="modalIssueTitle" style="margin-top:0.45rem;font-size:1.25rem;"></h2>
          </div>
          <button type="button" class="modal-close" id="closeIssueModal" aria-label="Close modal">&times;</button>
        </div>
        <div id="modalIssueBody"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.classList.remove("show");
    });
    backdrop.querySelector("#closeIssueModal").addEventListener("click", () => {
      backdrop.classList.remove("show");
    });
  }

  backdrop.querySelector("#modalIssueId").textContent = issue.id;
  backdrop.querySelector("#modalIssueTitle").textContent = issue.title;

  const photoHtml = issue.photo
    ? `<img src="${escapeHtml(issue.photo)}" alt="Photo for ${escapeHtml(issue.title)}" class="detail-photo" />`
    : `<p class="form-hint" style="margin-top:0.4rem;">No photo attached for this complaint.</p>`;

  backdrop.querySelector("#modalIssueBody").innerHTML = `
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:1rem;">
      ${renderStatusBadge(issue.status)}
      ${renderPriorityBadge(issue.priority)}
      <span class="cat-chip">${escapeHtml(issue.category)}</span>
    </div>
    <div class="detail-grid">
      <div class="detail-item">
        <small>Location / Landmark</small>
        <span>${escapeHtml(issue.location)}</span>
      </div>
      <div class="detail-item">
        <small>Date Reported</small>
        <span>${formatDate(issue.date)}</span>
      </div>
      <div class="detail-item">
        <small>Assigned Department</small>
        <span>${escapeHtml(issue.department || getDepartmentForCategory(issue.category))}</span>
      </div>
      <div class="detail-item">
        <small>GPS Coordinates</small>
        <span>${issue.coordinates ? escapeHtml(issue.coordinates) : "Not provided"}</span>
      </div>
    </div>
    <div class="detail-desc">
      <strong style="display:block;font-size:0.78rem;text-transform:uppercase;color:var(--text-muted);margin-bottom:0.3rem;">Description</strong>
      ${escapeHtml(issue.description)}
    </div>
    ${photoHtml}
  `;

  backdrop.classList.add("show");
}

/* ---------- Phase 4 Flask API Helpers (with localStorage fallback) ---------- */
const API_BASE_URL = "http://127.0.0.1:5000/api";

async function apiFetchJson(path, options = {}, timeoutMs = 1800) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      },
      signal: controller.signal
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

async function syncIssuesFromApi() {
  try {
    const res = await apiFetchJson("/complaints");
    if (res.ok && Array.isArray(res.data.complaints)) {
      saveIssues(res.data.complaints);
      return { online: true, issues: res.data.complaints };
    }
  } catch (err) {
    // Backend not started yet — fall back cleanly to localStorage
  }
  return { online: false, issues: getIssues() };
}

async function submitComplaintToApi(payload) {
  try {
    const res = await apiFetchJson("/complaints", {
      method: "POST",
      body: JSON.stringify(payload)
    }, 3000);
    if (res.ok && res.data.complaint) {
      const issues = getIssues();
      issues.unshift(res.data.complaint);
      try {
        saveIssues(issues);
      } catch (e) {
        // Ignore localStorage quota if MySQL already saved the record
      }
      return { online: true, complaint: res.data.complaint, aiInsights: res.data.ai_insights };
    }
  } catch (err) {
    // Backend offline — fall back cleanly
  }
  return { online: false };
}

async function updateStatusInApi(trackingId, newStatus) {
  try {
    const res = await apiFetchJson(`/complaints/${encodeURIComponent(trackingId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: newStatus })
    }, 2500);
    return { online: res.ok, data: res.data };
  } catch (err) {
    return { online: false };
  }
}

async function loginViaApi(email, password, role) {
  try {
    const res = await apiFetchJson("/login", {
      method: "POST",
      body: JSON.stringify({ email, password, role })
    }, 2500);
    return { online: true, ok: res.ok, data: res.data };
  } catch (err) {
    return { online: false };
  }
}

/* ---------- Shared Navbar Toggle & Year ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const navToggle = document.getElementById("navToggle");
  const navbar = document.getElementById("navbar");
  if (navToggle && navbar) {
    navToggle.addEventListener("click", () => {
      navbar.classList.toggle("open");
    });
  }

  document.querySelectorAll(".js-year").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  // Pre-seed default sample complaints on first load
  getIssues();
});
