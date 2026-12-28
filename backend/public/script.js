
// ==========================================
// CAMPUS NAVIGATOR - MAIN SCRIPT
// ==========================================

// HTML ELEMENTS
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
const locationDetails = document.getElementById("locationDetails");

const directoryFilters = document.getElementById("directoryFilters");
const campusDirectory = document.getElementById("campusDirectory");

const facultySearchInput = document.getElementById("facultySearchInput");
const facultyList = document.getElementById("facultyList");

const supportForm = document.getElementById("supportForm");
const supportRoom = document.getElementById("supportRoom");
const supportType = document.getElementById("supportType");
const supportDesc = document.getElementById("supportDesc");
const supportFeedback = document.getElementById("supportFeedback");

const toggleAdminBtn = document.getElementById("toggleAdminBtn");
const adminPanel = document.getElementById("adminPanel");
const adminLocationForm = document.getElementById("adminLocationForm");
const adminLocationsList = document.getElementById("adminLocationsList");
const adminFacultyForm = document.getElementById("adminFacultyForm");
const adminFacultyList = document.getElementById("adminFacultyList");
const adminRequestsList = document.getElementById("adminRequestsList");

const facultyMessage = document.getElementById("adminFacultyMessage");
const cancelFacultyEdit = document.getElementById("cancelFacultyEdit");
const adminFacSubmitBtn = document.getElementById("adminFacSubmitBtn");

const STORAGE_KEY = "sscase_demo_state_v2";

let editingFacultyId = null;

let adminSupportRequests = [];
let adminSupportAccess = false;
let adminRequestFilter = "All";
// APPLICATION STATE
const state = {
    locations: [],
    faculty: [],
    supportRequests: [],
    activeCategory: "All",
    activeFloor: "all"
};


// ==========================================
// LOCAL STORAGE
// ==========================================

function saveState() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                locations: state.locations,
                supportRequests: state.supportRequests
            })
        );
    } catch (error) {
        console.error("Storage Error:", error);
    }
}

function loadOverride() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}


// ==========================================
// LOAD DATA
// ==========================================

async function initData() {
    try {
        const res = await fetch("/data/locations.json");

        if (!res.ok) {
            throw new Error("Locations file could not load");
        }

        const data = await res.json();
        const saved = loadOverride();

        state.locations = saved?.locations || data.locations || [];
        state.supportRequests =
            saved?.supportRequests || data.supportRequests || [];

        await loadFacultyFromDatabase();
await loadAdminSupportRequests();
        renderDirectoryFilters();
        renderDirectory();
        renderAdminLists();

    } catch (error) {
        console.error("Data Loading Error:", error);

        if (facultyList) {
            facultyList.innerHTML =
                "<p class='result-empty'>Unable to load faculty data. Please check the backend.</p>";
        }

        if (campusDirectory) {
            campusDirectory.innerHTML =
                "<p class='result-empty'>Unable to load campus locations.</p>";
        }
    }
}


// ==========================================
// LOCATION DETAILS
// ==========================================

function showDetails(item, note = "") {
    const floorsHtml = Array.isArray(item.floors)
        ? `<ul class="detail-list">${item.floors.map(f => `<li>${f}</li>`).join("")}</ul>`
        : "";

    locationDetails.innerHTML = `
        <p class="detail-title">${item.name}</p>
        <span class="detail-tag">${item.category}</span>

        <div class="detail-meta">
            <strong>Building:</strong>
            <span>${item.building || "Campus"}</span>

            <strong>Floor:</strong>
            <span>${item.floor || "Ground Floor"}</span>
        </div>

        <p>${item.description || ""}</p>
        ${floorsHtml}
        ${note ? `<p class="helper-note">${note}</p>` : ""}
    `;

    if (
        item.sampleCoords &&
        typeof window.focusCampusLocation === "function"
    ) {
        window.focusCampusLocation(item.id, note);
    }
}


// ==========================================
// CAMPUS LOCATION SEARCH
// ==========================================

