/* ==========================================================================
   CivicPulse AI - Admin Dashboard Logic
   Features: Filters, Department Assignment, Priority & Status Updates
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const tableBody = document.getElementById("adminTableBody");
  const searchInput = document.getElementById("adminSearch");
  const catFilter = document.getElementById("adminCategory");
  const prioFilter = document.getElementById("adminPriority");
  const statusFilter = document.getElementById("adminStatus");

  const PRIORITIES = ["Critical", "High", "Medium", "Low"];
  const STATUSES = ["Pending", "Assigned", "In Progress", "Resolved"];

  const userNameEl = document.getElementById("adminUserName");
  const avatarEl = document.getElementById("adminAvatar");
  const storedName = localStorage.getItem("civicpulse_demo_user") || "Admin Officer";
  if (userNameEl) userNameEl.textContent = storedName;
  if (avatarEl) avatarEl.textContent = storedName.slice(0, 2).toUpperCase();

  function getDeptOptionsList() {
    try {
      const saved = JSON.parse(localStorage.getItem("civicpulse_departments_v1") || "[]");
      if (Array.isArray(saved) && saved.length > 0) {
        return ["Unassigned", ...saved.map((d) => d.name)];
      }
    } catch {
      // Fallback to default DEPARTMENTS from main.js
    }
    return DEPARTMENTS;
  }

  function updateKPIs(items) {
    document.getElementById("adminTotal").textContent = items.length;
    document.getElementById("adminCritical").textContent = items.filter(
      (c) => c.priority === "Critical"
    ).length;
    document.getElementById("adminUnassigned").textContent = items.filter(
      (c) => c.department === "Unassigned"
    ).length;
    document.getElementById("adminResolved").textContent = items.filter(
      (c) => c.status === "Resolved"
    ).length;
  }

  function updateField(id, field, value) {
    const list = getComplaints();
    const target = list.find((c) => c.id === id);
    if (!target) return;

    target[field] = value;

    // Auto-move status from Pending -> Assigned when a department is chosen
    if (field === "department" && value !== "Unassigned" && target.status === "Pending") {
      target.status = "Assigned";
    }

    saveComplaints(list);
    renderTable();
    showToast(`${id}: Updated ${field} to "${value}".`);
  }

  function renderTable() {
    const all = getComplaints();
    updateKPIs(all);

    const q = (searchInput.value || "").toLowerCase().trim();
    const cat = catFilter.value;
    const prio = prioFilter.value;
    const st = statusFilter.value;

    const filtered = all.filter((c) => {
      const matchQ =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.citizenName.toLowerCase().includes(q);
      const matchCat = cat === "All" || c.category === cat;
      const matchPrio = prio === "All" || c.priority === prio;
      const matchSt = st === "All" || c.status === st;
      return matchQ && matchCat && matchPrio && matchSt;
    });

    if (filtered.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7" class="empty-state">
            No complaints match the current admin filters.
          </td>
        </tr>`;
      return;
    }

    tableBody.innerHTML = filtered
      .map((c) => {
        const deptOptions = getDeptOptionsList().map(
          (d) =>
            `<option value="${escapeHtml(d)}" ${c.department === d ? "selected" : ""}>${escapeHtml(d)}</option>`
        ).join("");

        const prioOptions = PRIORITIES.map(
          (p) =>
            `<option value="${p}" ${c.priority === p ? "selected" : ""}>${p}</option>`
        ).join("");

        const statusOptions = STATUSES.map(
          (s) =>
            `<option value="${s}" ${c.status === s ? "selected" : ""}>${s}</option>`
        ).join("");

        return `
        <tr>
          <td><span class="complaint-id">${escapeHtml(c.id)}</span></td>
          <td>
            <span class="issue-title">${escapeHtml(c.title)}</span>
            <span class="issue-loc">By ${escapeHtml(c.citizenName)} • ${escapeHtml(c.date)}</span>
          </td>
          <td>${escapeHtml(c.category)}</td>
          <td>
            <select class="inline-select" data-id="${escapeHtml(c.id)}" data-field="department" aria-label="Assign department for ${escapeHtml(c.id)}">
              ${deptOptions}
            </select>
          </td>
          <td>
            <select class="inline-select" data-id="${escapeHtml(c.id)}" data-field="priority" aria-label="Set priority for ${escapeHtml(c.id)}">
              ${prioOptions}
            </select>
          </td>
          <td>
            <select class="inline-select" data-id="${escapeHtml(c.id)}" data-field="status" aria-label="Set status for ${escapeHtml(c.id)}">
              ${statusOptions}
            </select>
          </td>
          <td>
            <a class="btn btn-sm btn-outline-navy" href="track-complaint.html?id=${encodeURIComponent(c.id)}">
              View
            </a>
          </td>
        </tr>`;
      })
      .join("");

    // Bind change handlers on inline dropdowns
    tableBody.querySelectorAll(".inline-select").forEach((sel) => {
      sel.addEventListener("change", () => {
        updateField(sel.dataset.id, sel.dataset.field, sel.value);
      });
    });
  }

  searchInput.addEventListener("input", renderTable);
  catFilter.addEventListener("change", renderTable);
  prioFilter.addEventListener("change", renderTable);
  statusFilter.addEventListener("change", renderTable);

  renderTable();
});
