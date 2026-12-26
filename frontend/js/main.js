/* ==========================================================================
   CivicPulse AI - Shared Frontend Utilities & Phase 2 Demo Data Store
   IMPORTANT: Uses browser localStorage ONLY as temporary demo data.
              Nothing here is stored in MySQL or on a backend server yet.
              Real Flask + MySQL APIs will replace this in later phases.
   ========================================================================== */

const STORAGE_KEY = "civicpulse_complaints_v2";
const DEPT_STORAGE_KEY = "civicpulse_departments_v2";

const ISSUE_CATEGORIES = [
  "Road Damage",
  "Garbage",
  "Water Supply",
  "Electricity",
  "Drainage",
  "Streetlights",
  "Other"
];

const COMPLAINT_STATUSES = [
  "Submitted",
  "Under Review",
  "In Progress",
  "Resolved"
];

const DEPARTMENTS = [
  "Unassigned",
  "Roads & Infrastructure",
  "Sanitation & Waste",
  "Water Supply",
  "Electrical & Lighting",
  "Drainage & Sewerage",
  "General Municipal Cell"
];

const DEFAULT_DEPARTMENTS = [
  {
    code: "DEPT-RD",
    name: "Roads & Infrastructure",
    head: "Eng. Rajesh Kulkarni",
    email: "roads@civicpulse.local",
    phone: "+91 80 2201 1101",
    scope: "Road damage, potholes, resurfacing & footpaths"
  },
  {
    code: "DEPT-SW",
    name: "Sanitation & Waste",
    head: "Dr. Kavita Deshmukh",
    email: "sanitation@civicpulse.local",
    phone: "+91 80 2201 1102",
    scope: "Garbage collection, overflowing bins & dumping"
  },
  {
    code: "DEPT-WS",
    name: "Water Supply",
    head: "Eng. Suresh Nair",
    email: "water@civicpulse.local",
    phone: "+91 80 2201 1103",
    scope: "Water pipeline leaks, supply outages & valves"
  },
  {
    code: "DEPT-EL",
    name: "Electrical & Lighting",
    head: "Eng. Ananya Rao",
    email: "electrical@civicpulse.local",
    phone: "+91 80 2201 1104",
    scope: "Power faults, streetlights & night-time visibility"
  },
  {
    code: "DEPT-DR",
    name: "Drainage & Sewerage",
    head: "Eng. Vivek Menon",
    email: "drainage@civicpulse.local",
    phone: "+91 80 2201 1105",
    scope: "Storm-water drains, blockages & waterlogging"
  },
  {
    code: "DEPT-GM",
    name: "General Municipal Cell",
    head: "Ms. Shalini Gupta",
    email: "general@civicpulse.local",
    phone: "+91 80 2201 1106",
    scope: "Other civic issues & cross-department coordination"
  }
];