searchForm?.addEventListener("submit", (e) => {
    e.preventDefault();

    const q = searchInput.value.trim().toLowerCase();
    searchResults.innerHTML = "";

    if (!q) {
        searchResults.innerHTML =
            `<p class="result-empty">Please enter a location or facility name.</p>`;
        return;
    }

    const matches = state.locations.filter(loc =>
        (loc.name || "").toLowerCase().includes(q) ||
        (loc.category || "").toLowerCase().includes(q) ||
        (loc.building || "").toLowerCase().includes(q) ||
        (loc.floor || "").toLowerCase().includes(q) ||
        (loc.floors || []).some(f =>
            String(f).toLowerCase().includes(q)
        )
    );

    if (!matches.length) {
        searchResults.innerHTML =
            `<p class="result-empty">No matching location found.</p>`;
        return;
    }

    matches.forEach(loc => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "result-item";

        btn.innerHTML = `
            <div>
                <strong>${loc.name}</strong>
                <span>${loc.building || "Campus"} • ${loc.floor || "Ground Floor"}</span>
            </div>
            <span>View →</span>
        `;

        btn.addEventListener("click", () => showDetails(loc));
        searchResults.appendChild(btn);
    });

    showDetails(matches[0]);
});


// ==========================================
// FLOOR NAVIGATION
// ==========================================

document.querySelectorAll(".floor-nav .btn-chip").forEach(btn => {
    btn.addEventListener("click", () => {

        document.querySelectorAll(".floor-nav .btn-chip")
            .forEach(b => b.classList.remove("active"));

        btn.classList.add("active");

        state.activeFloor = btn.dataset.floor || "all";

        window.filterCampusByFloor?.(state.activeFloor);

        renderDirectory();
    });
});


// ==========================================
// CAMPUS DIRECTORY
// ==========================================

function renderDirectoryFilters() {
    if (!directoryFilters) return;

    const categories = [
        "All",
        ...new Set(state.locations.map(l => l.category).filter(Boolean))
    ];

    directoryFilters.innerHTML = "";

    categories.forEach(cat => {
        const btn = document.createElement("button");

        btn.type = "button";
        btn.className =
            `btn btn-chip ${state.activeCategory === cat ? "active" : ""}`;

        btn.textContent = cat;

        btn.addEventListener("click", () => {
            state.activeCategory = cat;
            renderDirectoryFilters();
            renderDirectory();
        });

        directoryFilters.appendChild(btn);
    });
}

function renderDirectory() {
    if (!campusDirectory) return;

    const filtered = state.locations.filter(loc => {
        const catOk =
            state.activeCategory === "All" ||
            loc.category === state.activeCategory;

        const floorOk =
            state.activeFloor === "all" ||
            String(loc.floor || "").includes(state.activeFloor);

        return catOk && floorOk;
    });

    campusDirectory.innerHTML = "";

    if (!filtered.length) {
        campusDirectory.innerHTML =
            `<p class="result-empty">No locations match this filter.</p>`;
        return;
    }

    filtered.forEach(loc => {
        const btn = document.createElement("button");

        btn.type = "button";
        btn.className = "dir-item";

        btn.innerHTML = `
            <div>
                <strong>${loc.name}</strong>
                <small>${loc.category} • ${loc.building || "Campus"} • ${loc.floor || "Ground Floor"}</small>
            </div>
            <span>Focus →</span>
        `;

        btn.addEventListener("click", () => showDetails(loc));
        campusDirectory.appendChild(btn);
    });
}


// ==========================================
// FACULTY CABIN SEARCH - MYSQL
// ==========================================

function focusFacultyOnMap(fac) {
    const note =
        `Faculty: ${fac.name} — Cabin: ${fac.cabin || "Not assigned"} (${fac.floor || "N/A"})`;

    if (typeof window.focusCampusLocation === "function") {
        window.focusCampusLocation(fac.building || "main-block", note);
    }

    document.getElementById("map-section")
        ?.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
}

