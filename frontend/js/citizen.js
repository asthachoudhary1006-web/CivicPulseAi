/* ==========================================================================
   CivicPulse AI - Citizen Dashboard Logic
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const tableBody = document.getElementById("citizenTableBody");
  const searchInput = document.getElementById("citizenSearch");
  const categoryFilter = document.getElementById("citizenCategory");
  const statusFilter = document.getElementById("citizenStatus");
  const userNameEl = document.getElementById("citizenUserName");
  const avatarEl = document.getElementById("citizenAvatar");

  const storedName = localStorage.getItem("civicpulse_demo_user") || "Aarav Sharma";
  if (userNameEl) userNameEl.textContent = storedName;
  if (avatarEl) avatarEl.textContent = storedName.slice(0, 2).toUpperCase();

  function updateKPIs(items) {
    document.getElementById("kpiTotal").textContent = items.length;
    document.getElementById("kpiPending").textContent = items.filter(
      (c) => c.status === "Pending" || c.status === "Assigned"
    ).length;
    document.getElementById("kpiProgress").textContent = items.filter(
      (c) => c.status === "In Progress"
    ).length;
    document.getElementById("kpiResolved").textContent = items.filter(
      (c) => c.status === "Resolved"
    ).length;
  }

  function renderTable() {
    const all = getComplaints();
    updateKPIs(all);

    const query = (searchInput.value || "").toLowerCase().trim();
    const cat = categoryFilter.value;
    const status = statusFilter.value;

    const filtered = all.filter((c) => {
      const matchQuery =
        !query ||
        c.id.toLowerCase().includes(query) ||
        c.title.toLowerCase().includes(query) ||
        c.location.toLowerCase().includes(query);
      const matchCat = cat === "All" || c.category === cat;
      const matchStatus = status === "All" || c.status === status;
      return matchQuery && matchCat && matchStatus;
    });

    if (filtered.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7" class="empty-state">
            No matching complaints found. Try clearing your filters or reporting a new issue.
          </td>
        </tr>`;
      return;
    }

    tableBody.innerHTML = filtered
      .map(
        (c) => `
      <tr>
        <td><span class="complaint-id">${escapeHtml(c.id)}</span></td>
        <td>
          <span class="issue-title">${escapeHtml(c.title)}</span>
          <span class="issue-loc">${escapeHtml(c.location)}</span>
        </td>
        <td>${escapeHtml(c.category)}</td>
        <td><span class="${priorityBadgeClass(c.priority)}">${escapeHtml(c.priority)}</span></td>
        <td><span class="${statusBadgeClass(c.status)}">${escapeHtml(c.status)}</span></td>
        <td>${escapeHtml(c.department)}</td>
        <td>
          <a class="btn btn-sm btn-outline-navy" href="track-complaint.html?id=${encodeURIComponent(c.id)}">
            Track
          </a>
        </td>
      </tr>`
      )
      .join("");
  }

  searchInput.addEventListener("input", renderTable);
  categoryFilter.addEventListener("change", renderTable);
  statusFilter.addEventListener("change", renderTable);

  renderTable();
});
