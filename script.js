/**
 * CLASS CONNECT | COMPLETE JAVASCRIPT LOGIC
 * Features: Attendance, Records, Student/Class/Faculty Management, LocalStorage
 */

// --- 1. DATA & STATE MANAGEMENT ---

// Default data to use if the system is fresh or reset
const defaultData = {
    profName: "Prof. Dev",
    classes: ["CS101 - Intro to Computing", "CS102 - Data Structures"],
    students: [
        { id: "2024-001", name: "Alice Johnson" },
        { id: "2024-002", name: "Bob Smith" },
        { id: "2024-003", name: "Charlie Brown" }
    ],
    faculty: [
        { name: "Dr. Alan Turing", role: "Dept. Head", color: "#4a3aff" },
        { name: "Prof. Ada Lovelace", role: "Senior Lecturer", color: "#e91e63" },
        { name: "Prof. Grace Hopper", role: "Lab Coordinator", color: "#ff9800" }
    ],
    attendance: {}, // Temporary scratchpad for current session
    sessions: []    // Saved history
};

// Load Data from Local Storage
let appData = JSON.parse(localStorage.getItem('classConnectData'));

// Self-Healing: If data is missing or incomplete, fix it.
if (!appData) {
    appData = defaultData;
} else {
    // Ensure new features don't crash old data
    if (!appData.sessions) appData.sessions = [];
    if (!appData.faculty) appData.faculty = defaultData.faculty;
    if (!appData.attendance) appData.attendance = {};
    if (!appData.classes) appData.classes = defaultData.classes;
    if (!appData.students) appData.students = defaultData.students;
}

// Helper: Save current state to browser memory
function saveData() {
    localStorage.setItem('classConnectData', JSON.stringify(appData));
    updateUI(); // Refresh the screen
}


// --- 2. INITIALIZATION & NAVIGATION ---

document.addEventListener('DOMContentLoaded', () => {
    updateUI();
    document.getElementById("current-date").innerText = new Date().toDateString();
    setupNavigation();
    
    // Modal Close Event Listeners
    document.getElementById("modalOverlay").addEventListener("click", function(e) {
        if (e.target === this) closeModal();
    });
});

function setupNavigation() {
    const links = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.view-section');
    const headerTitle = document.getElementById('page-header');

    links.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Switch Active Link
            links.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            // Switch Active Section
            sections.forEach(s => s.classList.remove('active-view'));
            const targetId = link.getAttribute('data-target');
            const targetSection = document.getElementById(targetId);
            if(targetSection) targetSection.classList.add('active-view');
            
            // Update Title
            headerTitle.innerText = link.innerText;
        });
    });
}


// --- 3. UI RENDERING ENGINE ---

function updateUI() {
    // A. Update Professor Name
    const nameDisplay = document.getElementById('prof-name-display');
    const settingsInput = document.getElementById('settingsName');
    if(nameDisplay) nameDisplay.innerText = appData.profName;
    if(settingsInput) settingsInput.value = appData.profName;

    // B. Update Stats
    const totalCount = document.getElementById('total-count');
    if(totalCount) totalCount.innerText = appData.students.length;

    // C. Populate Dropdowns & Lists
    renderClassDropdowns();
    
    // D. Render Main Views
    renderAttendanceTable();
    renderStudentDirectory();
    renderFaculty();
    renderRecords();
}

function renderClassDropdowns() {
    const subjectSelect = document.getElementById('dashboardSubjectSelect');
    const classList = document.getElementById('classList');
    
    if (subjectSelect) subjectSelect.innerHTML = "";
    if (classList) classList.innerHTML = "";

    appData.classes.forEach((cls, index) => {
        // Dashboard Dropdown
        if (subjectSelect) {
            let option = document.createElement("option");
            option.text = cls;
            option.value = cls;
            subjectSelect.add(option);
        }

        // Classes Management List
        if (classList) {
            let li = document.createElement("li");
            li.innerHTML = `<span>${cls}</span> <button class="btn-delete" onclick="deleteClass(${index})">Remove</button>`;
            classList.appendChild(li);
        }
    });

    updateClassCode(); 
}


// --- 4. DASHBOARD: ATTENDANCE TAKING ---

