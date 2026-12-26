/* ==========================================================================
   CivicPulse AI - Admin Overview Dashboard Logic
   Powers: KPI summary cards, category breakdown bars & recent complaints
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const userNameEl = document.getElementById("adminUserName");
  const avatarEl = document.getElementById("adminAvatar");
  const storedName = localStorage.getItem("civicpulse_demo_user") || "Admin Officer";
  if (userNameEl) userNameEl.textContent = storedName;
  if (avatarEl) avatarEl.textContent = storedName.slice(0, 2).toUpperCase();

  const items = getComplaints();
  const total = items.length;
  const critical = items.filter((c) => c.priority === "Critical").length;
  const active = items.filter((c) => c.status === "Pending" || c.status === "Assigned" || c.status === "In Progress").length;
  const resolved = items.filter((c) => c.status === "Resolved").length;

  document.getElementById("ovTotal").textContent = total;
  document.getElementById("ovCritical").textContent = critical;
  document.getElementById("ovActive").textContent = active;
  document.getElementById("ovResolved").textContent = resolved;

  // Render category breakdown bars
  const categories = [
    { name: "Pothole", colorClass: "navy" },
    { name: "Garbage", colorClass: "" },
    { name: "Water Leakage", colorClass: "" },
    { name: "Streetlight", colorClass: "yellow" },
    { name: "Drainage", colorClass: "navy" }
  ];

  const barsWrap = document.getElementById("categoryBars");
  if (barsWrap) {
    barsWrap.innerHTML = categories
      .map((cat) => {
        const count = items.filter((c) => c.category === cat.name).length;
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        return `
        <div>
          <div class="bar-row-top">
            <span>${escapeHtml(cat.name)}</span>
            <span>${count} (${pct}%)</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill ${cat.colorClass}" style="width: ${pct}%;"></div>
          </div>
        </div>`;
      })
      .join("");
  }

  // Render recent 5 complaints table
  const tbody = document.getElementById("ovRecentBody");
  if (tbody) {
    const recent = items.slice(0, 5);
    tbody.innerHTML = recent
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
          <a class="btn btn-sm btn-outline-navy" href="track-complaint.html?id=${encodeURIComponent(c.id)}">View</a>
        </td>
      </tr>`
      )
      .join("");
  }
});