function renderFaculty() {
    if (!facultyList) return;

    const q = (facultySearchInput?.value || "")
        .trim()
        .toLowerCase();

    const filtered = state.faculty.filter(f =>
        (f.name || "").toLowerCase().includes(q) ||
        (f.cabin || "").toLowerCase().includes(q) ||
        (f.floor || "").toLowerCase().includes(q) ||
        (f.building || "").toLowerCase().includes(q) ||
        (f.department || "").toLowerCase().includes(q) ||
        (f.designation || "").toLowerCase().includes(q)
    );

    facultyList.innerHTML = "";

    if (!filtered.length) {
        facultyList.innerHTML =
            `<p class="result-empty">No matching faculty found.</p>`;
        return;
    }

    filtered.forEach(f => {
        const row = document.createElement("div");
        row.className = "admin-row";

        row.innerHTML = `
            <div>
                <strong>${f.name || "N/A"}</strong>

                <small>
                    ${f.designation || "N/A"} •
                    ${f.department || "N/A"}
                </small>

                <small>
                    ${f.building || "N/A"} •
                    ${f.floor || "N/A"} •
                    Cabin: ${f.cabin || "Not assigned"}
                </small>

                <small>Email: ${f.email || "Not provided"}</small>
                <small>Schedule: ${f.schedule || "Not available"}</small>
            </div>

            <div class="admin-actions">
                <button type="button" class="btn btn-primary btn-sm">
                    Locate on Map
                </button>
            </div>
        `;

        row.querySelector("button").addEventListener("click", () => {
            focusFacultyOnMap(f);
        });

        facultyList.appendChild(row);
    });
}

facultySearchInput?.addEventListener("input", renderFaculty);


// ==========================================
// SUPPORT REQUEST
// ==========================================

// ==========================================
// STUDENT SUPPORT REQUEST - MYSQL
// ==========================================

let studentRequestsList = null;

// Create Student Request History section
function createStudentRequestsSection() {
    if (!supportForm || studentRequestsList) return;

    const section = document.createElement("section");
    section.className = "student-request-history";

    section.innerHTML = `
        <h3>My Support Requests</h3>
        <p>Track the progress of your submitted complaints.</p>
        <div id="studentRequestsList">
            <p>Loading your requests...</p>
        </div>
    `;

    supportForm.insertAdjacentElement("afterend", section);

    studentRequestsList = document.getElementById("studentRequestsList");
}

// Load student's own requests
async function loadMySupportRequests() {
    if (!studentRequestsList) return;

    try {
        const response = await fetch("/api/support/my", {
            credentials: "same-origin"
        });

        const requests = await response.json();

        if (!response.ok) {
            throw new Error(requests.message || "Unable to load requests");
        }

        studentRequestsList.innerHTML = "";

        if (!requests.length) {
            studentRequestsList.innerHTML =
                "<p>You have not submitted any support requests yet.</p>";
            return;
        }

        requests.forEach(req => {
            const row = document.createElement("div");
            row.className = "admin-row";

            const details = document.createElement("div");

            const heading = document.createElement("strong");
            heading.textContent = `Request #${req.id} - ${req.category}`;

            const room = document.createElement("small");
            room.textContent = `Room: ${req.location}`;

            const description = document.createElement("p");
            description.textContent = req.description;

            const status = document.createElement("small");
            status.textContent = `Status: ${req.status}`;

            const date = document.createElement("small");
            date.textContent =
                `Submitted: ${new Date(req.created_at).toLocaleString()}`;

            details.append(heading, room, description, status, date);
            row.appendChild(details);
            studentRequestsList.appendChild(row);
        });

    } catch (error) {
        console.error("Student Requests Error:", error);
        studentRequestsList.textContent = error.message;
    }
}

// Submit a real support request
supportForm?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const room = supportRoom.value.trim();
    const issueType = supportType.value;
    const description = supportDesc.value.trim();

    if (!room || !issueType || !description) {
        if (supportFeedback) {
            supportFeedback.hidden = false;
            supportFeedback.textContent = "Please fill all fields.";
        }
        return;
    }

    const submitButton = supportForm.querySelector(
        'button[type="submit"], input[type="submit"]'
    );

    if (submitButton) submitButton.disabled = true;

    try {
        const response = await fetch("/api/support", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                room,
                issueType,
                description
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Request submission failed");
        }

        supportForm.reset();

        if (supportFeedback) {
            supportFeedback.hidden = false;
            supportFeedback.textContent =
                `Request submitted successfully! Request ID: ${result.requestId} | Status: Pending`;
        }

        await loadMySupportRequests();

    } catch (error) {
        console.error("Support Submit Error:", error);

        if (supportFeedback) {
            supportFeedback.hidden = false;
            supportFeedback.textContent = error.message;
        }

    } finally {
        if (submitButton) submitButton.disabled = false;
    }
});

