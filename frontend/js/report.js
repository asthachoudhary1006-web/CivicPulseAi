/* ==========================================================================
   CivicPulse AI - Report Issue Form Logic
   Features: Image preview, browser GPS capture, validation, Complaint ID generation
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("reportForm");
  const fileInput = document.getElementById("issueImage");
  const uploadBox = document.getElementById("uploadBox");
  const previewWrap = document.getElementById("uploadPreview");
  const previewImg = document.getElementById("previewImg");
  const previewName = document.getElementById("previewName");
  const removeImgBtn = document.getElementById("removeImgBtn");

  const gpsBtn = document.getElementById("captureGpsBtn");
  const gpsStatus = document.getElementById("gpsStatus");
  const latInput = document.getElementById("issueLat");
  const lngInput = document.getElementById("issueLng");

  const successPanel = document.getElementById("successPanel");
  const generatedIdEl = document.getElementById("generatedComplaintId");
  const trackLinkEl = document.getElementById("successTrackLink");

  let imageDataUrl = "";

  // Click dropzone to trigger file input
  uploadBox.addEventListener("click", () => fileInput.click());

  fileInput.addEventListener("change", () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please select a valid image file (JPG, PNG, or WEBP).");
      fileInput.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast("Image must be under 5 MB.");
      fileInput.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      imageDataUrl = ev.target.result;
      previewImg.src = imageDataUrl;
      previewName.textContent = `${file.name} (${(file.size / 1024).toFixed(0)} KB)`;
      previewWrap.classList.add("show");
    };
    reader.readAsDataURL(file);
  });

  removeImgBtn.addEventListener("click", () => {
    fileInput.value = "";
    imageDataUrl = "";
    previewImg.src = "";
    previewWrap.classList.remove("show");
  });

  // GPS Geolocation Capture
  gpsBtn.addEventListener("click", () => {
    if (!navigator.geolocation) {
      gpsStatus.textContent = "Geolocation is not supported by your browser.";
      gpsStatus.className = "gps-status err";
      return;
    }

    gpsStatus.textContent = "Capturing GPS coordinates...";
    gpsStatus.className = "gps-status";
    gpsBtn.disabled = true;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(6);
        const lng = position.coords.longitude.toFixed(6);
        latInput.value = lat;
        lngInput.value = lng;
        gpsStatus.textContent = `GPS locked: ${lat}, ${lng}`;
        gpsStatus.className = "gps-status ok";
        gpsBtn.disabled = false;
        showToast("GPS coordinates captured successfully.");
      },
      () => {
        gpsStatus.textContent =
          "Could not access GPS. Allow location permission or enter coordinates manually.";
        gpsStatus.className = "gps-status err";
        gpsBtn.disabled = false;
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  // Form Submission
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("issueTitle").value.trim();
    const description = document.getElementById("issueDesc").value.trim();
    const location = document.getElementById("issueAddress").value.trim();
    const priority = document.getElementById("issuePriority").value;
    const categoryEl = document.querySelector('input[name="category"]:checked');
    const category = categoryEl ? categoryEl.value : "";

    let valid = true;
    const setErr = (id, show) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle("show", show);
    };

    setErr("titleErr", title.length < 5);
    if (title.length < 5) valid = false;

    setErr("catErr", !category);
    if (!category) valid = false;

    setErr("descErr", description.length < 10);
    if (description.length < 10) valid = false;

    setErr("addrErr", location.length < 5);
    if (location.length < 5) valid = false;

    if (!valid) {
      showToast("Please complete all required fields.");
      return;
    }

    const complaintId = generateComplaintId();
    const today = new Date().toISOString().slice(0, 10);

    addComplaint({
      id: complaintId,
      title,
      category,
      description,
      location,
      lat: latInput.value ? Number(latInput.value) : null,
      lng: lngInput.value ? Number(lngInput.value) : null,
      priority,
      status: "Pending",
      department: "Unassigned",
      citizenName: localStorage.getItem("civicpulse_demo_user") || "Citizen User",
      date: today,
      image: imageDataUrl
    });

    generatedIdEl.textContent = complaintId;
    trackLinkEl.href = `track-complaint.html?id=${encodeURIComponent(complaintId)}`;
    successPanel.classList.add("show");
    successPanel.scrollIntoView({ behavior: "smooth", block: "center" });

    form.reset();
    imageDataUrl = "";
    previewWrap.classList.remove("show");
    gpsStatus.textContent = "Click the button to attach your current GPS coordinates.";
    gpsStatus.className = "gps-status";
    showToast(`Complaint ${complaintId} submitted!`);
  });
});
