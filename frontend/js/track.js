/* ==========================================================================
   CivicPulse AI - Track Complaint Page Logic
   ========================================================================== */

const STATUS_STEPS = [
  { key: "Pending", label: "Submitted", desc: "Complaint registered with ID" },
  { key: "Assigned", label: "Assigned", desc: "Routed to city department" },
  { key: "In Progress", label: "In Progress", desc: "Field team working on site" },
  { key: "Resolved", label: "Resolved", desc: "Issue verified & closed" }
];

document.addEventListener("DOMContentLoaded", () => {
  const trackForm = document.getElementById("trackForm");
  const trackInput = document.getElementById("trackIdInput");
  const resultWrap = document.getElementById("trackResult");

  function renderComplaint(id) {
    const cleanId = (id || "").trim().toUpperCase();
    if (!cleanId) return;

    const list = getComplaints();
    const item = list.find((c) => c.id.toUpperCase() === cleanId);

    if (!item) {
      resultWrap.innerHTML = `
        <div class="card empty-state">
          <h3>Complaint ID not found</h3>
          <p class="text-muted">No record matched <strong>${escapeHtml(cleanId)}</strong>. Check the ID or try one of the sample IDs above.</p>
        </div>`;
      return;
    }

    const currentIdx = STATUS_STEPS.findIndex((s) => s.key === item.status);
    const coords =
      item.lat != null && item.lng != null
        ? `${Number(item.lat).toFixed(4)}, ${Number(item.lng).toFixed(4)}`
        : "Not captured";

    const timelineHtml = STATUS_STEPS.map((step, idx) => {
      let stateClass = "";
      if (idx < currentIdx || (item.status === "Resolved" && idx === currentIdx)) {
        stateClass = "done";
      } else if (idx === currentIdx) {
        stateClass = "current";
      }
      const mark = stateClass === "done" ? "✓" : idx + 1;
      return `
        <div class="timeline-step ${stateClass}">
          <div class="t-dot">${mark}</div>
          <strong>${step.label}</strong>
          <small>${step.desc}</small>
        </div>`;
    }).join("");

    const imageHtml = item.image
      ? `<div style="margin-top:1.1rem;">
           <strong style="font-size:0.84rem;color:var(--navy-900);">Submitted Evidence</strong>
           <img src="${item.image}" alt="Uploaded issue photo" style="margin-top:0.5rem;max-height:240px;border-radius:12px;border:1px solid var(--border-color);" />
         </div>`
      : "";

    resultWrap.innerHTML = `
      <div class="card">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;">
          <div>
            <span class="complaint-id">${escapeHtml(item.id)}</span>
            <h2 style="margin-top:0.55rem;">${escapeHtml(item.title)}</h2>
            <p class="text-muted" style="font-size:0.88rem;">${escapeHtml(item.location)}</p>
          </div>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            <span class="${priorityBadgeClass(item.priority)}">${escapeHtml(item.priority)} Priority</span>
            <span class="${statusBadgeClass(item.status)}">${escapeHtml(item.status)}</span>
          </div>
        </div>

        <div class="track-meta-grid">
          <div>
            <small>Category</small>
            <strong>${escapeHtml(item.category)}</strong>
          </div>
          <div>
            <small>Department</small>
            <strong>${escapeHtml(item.department)}</strong>
          </div>
          <div>
            <small>Reported On</small>
            <strong>${escapeHtml(item.date)}</strong>
          </div>
          <div>
            <small>GPS Coordinates</small>
            <strong>${escapeHtml(coords)}</strong>
          </div>
        </div>

        <p style="font-size:0.92rem;color:var(--text-body);">
          <strong>Description:</strong> ${escapeHtml(item.description)}
        </p>

        ${imageHtml}

        <div style="margin-top:1.5rem;">
          <h3 style="font-size:1rem;">Resolution Progress</h3>
          <div class="timeline">${timelineHtml}</div>
        </div>
      </div>`;
  }

  trackForm.addEventListener("submit", (e) => {
    e.preventDefault();
    renderComplaint(trackInput.value);
  });

  // Sample ID chips
  document.querySelectorAll(".sample-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const sampleId = chip.getAttribute("data-id");
      trackInput.value = sampleId;
      renderComplaint(sampleId);
    });
  });

  // Auto-load if URL has ?id=CP-2026-1001
  const params = new URLSearchParams(window.location.search);
  const queryId = params.get("id");
  if (queryId) {
    trackInput.value = queryId;
    renderComplaint(queryId);
  }
});