// Create history section and load requests
createStudentRequestsSection();
loadMySupportRequests();

// ==========================================
// ADMIN PANEL
// ==========================================

toggleAdminBtn?.addEventListener("click", () => {
    const open = adminPanel.hidden;

    adminPanel.hidden = !open;

    toggleAdminBtn.textContent =
        open ? "Close Admin Panel" : "Open Admin Panel";
});

document.querySelectorAll(".admin-tabs .btn-chip").forEach(tabBtn => {
    tabBtn.addEventListener("click", () => {

        document.querySelectorAll(".admin-tabs .btn-chip")
            .forEach(b => b.classList.remove("active"));

        tabBtn.classList.add("active");

        document.querySelectorAll(".admin-tab-pane")
            .forEach(p => {
                p.hidden = p.id !== tabBtn.dataset.tab;
            });
    });
});


// ==========================================
// ADMIN ADD LOCATION
// ==========================================

adminLocationForm?.addEventListener("submit", (e) => {
    e.preventDefault();

    const floor = document.getElementById("adminLocFloor").value.trim();

    state.locations.push({
        id: `custom-${Date.now()}`,
        name: document.getElementById("adminLocName").value.trim(),
        building: document.getElementById("adminLocBuilding").value.trim(),
        floor,
        category: document.getElementById("adminLocCategory").value.trim(),
        description: document.getElementById("adminLocDesc").value.trim(),
        floors: [floor]
    });

    saveState();
    adminLocationForm.reset();

    renderDirectoryFilters();
    renderDirectory();
    renderAdminLists();
});


// ==========================================
// FACULTY MYSQL CRUD
// ==========================================

function showFacultyMessage(message, isError = false) {
    if (!facultyMessage) return;

    facultyMessage.textContent = message;
    facultyMessage.style.color = isError ? "red" : "green";
}

async function loadFacultyFromDatabase() {
    try {
        const response = await fetch("/api/faculty", {
            credentials: "same-origin"
        });

        if (!response.ok) {
            throw new Error("Unable to load faculty. Status: " + response.status);
        }

        state.faculty = await response.json();

        renderFaculty();
        renderAdminLists();

    } catch (error) {
        console.error("Faculty Loading Error:", error);
        showFacultyMessage(error.message, true);
    }
}

function resetFacultyForm() {
    adminFacultyForm?.reset();
    editingFacultyId = null;

    if (adminFacSubmitBtn) {
        adminFacSubmitBtn.textContent = "Add Faculty";
    }

    if (cancelFacultyEdit) {
        cancelFacultyEdit.hidden = true;
    }
}

function editFaculty(faculty) {
    editingFacultyId = faculty.id;

    document.getElementById("adminFacName").value = faculty.name || "";
    document.getElementById("adminFacDesignation").value = faculty.designation || "";
    document.getElementById("adminFacDepartment").value = faculty.department || "";
    document.getElementById("adminFacBuilding").value = faculty.building || "";
    document.getElementById("adminFacFloor").value = faculty.floor || "";
    document.getElementById("adminFacCabin").value = faculty.cabin || "";
    document.getElementById("adminFacEmail").value = faculty.email || "";
    document.getElementById("adminFacSchedule").value = faculty.schedule || "";

    if (adminFacSubmitBtn) {
        adminFacSubmitBtn.textContent = "Update Faculty";
    }

    if (cancelFacultyEdit) {
        cancelFacultyEdit.hidden = false;
    }

    document.getElementById("adminFaculty")
        ?.scrollIntoView({ behavior: "smooth" });

    showFacultyMessage("Editing: " + faculty.name);
}


