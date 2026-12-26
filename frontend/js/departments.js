/* ==========================================================================
   CivicPulse AI - Department Management Logic
   Phase 2: Uses localStorage for adding/editing departments.
   Phase 3 & 4: Will connect to MySQL `departments` and `officers` tables via Flask.
   ========================================================================== */

const DEPT_STORAGE_KEY = "civicpulse_departments_v1";

const DEFAULT_DEPARTMENTS = [
  {
    code: "DEPT-RD",
    name: "Roads & Infrastructure",
    head: "Eng. Rajesh Kulkarni",
    email: "roads@civicpulse.local",
    phone: "+91 80 2201 1101",
    scope: "Potholes, resurfacing, footpaths & signage"
  },
  {
    code: "DEPT-SW",
    name: "Sanitation & Waste",
    head: "Dr. Kavita Deshmukh",
    email: "sanitation@civicpulse.local",
    phone: "+91 80 2201 1102",
    scope: "Garbage collection, bins & street sweeping"
  },
  {
    code: "DEPT-WS",
    name: "Water Supply",
    head: "Eng. Suresh Nair",
    email: "water@civicpulse.local",
    phone: "+91 80 2201 1103",
    scope: "Pipeline leaks, pressure issues & supply valves"
  },
  {
    code: "DEPT-EL",
    name: "Electrical & Lighting",
    head: "Eng. Ananya Rao",
    email: "electrical@civicpulse.local",
    phone: "+91 80 2201 1104",
    scope: "LED streetlights, poles & night-time visibility"
  },
  {
    code: "DEPT-DR",
    name: "Drainage & Sewerage",
    head: "Eng. Vivek Menon",
    email: "drainage@civicpulse.local",
    phone: "+91 80 2201 1105",
    scope: "Storm-water drains, desilting & waterlogging"
  }
];

function getDepartmentsData() {
  try {
    const raw = localStorage.getItem(DEPT_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(DEPT_STORAGE_KEY, JSON.stringify(DEFAULT_DEPARTMENTS));
      return [...DEFAULT_DEPARTMENTS];
    }
    return JSON.parse(raw);
  } catch {
    return [...DEFAULT_DEPARTMENTS];
  }
}

function saveDepartmentsData(list) {
  localStorage.setItem(DEPT_STORAGE_KEY, JSON.stringify(list));
}

document.addEventListener("DOMContentLoaded", () => {
  const deptGrid = document.getElementById("deptGrid");
  const deptForm = document.getElementById("deptForm");
  const editIndexInput = document.getElementById("deptEditIndex");
  const formHeading = document.getElementById("deptFormHeading");
  const cancelBtn = document.getElementById("deptCancelBtn");

  const userNameEl = document.getElementById("adminUserName");
  const avatarEl = document.getElementById("adminAvatar");
  const storedName = localStorage.getItem("civicpulse_demo_user") || "Admin Officer";
  if (userNameEl) userNameEl.textContent = storedName;
  if (avatarEl) avatarEl.textContent = storedName.slice(0, 2).toUpperCase();

  function renderDepartments() {
    const depts = getDepartmentsData();
    const complaints = getComplaints();

    const totalAssigned = complaints.filter((c) => c.department !== "Unassigned").length;
    const totalUnassigned = complaints.filter((c) => c.department === "Unassigned").length;

    document.getElementById("deptKpiTotal").textContent = depts.length;
    document.getElementById("deptKpiAssigned").textContent = totalAssigned;
    document.getElementById("deptKpiUnassigned").textContent = totalUnassigned;
    document.getElementById("deptKpiOfficers").textContent = depts.length;

    deptGrid.innerHTML = depts
      .map((dept, idx) => {
        const deptComplaints = complaints.filter((c) => c.department === dept.name);
        const resolved = deptComplaints.filter((c) => c.status === "Resolved").length;
        const active = deptComplaints.length - resolved;

        return `
        <article class="dept-card">
          <div class="dept-card-head">
            <div>
              <h3>${escapeHtml(dept.name)}</h3>
              <p class="text-muted" style="font-size:0.8rem;">${escapeHtml(dept.scope)}</p>
            </div>
            <span class="dept-code">${escapeHtml(dept.code)}</span>
          </div>

          <div class="dept-meta">
            <div><strong>Head Officer:</strong> ${escapeHtml(dept.head)}</div>
            <div><strong>Email:</strong> ${escapeHtml(dept.email)}</div>
            <div><strong>Phone:</strong> ${escapeHtml(dept.phone)}</div>
          </div>

          <div class="dept-stats">
            <div>
              <strong>${deptComplaints.length}</strong>
              <small>Total</small>
            </div>
            <div>
              <strong>${active}</strong>
              <small>Active</small>
            </div>
            <div>
              <strong>${resolved}</strong>
              <small>Resolved</small>
            </div>
          </div>

          <div class="dept-card-actions">
            <button type="button" class="btn btn-sm btn-outline-navy" data-edit="${idx}">Edit Details</button>
            <a href="complaint-management.html" class="btn btn-sm btn-teal">View Queue</a>
          </div>
        </article>`;
      })
      .join("");

    deptGrid.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-edit"));
        const dept = getDepartmentsData()[idx];
        if (!dept) return;
        editIndexInput.value = String(idx);
        document.getElementById("deptCode").value = dept.code;
        document.getElementById("deptName").value = dept.name;
        document.getElementById("deptHead").value = dept.head;
        document.getElementById("deptEmail").value = dept.email;
        document.getElementById("deptPhone").value = dept.phone;
        document.getElementById("deptScope").value = dept.scope;
        formHeading.textContent = `Edit Department: ${dept.name}`;
        cancelBtn.style.display = "inline-flex";
        deptForm.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
  }

  function resetFormMode() {
    deptForm.reset();
    editIndexInput.value = "";
    formHeading.textContent = "Add New Municipal Department";
    cancelBtn.style.display = "none";
  }

  cancelBtn.addEventListener("click", resetFormMode);

  deptForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const record = {
      code: document.getElementById("deptCode").value.trim().toUpperCase(),
      name: document.getElementById("deptName").value.trim(),
      head: document.getElementById("deptHead").value.trim(),
      email: document.getElementById("deptEmail").value.trim(),
      phone: document.getElementById("deptPhone").value.trim(),
      scope: document.getElementById("deptScope").value.trim()
    };

    if (!record.code || !record.name || !record.head) {
      showToast("Please fill in department code, name, and head officer.");
      return;
    }

    const list = getDepartmentsData();
    const editIdx = editIndexInput.value;

    if (editIdx !== "") {
      list[Number(editIdx)] = record;
      showToast(`Updated "${record.name}" (Phase 2 preview).`);
    } else {
      list.push(record);
      showToast(`Added "${record.name}" (Phase 2 preview).`);
    }

    saveDepartmentsData(list);
    resetFormMode();
    renderDepartments();
  });

  renderDepartments();
});
