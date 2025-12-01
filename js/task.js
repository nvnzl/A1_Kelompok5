const projectId = parseInt(localStorage.getItem("currentProjectId")) || null;

const backToDashboardBtn = document.getElementById("backToDashboard");

const modalBg = document.getElementById("modalBg");

let editingTaskId = null;

if (backToDashboardBtn) {
  backToDashboardBtn.onclick = () => {
    window.location.href = "index.html";
  };
}

function formatDisplay(dt) {
  if (!dt || dt === "null" || dt === "None") return "-";
  try {
    const normalized = dt.replace(" ", "T");
    const d = new Date(normalized);
    if (isNaN(d)) return dt;
    return d.toLocaleString("id-ID", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return dt;
  }
}

async function loadProjectData() {
  console.log("loadProjectData() DIPANGGIL");
  if (!projectId) {
    alert("Tidak ada proyek yang dipilih. Kembali ke Dashboard.");
    window.location.href = "index.html";
    return;
  }

  let project = {};
  try {
    project = await eel.get_project_by_id(projectId)();
  } catch (e) {
    console.error("get_project_by_id error:", e);
  }

  document.getElementById("project-name").innerText = project.name || "Project";
  document.getElementById("project-desc").innerText = project.description || "";

  let tasks = [];
  try {
    tasks = await eel.get_tasks_by_project(projectId)();
    console.log("ISI TASKS DARI PYTHON:", tasks);
    window.tasks = tasks;
  } catch (e) {
    console.error("get_tasks_by_project error:", e);
  }

  renderTasks(tasks || []);
}

function renderTasks(tasks) {
  console.log("RENDER DIPANGGIL, jumlah task:", tasks.length);
  console.log(tasks);
  const todo = document.getElementById("list-todo");
  const inprog = document.getElementById("list-inprog");
  const done = document.getElementById("list-done");
  todo.innerHTML = "";
  inprog.innerHTML = "";
  done.innerHTML = "";

  tasks.forEach((t) => {
    const status = (t.status || "todo").toLowerCase();

    const startTime = t.start_time || t.startTime || t.StartTime || null;
    const endTime = t.end_time || t.endTime || t.EndTime || null;

    const card = document.createElement("div");
    card.className = "task-card " + status;

    const title = document.createElement("div");
    title.className = "task-title";
    title.innerText = t.title || "(Tanpa judul)";

    const desc = document.createElement("div");
    desc.className = "task-desc";
    desc.innerText = t.description || "";

    const deadline = document.createElement("div");
    deadline.className = "deadline";
    deadline.innerText = "🕓 Deadline: " + formatDisplay(t.deadline);

    const timeInfo = document.createElement("div");
    timeInfo.className = "time-info";
    timeInfo.innerHTML =
      `<span>🟢 Start: ${formatDisplay(startTime)}</span><br>` +
      `<span>🔵 End: ${formatDisplay(endTime)}</span>`;

    const btnEdit = document.createElement("button");
    btnEdit.title = "Edit / set waktu";
    btnEdit.innerText = "✏️";
    btnEdit.onclick = () => openEditModal(t);

    const btnMove = document.createElement("button");
    btnMove.title = "Pindah tahap";
    btnMove.innerText = "🔁";
    btnMove.onclick = () => advanceTask(t);

    const btnDel = document.createElement("button");
    btnDel.title = "Hapus tugas";
    btnDel.innerText = "🗑️";
    btnDel.onclick = () => confirmDeleteTask(t.id);

    const tag = document.createElement("span");
    tag.className = "tag " + status;
    tag.innerText =
      status === "in_progress"
        ? "In Progress"
        : status === "done"
        ? "Done"
        : "To Do";

    const topBar = document.createElement("div");
    topBar.className = "task-top";
    topBar.appendChild(title);
    topBar.appendChild(tag);

    const bottomBar = document.createElement("div");
    bottomBar.className = "task-actions";
    bottomBar.appendChild(btnEdit);
    bottomBar.appendChild(btnMove);
    bottomBar.appendChild(btnDel);

    card.appendChild(topBar);
    card.appendChild(desc);
    card.appendChild(deadline);
    card.appendChild(timeInfo);
    card.appendChild(bottomBar);

    if (status === "in_progress") inprog.appendChild(card);
    else if (status === "done") done.appendChild(card);
    else todo.appendChild(card);
  });
}

function openEditModal(task) {
  editingTaskId = task.id;
  modalTitle.innerText = "Edit Tugas";
  modalTitleInput.value = task.title || "";
  modalDesc.value = task.description || "";

  modalStart.value = task.start_time ? task.start_time.replace(" ", "T") : "";
  modalEnd.value = task.end_time ? task.end_time.replace(" ", "T") : "";

  modalBg.style.display = "flex";
}

if (modalSave) {
  modalSave.onclick = async () => {
    const newTitle = modalTitleInput.value.trim();
    const newDesc = modalDesc.value.trim();
    const newStart = modalStart.value ? modalStart.value : "";
    const newEnd = modalEnd.value ? modalEnd.value : "";

    if (!newTitle) {
      alert("Judul tugas tidak boleh kosong!");
      return;
    }

    try {
      await eel.update_task(
        editingTaskId,
        newTitle,
        newDesc,
        newStart,
        newEnd
      )();
    } catch (err) {
      console.error("update_task error:", err);
    }

    modalBg.style.display = "none";
    loadProjectData();
  };
}

if (modalCancel) {
  modalCancel.onclick = () => {
    modalBg.style.display = "none";
    editingTaskId = null;
  };
}

window.addEventListener("click", (e) => {
  if (e.target === modalBg) modalBg.style.display = "none";
});

async function advanceTask(task) {
  const current = (task.status || "todo").toLowerCase();
  let next = "todo";

  if (current === "todo") next = "in_progress";
  else if (current === "in_progress") next = "done";
  else if (current === "done") {
    alert("Tugas sudah selesai ✅");
    return;
  }

  await eel.update_task_status(task.id, next)();

  const now = new Date().toISOString().slice(0, 19).replace("T", " ");
  if (next === "in_progress") {
    await eel.update_task(
      task.id,
      task.title,
      task.description,
      now,
      task.end_time || null
    )();
  } else if (next === "done") {
    await eel.update_task(
      task.id,
      task.title,
      task.description,
      task.start_time || null,
      now
    )();
  }

  loadProjectData();
}

async function confirmDeleteTask(taskId) {
  if (!confirm("Yakin ingin menghapus tugas ini?")) return;
  await eel.delete_task(taskId)();
  loadProjectData();
}

const addTaskModalBg = document.getElementById("addTaskModalBg");
const newTaskTitle = document.getElementById("newTaskTitle");
const newTaskDesc = document.getElementById("newTaskDesc");
const newTaskDeadline = document.getElementById("newTaskDeadline");
const saveAddTask = document.getElementById("saveAddTask");
const cancelAddTask = document.getElementById("cancelAddTask");

function addNewTask() {
  newTaskTitle.value = "";
  newTaskDesc.value = "";
  newTaskDeadline.value = "";
  addTaskModalBg.style.display = "flex";
}

function closeAddTaskModal() {
  addTaskModalBg.style.display = "none";
}

if (saveAddTask) {
  saveAddTask.onclick = async () => {
    const title = newTaskTitle.value.trim();
    const desc = newTaskDesc.value.trim();
    const deadline = newTaskDeadline.value;

    if (!title) {
      alert("Judul tugas tidak boleh kosong!");
      return;
    }

    try {
      await eel.add_task(projectId, title, desc, deadline)();
      closeAddTaskModal();
      loadProjectData();
    } catch (err) {
      console.error("Gagal menambah task:", err);
      alert("Gagal menambahkan tugas. Coba lagi.");
    }
  };
}

if (cancelAddTask) cancelAddTask.onclick = () => closeAddTaskModal();

window.addEventListener("click", (e) => {
  if (e.target === addTaskModalBg) closeAddTaskModal();
});

if (localStorage.getItem("darkMode") === "enabled") {
  document.body.classList.add("dark");
}

document.getElementById("dark-mode-btn")?.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  if (document.body.classList.contains("dark")) {
    localStorage.setItem("darkMode", "enabled");
  } else {
    localStorage.removeItem("darkMode");
  }
});

window.onload = loadProjectData;
window.addNewTask = addNewTask;