// ADD / UPDATE FACULTY
adminFacultyForm?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const facultyData = {
        name: document.getElementById("adminFacName").value.trim(),
        designation: document.getElementById("adminFacDesignation").value.trim(),
        department: document.getElementById("adminFacDepartment").value.trim(),
        building: document.getElementById("adminFacBuilding").value.trim(),
        floor: document.getElementById("adminFacFloor").value.trim(),
        cabin: document.getElementById("adminFacCabin").value.trim(),
        email: document.getElementById("adminFacEmail").value.trim(),
        schedule: document.getElementById("adminFacSchedule").value.trim()
    };

    const isEditing = editingFacultyId !== null;

    const url = isEditing
        ? `/api/faculty/${editingFacultyId}`
        : "/api/faculty";

    try {
        const response = await fetch(url, {
            method: isEditing ? "PUT" : "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(facultyData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Faculty operation failed");
        }

        showFacultyMessage(result.message);

        resetFacultyForm();

        await loadFacultyFromDatabase();

    } catch (error) {
        console.error("Faculty Save Error:", error);
        showFacultyMessage(error.message, true);
    }
});


// CANCEL EDIT
cancelFacultyEdit?.addEventListener("click", () => {
    resetFacultyForm();
    showFacultyMessage("");
});


// ==========================================
// ADMIN SUPPORT REQUEST MANAGEMENT - MYSQL
// ==========================================

