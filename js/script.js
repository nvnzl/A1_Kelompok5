let editingId = null;
let darkMode = false;

document.addEventListener("DOMContentLoaded", async () => {
  const uid = localStorage.getItem("userId");
  currentUserId = uid;
  const name = await eel.get_username(uid)();
  document.getElementById("username-label").textContent = name;

  setupFilters();
  refreshDashboard();
});

function setupFilters() {
  const monthSel = document.getElementById("filter-month");
  const yearSel = document.getElementById("filter-year");

  const months = [
    "Semua",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Ags",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];

  months.forEach((m, i) => {
    const op = document.createElement("option");
    op.value = i;
    op.textContent = m;
    monthSel.appendChild(op);
  });

  const now = new Date();
  monthSel.value = now.getMonth() + 1;

  const cy = now.getFullYear();
  for (let y = cy; y >= cy - 5; y--) {
    const op = document.createElement("option");
    op.value = y;
    op.textContent = y;
    yearSel.appendChild(op);
  }
  yearSel.value = cy;

  document.getElementById("apply-filter").onclick = () => {
    refreshWithAnimation();
  };
  document.getElementById("refresh-btn").onclick = () => {
    refreshWithAnimation();
  };
}
function refreshWithAnimation() {
  const root = document.querySelector(".app");

  root.classList.add("refresh-animate");
  root.classList.remove("show");

  setTimeout(() => {
    refreshDashboard();
    root.classList.add("show");
  }, 150);

  setTimeout(() => {
    root.classList.remove("refresh-animate");
  }, 600);
}

async function refreshDashboard() {
  const m = document.getElementById("filter-month").value;
  const y = document.getElementById("filter-year").value;

  const month = m == 0 ? null : m;
  const year = y == 0 ? null : y;

  let projects =
    month || year
      ? await eel.get_projects_by_month_year(currentUserId, month, year)()
      : await eel.get_projects(currentUserId)();

  projects = projects.filter((p) => p.is_archived === 0);

  renderProjects(projects);
  renderStats(projects);
  updateCharts(projects);
}

function renderProjects(list) {
  const box = document.getElementById("project-list");
  box.innerHTML = "";

  if (!list.length) {
    box.innerHTML = `<p class='empty-msg'>Tidak ada proyek</p>`;
    return;
  }

  list.forEach((p) => {
    const tag = getStatus(p);

    box.innerHTML += `
      <div class="project-card">
        <h3>${p.name}</h3>
        <p>${p.description ?? ""}</p>

<div class="project-meta">
  <i class="fa-regular fa-calendar"></i>
  <span>Start: ${p.start_date ?? "-"}</span>  
  <span style="margin-left:10px;">End: ${p.end_date ?? "-"}</span>
</div>

        <span class="status-tag ${tag.class}">${tag.label}</span>

        <div class="project-actions">
          <button class="btn-view" onclick="openTask(${
            p.id
          })">Lihat tugas</button>
          <button class="btn-edit" onclick="openEdit(${p.id},'${p.name}','${
      p.description
    }')">Edit</button>
          <button class="btn-archive" onclick="archiveProject(${
            p.id
          })">Arsipkan</button>
          <button class="btn-delete" onclick="removeProject(${
            p.id
          })">Hapus</button>
        </div>
      </div>
    `;
  });
}

function getStatus(p) {
  if (p.status === "completed")
    return { label: "Completed", class: "status-completed" };
  if (p.status === "in_progress")
    return { label: "In Progress", class: "status-progress" };
  return { label: "Pending", class: "status-pending" };
}

function renderStats(list) {
  document.getElementById("stat-total").textContent = list.length;
  document.getElementById("stat-completed").textContent = list.filter(
    (p) => p.status === "completed"
  ).length;
  document.getElementById("stat-pending").textContent = list.filter(
    (p) => p.status === "pending"
  ).length;
  document.getElementById("stat-progress").textContent = list.filter(
    (p) => p.status === "in_progress"
  ).length;
}

let progressChart = null;
let taskChart = null;

async function updateCharts(projects) {
  if (progressChart) progressChart.destroy();
  if (taskChart) taskChart.destroy();

  const ctx1 = document.getElementById("progressChart").getContext("2d");
  const ctx2 = document.getElementById("taskStatusChart").getContext("2d");

  const names = [];
  const values = [];
  let allTasks = [];

  for (const p of projects) {
    const tasks = await eel.get_tasks_by_project(p.id)();

    const done = tasks.filter((t) => t.status === "done").length;
    const prog = tasks.filter((t) => t.status === "in_progress").length;
    const todo = tasks.filter((t) => t.status === "todo").length;

    const total = tasks.length;
    const percent = total ? Math.round((done / total) * 100) : 0;

    names.push(p.name);
    values.push(percent);
    allTasks = [...allTasks, ...tasks];
  }

  progressChart = new Chart(ctx1, {
    type: "bar",
    data: {
      labels: names,
      datasets: [
        {
          label: "Progress (%)",
          data: values,
          backgroundColor: values.map((v) =>
            v === 100 ? "#22c55e" : v > 0 ? "#3b82f6" : "#eab308"
          ),
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
      },
      scales: {
        y: { beginAtZero: true, max: 100 },
      },
    },
  });

  const doneAll = allTasks.filter((t) => t.status === "done").length;
  const progAll = allTasks.filter((t) => t.status === "in_progress").length;
  const todoAll = allTasks.filter((t) => t.status === "todo").length;

  taskChart = new Chart(ctx2, {
    type: "doughnut",
    data: {
      labels: ["Completed", "In Progress", "Pending"],
      datasets: [
        {
          data: [doneAll, progAll, todoAll],
          backgroundColor: ["#22c55e", "#3b82f6", "#eab308"],
          hoverOffset: 15,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: "bottom",
        },
      },
    },
  });
}

document.getElementById("new-project-btn").onclick = () => {
  document.getElementById("modal-new").style.display = "flex";
};

document.getElementById("btn-cancel-new").onclick = () => {
  document.getElementById("modal-new").style.display = "none";
};

document.getElementById("btn-save-new").onclick = async () => {
  const name = document.getElementById("new-name").value;
  const desc = document.getElementById("new-desc").value;
  if (!name.trim()) return alert("Nama wajib diisi!");

  const start = document.getElementById("new-start").value;
  const end = document.getElementById("new-end").value;

  await eel.add_project(currentUserId, name, desc, start, end)();
  document.getElementById("modal-new").style.display = "none";
  refreshDashboard();
};
function openEdit(id, n, d) {
  editingId = id;
  document.getElementById("edit-name").value = n;
  document.getElementById("edit-desc").value = d;
  document.getElementById("modal-edit").style.display = "flex";
}

document.getElementById("btn-cancel-edit").onclick = () => {
  editingId = null;
  document.getElementById("modal-edit").style.display = "none";
};

document.getElementById("btn-save-edit").onclick = async () => {
  const name = document.getElementById("edit-name").value;
  const desc = document.getElementById("edit-desc").value;
  await eel.update_project(editingId, name, desc)();
  refreshDashboard();
  editingId = null;
  document.getElementById("modal-edit").style.display = "none";
};
async function removeProject(id) {
  if (!confirm("Hapus proyek?")) return;
  await eel.delete_project(id)();
  refreshDashboard();
}

async function archiveProject(id) {
  if (!confirm("Arsipkan proyek?")) return;

  await eel.archive_project(id)();

  const root = document.querySelector(".app");
  root.classList.add("refresh-animate");
  document.getElementById("filter-month").value = 0;
  document.getElementById("filter-year").value = 0;

  setTimeout(() => {
    refreshDashboard();
    root.classList.add("show");
  }, 150);

  setTimeout(() => {
    root.classList.remove("refresh-animate");
  }, 600);

  alert("📦 Proyek berhasil diarsipkan!");

  refreshDashboard();
}
function openTask(id) {
  localStorage.setItem("currentProjectId", id);
  window.location.href = "task.html";
}

document.getElementById("archive-btn").onclick = () => {
  window.location.href = "archive.html";
};
if (localStorage.getItem("darkMode") === "enabled") {
  document.body.classList.add("dark");
}
document.getElementById("dark-mode-btn").onclick = () => {
  document.body.classList.toggle("dark");

  if (document.body.classList.contains("dark")) {
    localStorage.setItem("darkMode", "enabled");
  } else {
    localStorage.removeItem("darkMode");
  }
};
function applyStatAnimations() {
  animateCountUp(
    document.getElementById("stat-total"),
    parseInt(document.getElementById("stat-total").textContent)
  );
  animateCountUp(
    document.getElementById("stat-completed"),
    parseInt(document.getElementById("stat-completed").textContent)
  );
  animateCountUp(
    document.getElementById("stat-pending"),
    parseInt(document.getElementById("stat-pending").textContent)
  );
  animateCountUp(
    document.getElementById("stat-progress"),
    parseInt(document.getElementById("stat-progress").textContent)
  );
}
setTimeout(applyStatAnimations, 400);
document.getElementById("logout-btn").onclick = () => {
  if (confirm("Yakin ingin logout?")) {
    localStorage.removeItem("userId");
    window.location.href = "login.html";
  }
};