function renderAttendanceTable() {
    const tableBody = document.getElementById("attendanceTableBody");
    if (!tableBody) return;
    tableBody.innerHTML = "";

    appData.students.forEach(student => {
        // Check scratchpad for existing status, default to present
        let status = appData.attendance[student.id] || "present"; 

        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${student.id}</td>
            <td>${student.name}</td>
            <td>
                <div class="status-options">
                    <label class="present">
                        <input type="radio" name="status-${student.id}" 
                        ${status === 'present' ? 'checked' : ''} 
                        onchange="setStatus('${student.id}', 'present')"> Present
                    </label>
                    <label class="absent">
                        <input type="radio" name="status-${student.id}" 
                        ${status === 'absent' ? 'checked' : ''} 
                        onchange="setStatus('${student.id}', 'absent')"> Absent
                    </label>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

function setStatus(id, status) {
    appData.attendance[id] = status;
    saveData();
}

function updateClassCode() {
    const select = document.getElementById("dashboardSubjectSelect");
    const codeInput = document.getElementById("classCode");
    
    if(select && select.value && codeInput) {
        // Generate a fake code based on subject name
        const code = select.value.split(" ")[0] + "-SEC1";
        codeInput.value = code;
    }
}

function saveAttendance() {
    const subjectSelect = document.getElementById("dashboardSubjectSelect");
    
    // Validation
    if (!subjectSelect || !subjectSelect.value) {
        alert("Please create a class first!");
        return;
    }
    if (appData.students.length === 0) {
        alert("Please add students first!");
        return;
    }

    const subject = subjectSelect.value;
    const date = new Date().toLocaleDateString() + " " + new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    
    let presentCount = 0;
    let absentCount = 0;
    
    // SNAPSHOT: Create a detailed list of who was here right now
    const sessionDetails = appData.students.map(student => {
        const status = appData.attendance[student.id] || "present";
        if (status === 'present') presentCount++;
        else absentCount++;
        
        return {
            name: student.name,
            status: status
        };
    });

    // Create Record Object
    const newSession = {
        id: Date.now(),
        date: date,
        subject: subject,
        present: presentCount,
        absent: absentCount,
        details: sessionDetails // Save the snapshot
    };

    // Save to History
    appData.sessions.unshift(newSession); 
    appData.attendance = {}; // Clear scratchpad for next time
    
    saveData();
    
    alert("Session Saved Successfully!");
    
    // Redirect to Records View
    const recordsLink = document.querySelector('[data-target="records-view"]');
    if(recordsLink) recordsLink.click();
}


// --- 5. MANAGEMENT: STUDENTS & CLASSES ---

function addStudent() {
    const id = document.getElementById("newStudentId").value;
    const name = document.getElementById("newStudentName").value;

    if(id && name) {
        appData.students.push({ id, name });
        document.getElementById("newStudentId").value = "";
        document.getElementById("newStudentName").value = "";
        alert("Student Added!");
        saveData();
    } else {
        alert("Please enter ID and Name");
    }
}

function deleteStudent(index) {
    if(confirm("Delete this student? This cannot be undone.")) {
        const id = appData.students[index].id;
        delete appData.attendance[id]; // Clean up scratchpad
        appData.students.splice(index, 1);
        saveData();
    }
}

function renderStudentDirectory() {
    const tbody = document.getElementById("masterStudentTable");
    if (!tbody) return;
    tbody.innerHTML = "";

    appData.students.forEach((student, index) => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${student.id}</td>
            <td>${student.name}</td>
            <td><button class="btn-delete" onclick="deleteStudent(${index})">Delete</button></td>
        `;
        tbody.appendChild(row);
    });
}

function addClass() {
    const name = document.getElementById("newSubjectName").value;
    if(name) {
        appData.classes.push(name);
        document.getElementById("newSubjectName").value = "";
        saveData();
    }
}

function deleteClass(index) {
    if(confirm("Remove this class?")) {
        appData.classes.splice(index, 1);
        saveData();
    }
}


// --- 6. FACULTY MANAGEMENT ---

function renderFaculty() {
    const grid = document.getElementById("facultyGrid");
    if(!grid) return;
    grid.innerHTML = "";

    appData.faculty.forEach((member, index) => {
        const card = document.createElement("div");
        card.className = "faculty-card";
        const color = member.color || "#4a3aff"; 
        const initial = member.name.charAt(0);

        card.innerHTML = `
            <button class="btn-card-delete" onclick="deleteFaculty(${index})">&times;</button>
            <div class="avatar" style="background-color: ${color}">${initial}</div>
            <h4>${member.name}</h4>
            <p>${member.role}</p>
        `;
        grid.appendChild(card);
    });
}

function addFaculty() {
    const name = document.getElementById("newFacultyName").value;
    const role = document.getElementById("newFacultyRole").value;

    if (name && role) {
        const colors = ["#4a3aff", "#e91e63", "#ff9800", "#00875a", "#673ab7"];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];

        appData.faculty.push({ name, role, color: randomColor });
        document.getElementById("newFacultyName").value = "";
        document.getElementById("newFacultyRole").value = "";
        saveData();
    } else {
        alert("Please enter both Name and Role");
    }
}

function deleteFaculty(index) {
    if(confirm(`Remove ${appData.faculty[index].name}?`)) {
        appData.faculty.splice(index, 1);
        saveData();
    }
}


// --- 7. RECORDS (HISTORY) & MODAL ---

function renderRecords() {
    const tbody = document.getElementById("recordsTableBody");
    if(!tbody) return;
    tbody.innerHTML = "";

    if (appData.sessions.length === 0) {
        tbody.innerHTML = "<tr><td colspan='4' style='text-align:center; color:#888; padding:20px;'>No records found.</td></tr>";
        return;
    }

    appData.sessions.forEach((session, index) => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${session.date}</td>
            <td style="font-weight:500;">${session.subject}</td>
            <td>
                <span class="badge badge-present">${session.present} Present</span>
                <span class="badge badge-absent">${session.absent} Absent</span>
            </td>
            <td>
                <button class="btn-primary" style="padding: 5px 10px; font-size:12px; margin-right:5px;" onclick="viewSession(${index})">View</button>
                <button class="btn-delete" onclick="deleteSession(${index})">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function deleteSession(index) {
    if(confirm("Delete this record permanently?")) {
        appData.sessions.splice(index, 1);
        saveData();
    }
}

function clearAllRecords() {
    if(confirm("Are you sure you want to delete ALL attendance history?")) {
        appData.sessions = [];
        saveData();
    }
}

function viewSession(index) {
    const session = appData.sessions[index];
    const modal = document.getElementById("modalOverlay");
    const title = document.getElementById("modalTitle");
    const tbody = document.getElementById("modalTableBody");

    // Set Title
    title.innerText = `${session.subject} (${session.date})`;

    // Fill Table
    tbody.innerHTML = "";
    
    if (session.details) {
        session.details.forEach(student => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${student.name}</td>
                <td><span class="status-pill ${student.status}">${student.status}</span></td>
            `;
            tbody.appendChild(row);
        });
    } else {
        tbody.innerHTML = "<tr><td colspan='2'>Details not available for this old record.</td></tr>";
    }

    // Show Modal
    modal.style.display = "flex";
}

function closeModal() {
    document.getElementById("modalOverlay").style.display = "none";
}


// --- 8. SETTINGS ---

function updateProfName() {
    const name = document.getElementById("settingsName").value;
    if(name) {
        appData.profName = name;
        alert("Name Updated!");
        saveData();
    }
}

function resetSystem() {
    if(confirm("WARNING: This will delete ALL data (Students, Classes, Records). Are you sure?")) {
        localStorage.removeItem('classConnectData');
        location.reload(); 
    }
}

// --- MOBILE MENU TOGGLE ---

function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    sidebar.classList.toggle('active');
}

// Close sidebar when clicking a menu link (for better UX on mobile)
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        // Only close if we are on mobile (check if sidebar is fixed)
        if (window.innerWidth <= 768) {
            document.querySelector('.sidebar').classList.remove('active');
        }
    });
});

// Close sidebar when clicking outside of it
document.addEventListener('click', (e) => {
    const sidebar = document.querySelector('.sidebar');
    const menuBtn = document.querySelector('.menu-btn');
    
    // If sidebar is open, and click is NOT on sidebar and NOT on the menu button
    if (sidebar.classList.contains('active') && 
        !sidebar.contains(e.target) && 
        !menuBtn.contains(e.target)) {
        sidebar.classList.remove('active');
    }
});