const DEFAULT_COMPLAINTS = [
  {
    id: "CP-2026-1001",
    title: "Severe road damage near Central Bus Stand",
    category: "Road Damage",
    description: "Deep crater on the left lane causing traffic slowdowns and safety risk to two-wheelers during evening rush.",
    location: "MG Road, Near Central Bus Stand, Ward 12",
    lat: 12.9716,
    lng: 77.5946,
    priority: "Critical",
    status: "In Progress",
    department: "Roads & Infrastructure",
    citizenName: "Aarav Sharma",
    date: "2026-12-22",
    image: ""
  },
  {
    id: "CP-2026-1002",
    title: "Overflowing garbage bin outside park",
    category: "Garbage",
    description: "Municipal bin has not been cleared for two days and waste is spilling onto the pedestrian footpath.",
    location: "Green Park East Gate, Ward 07",
    lat: 12.9352,
    lng: 77.6245,
    priority: "High",
    status: "Under Review",
    department: "Sanitation & Waste",
    citizenName: "Priya Nair",
    date: "2026-12-23",
    image: ""
  },
  {
    id: "CP-2026-1003",
    title: "Drinking water pipeline leakage",
    category: "Water Supply",
    description: "Steady clean water flow leaking from an underground pipe joint near the corner medical store.",
    location: "4th Cross, Lakeview Layout, Ward 05",
    lat: 12.9891,
    lng: 77.5512,
    priority: "High",
    status: "Submitted",
    department: "Unassigned",
    citizenName: "Rohan Verma",
    date: "2026-12-24",
    image: ""
  },
  {
    id: "CP-2026-1004",
    title: "Streetlights not working on Lane 3",
    category: "Streetlights",
    description: "Three consecutive LED streetlights remain off after sunset, making the stretch unsafe for pedestrians.",
    location: "Shanti Nagar Lane 3, Ward 18",
    lat: 12.9569,
    lng: 77.5988,
    priority: "Medium",
    status: "Resolved",
    department: "Electrical & Lighting",
    citizenName: "Aarav Sharma",
    date: "2026-12-18",
    image: ""
  },
  {
    id: "CP-2026-1005",
    title: "Blocked storm-water drain near school",
    category: "Drainage",
    description: "Silt and plastic debris have clogged the roadside grate, leading to waterlogging near the main gate.",
    location: "Station Road, Near Public School, Ward 03",
    lat: 12.9612,
    lng: 77.6387,
    priority: "Low",
    status: "Under Review",
    department: "Drainage & Sewerage",
    citizenName: "Meera Iyer",
    date: "2026-12-21",
    image: ""
  },
  {
    id: "CP-2026-1006",
    title: "Exposed junction box sparking after rain",
    category: "Electricity",
    description: "Roadside electrical feeder box door is broken open and poses a shock hazard for commuters.",
    location: "Indiranagar 100ft Road, Ward 09",
    lat: 12.9784,
    lng: 77.6408,
    priority: "Critical",
    status: "Submitted",
    department: "Unassigned",
    citizenName: "Karthik Rao",
    date: "2026-12-25",
    image: ""
  },
  {
    id: "CP-2026-1007",
    title: "Damaged public park bench & railing",
    category: "Other",
    description: "Broken iron railing near the children's play zone could injure visitors if left unrepaired.",
    location: "Heritage Lake Park, Ward 14",
    lat: 12.9441,
    lng: 77.5812,
    priority: "Low",
    status: "Resolved",
    department: "General Municipal Cell",
    citizenName: "Sneha Patel",
    date: "2026-12-19",
    image: ""
  }
];

/* ----- Demo Storage Helpers (Replace with Flask API fetch() in Phase 4) ----- */
function getComplaints() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_COMPLAINTS));
      return [...DEFAULT_COMPLAINTS];
    }
    return JSON.parse(raw);
  } catch {
    return [...DEFAULT_COMPLAINTS];
  }
}

function saveComplaints(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function addComplaint(entry) {
  const list = getComplaints();
  list.unshift(entry);
  saveComplaints(list);
}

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

function getDeptOptionsList() {
  const saved = getDepartmentsData();
  return ["Unassigned", ...saved.map((d) => d.name)];
}

function generateComplaintId() {
  const list = getComplaints();
  const maxNum = list.reduce((max, item) => {
    const parts = String(item.id || "").split("-");
    const num = Number(parts[2]);
    return Number.isFinite(num) && num > max ? num : max;
  }, 1000);
  return `CP-2026-${maxNum + 1}`;
}

/* ----- Badge CSS Class Helpers ----- */
function priorityBadgeClass(priority) {
  const map = {
    Critical: "badge badge-critical",
    High: "badge badge-high",
    Medium: "badge badge-medium",
    Low: "badge badge-low"
  };
  return map[priority] || "badge badge-low";
}

function statusBadgeClass(status) {
  const map = {
    Submitted: "badge status-pending",
    "Under Review": "badge status-assigned",
    "In Progress": "badge status-in-progress",
    Resolved: "badge status-resolved"
  };
  return map[status] || "badge status-pending";
}

/* ----- Simple HTML Escaping for Safe Rendering ----- */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text == null ? "" : String(text);
  return div.innerHTML;
}

/* ----- Toast Notification ----- */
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
  }, 3200);
}

/* ----- Shared Navbar & Sidebar Mobile Toggles + Dynamic Footer Year ----- */
document.addEventListener("DOMContentLoaded", () => {
  const navToggle = document.getElementById("navToggle");
  const navbar = document.getElementById("navbar");
  if (navToggle && navbar) {
    navToggle.addEventListener("click", () => {
      navbar.classList.toggle("open");
    });
  }

  const sidebarToggle = document.getElementById("sidebarToggle");
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebarBackdrop");
  if (sidebarToggle && sidebar && backdrop) {
    const closeSidebar = () => {
      sidebar.classList.remove("open");
      backdrop.classList.remove("show");
    };
    sidebarToggle.addEventListener("click", () => {
      sidebar.classList.toggle("open");
      backdrop.classList.toggle("show");
    });
    backdrop.addEventListener("click", closeSidebar);
  }

  document.querySelectorAll(".js-year").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
});