async function loadAdminSupportRequests() {
    if (!adminRequestsList) return;

    try {
        const response = await fetch("/api/support", {
            credentials: "same-origin"
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load requests");
        }

        adminSupportRequests = data;
        adminSupportAccess = true;

    } catch (error) {
        console.error("Admin Support Error:", error);

        adminSupportAccess = false;
        adminRequestsList.textContent = error.message;
    }
}


// RENDER ADMIN REQUESTS
function renderAdminSupportRequests() {
    if (!adminRequestsList) return;

    if (!adminSupportAccess) return;

    adminRequestsList.innerHTML = "";

    const total = adminSupportRequests.length;
    const pending = adminSupportRequests.filter(
        r => r.status === "Pending"
    ).length;

    const progress = adminSupportRequests.filter(
        r => r.status === "In Progress"
    ).length;

    const resolved = adminSupportRequests.filter(
        r => r.status === "Resolved"
    ).length;

    // REQUEST STATISTICS
    const summary = document.createElement("div");
    summary.className = "admin-row";

    const summaryText = document.createElement("strong");
    summaryText.textContent =
        `Total: ${total} | Pending: ${pending} | In Progress: ${progress} | Resolved: ${resolved}`;

    summary.appendChild(summaryText);
    adminRequestsList.appendChild(summary);

    // STATUS FILTER
    const filter = document.createElement("select");

    filter.style.padding = "10px";
    filter.style.margin = "10px 0";
    filter.style.borderRadius = "8px";

    ["All", "Pending", "In Progress", "Resolved"].forEach(status => {
        const option = document.createElement("option");
        option.value = status;
        option.textContent =
            status === "All" ? "All Requests" : status;
        filter.appendChild(option);
    });

    filter.value = adminRequestFilter;

    filter.addEventListener("change", () => {
        adminRequestFilter = filter.value;
        renderAdminSupportRequests();
    });

    adminRequestsList.appendChild(filter);

    // FILTERED REQUESTS
    const filtered = adminRequestFilter === "All"
        ? adminSupportRequests
        : adminSupportRequests.filter(
            r => r.status === adminRequestFilter
        );

    if (!filtered.length) {
        const empty = document.createElement("p");
        empty.textContent = "No support requests found.";
        adminRequestsList.appendChild(empty);
        return;
    }

    filtered.forEach(req => {
        const row = document.createElement("div");
        row.className = "admin-row";

        const details = document.createElement("div");

        const title = document.createElement("strong");
        title.textContent = `Request #${req.id} - ${req.title}`;

        const student = document.createElement("small");
        student.textContent =
            `Student: ${req.full_name || "Unknown"} (${req.email || "No email"})`;

        const room = document.createElement("small");
        room.textContent = `Room: ${req.location}`;

        const category = document.createElement("small");
        category.textContent = `Issue: ${req.category}`;

        const description = document.createElement("p");
        description.textContent = req.description;

        const date = document.createElement("small");
        date.textContent =
            `Submitted: ${new Date(req.created_at).toLocaleString()}`;

        details.append(
            title,
            student,
            room,
            category,
            description,
            date
        );

        // STATUS DROPDOWN
        const statusSelect = document.createElement("select");

        statusSelect.style.padding = "8px";
        statusSelect.style.marginTop = "10px";
        statusSelect.style.borderRadius = "6px";

        ["Pending", "In Progress", "Resolved"].forEach(status => {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status;
            statusSelect.appendChild(option);
        });

        statusSelect.value = req.status;

        statusSelect.addEventListener("change", async () => {
            await updateAdminRequestStatus(
                req.id,
                statusSelect.value
            );
        });

        const actions = document.createElement("div");
        actions.className = "admin-actions";

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "btn btn-secondary btn-sm";
        deleteBtn.textContent = "Delete";

        deleteBtn.addEventListener("click", async () => {
            if (!confirm(`Delete request #${req.id}?`)) return;

            await deleteAdminRequest(req.id);
        });

        actions.append(statusSelect, deleteBtn);

        row.append(details, actions);
        adminRequestsList.appendChild(row);
    });
}


// UPDATE REQUEST STATUS
async function updateAdminRequestStatus(id, status) {
    try {
        const response = await fetch(`/api/support/${id}/status`, {
            method: "PATCH",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ status })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Status update failed");
        }

        await loadAdminSupportRequests();
        renderAdminSupportRequests();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}


// DELETE REQUEST
async function deleteAdminRequest(id) {
    try {
        const response = await fetch(`/api/support/${id}`, {
            method: "DELETE",
            credentials: "same-origin"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Delete failed");
        }

        await loadAdminSupportRequests();
        renderAdminSupportRequests();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}


// ==========================================
// ADMIN LISTS
// ==========================================

function renderAdminLists() {

    // LOCATIONS
    if (adminLocationsList) {
        adminLocationsList.innerHTML = "";

        state.locations.forEach((loc, idx) => {
            const row = document.createElement("div");
            row.className = "admin-row";

            row.innerHTML = `
                <div>
                    <strong>${loc.name}</strong>
                    <small>${loc.building || "Campus"} • ${loc.floor || "Ground Floor"}</small>
                </div>

                <button type="button" class="btn btn-secondary btn-sm">
                    Delete
                </button>
            `;

            row.querySelector("button").addEventListener("click", () => {
                state.locations.splice(idx, 1);

                saveState();
                renderDirectoryFilters();
                renderDirectory();
                renderAdminLists();
            });

            adminLocationsList.appendChild(row);
        });
    }


    // FACULTY - MYSQL DATABASE
    if (adminFacultyList) {
        adminFacultyList.innerHTML = "";

        if (!state.faculty.length) {
            adminFacultyList.innerHTML =
                `<p class="result-empty">No faculty records found.</p>`;
        }

        state.faculty.forEach(f => {
            const row = document.createElement("div");
            row.className = "admin-row";

            row.innerHTML = `
                <div>
                    <strong>${f.name}</strong>
                    <small>${f.designation || "N/A"} • ${f.department || "N/A"}</small>
                    <small>${f.building || "N/A"} • ${f.floor || "N/A"}</small>
                    <small>Cabin: ${f.cabin || "N/A"}</small>
                    <small>Schedule: ${f.schedule || "Not available"}</small>
                </div>

                <div class="admin-actions">
                    <button type="button" class="btn btn-secondary btn-sm edit-btn">
                        Edit
                    </button>

                    <button type="button" class="btn btn-secondary btn-sm delete-btn">
                        Delete
                    </button>
                </div>
            `;

            row.querySelector(".edit-btn").addEventListener("click", () => {
                editFaculty(f);
            });

            row.querySelector(".delete-btn").addEventListener("click", async () => {
                if (!confirm(`Are you sure you want to delete ${f.name}?`)) {
                    return;
                }

                try {
                    const response = await fetch(`/api/faculty/${f.id}`, {
                        method: "DELETE",
                        credentials: "same-origin"
                    });

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(result.message || "Delete failed");
                    }

                    showFacultyMessage(result.message);

                    await loadFacultyFromDatabase();

                } catch (error) {
                    console.error("Faculty Delete Error:", error);
                    showFacultyMessage(error.message, true);
                }
            });

            adminFacultyList.appendChild(row);
        });
    }
    // SUPPORT REQUESTS - MYSQL
    renderAdminSupportRequests();
}


// ==========================================
// START APPLICATION
// ==========================================

initData();
