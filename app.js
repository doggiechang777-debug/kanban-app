(function () {
  "use strict";

  const STORAGE_KEY = "kanban_app_tasks_v2";
  const SYNC_META_KEY = "kanban_app_last_sync_v1";
  const STATUS_ORDER = ["todo", "in-progress", "done"];
  const PRIORITY_OPTIONS = ["High", "Medium", "Low"];

  const form = document.getElementById("task-form");
  const titleInput = document.getElementById("task-title");
  const dueDateInput = document.getElementById("task-due-date");
  const statusSelect = document.getElementById("task-status");
  const prioritySelect = document.getElementById("task-priority");
  const categoryInput = document.getElementById("task-category");
  const ownerInput = document.getElementById("task-owner");
  const descInput = document.getElementById("task-desc");
  const totalCountEl = document.getElementById("total-count");

  const openSyncBtn = document.getElementById("open-sync-btn");
  const closeSyncBtn = document.getElementById("close-sync-btn");
  const syncModal = document.getElementById("sync-modal");
  const fsSyncSection = document.getElementById("fs-sync-section");
  const twoWayFileSyncBtn = document.getElementById("two-way-file-sync-btn");
  const importCsvBtn = document.getElementById("import-csv-btn");
  const exportCsvBtn = document.getElementById("export-csv-btn");
  const csvImportInput = document.getElementById("csv-import-input");
  const syncStatusEl = document.getElementById("sync-status");
  const syncLastTimeEl = document.getElementById("sync-last-time");

  let draggedTaskId = null;

  function pad2(num) {
    return String(num).padStart(2, "0");
  }

  function getTodayDateString() {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  }

  function offsetDateString(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function formatDueDate(dateStr) {
    if (!dateStr || typeof dateStr !== "string") return "";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    return `${parts[0]}/${parts[1]}/${parts[2]}`;
  }

  function isDueTodayOrOverdue(dateStr) {
    if (!dateStr) return false;
    return dateStr <= getTodayDateString();
  }

  function createId() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function getDefaultTasks() {
    return [
      {
        id: createId(),
        title: "準備說明會簡報",
        description: "",
        priority: "High",
        category: "工作",
        owner: "小林",
        dueDate: "",
        status: "in-progress",
      },
      {
        id: createId(),
        title: "回覆建商週報",
        description: "",
        priority: "High",
        category: "工作",
        owner: "小陳",
        dueDate: "",
        status: "todo",
      },
      {
        id: createId(),
        title: "預約健康檢查",
        description: "",
        priority: "Medium",
        category: "生活",
        owner: "小林",
        dueDate: "",
        status: "todo",
      },
      {
        id: createId(),
        title: "繳信用卡費",
        description: "",
        priority: "High",
        category: "生活",
        owner: "小林",
        dueDate: "",
        status: "done",
      },
    ];
  }

  function normalizeTask(task) {
    const priority = PRIORITY_OPTIONS.includes(task.priority)
      ? task.priority
      : "Medium";
    return {
      id: task.id || createId(),
      title: typeof task.title === "string" ? task.title : "",
      description: typeof task.description === "string" ? task.description : "",
      priority,
      category: typeof task.category === "string" ? task.category : "",
      owner: typeof task.owner === "string" ? task.owner : "",
      dueDate: typeof task.dueDate === "string" ? task.dueDate : "",
      status: STATUS_ORDER.includes(task.status) ? task.status : "todo",
    };
  }

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultTasks();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.map(normalizeTask)
        : getDefaultTasks();
    } catch {
      return getDefaultTasks();
    }
  }

  function saveTasks(tasks) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }

  let tasks = loadTasks();

  function createSvgIcon(paths) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = paths;
    return svg;
  }

  function createDueBadge(dueDate) {
    const badge = document.createElement("span");
    const overdue = isDueTodayOrOverdue(dueDate);
    badge.className = `due-badge${overdue ? " is-overdue" : ""}`;
    badge.title = overdue ? "截止日期為今天或已過期" : "截止日期";
    badge.appendChild(
      createSvgIcon(
        '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>' +
          '<line x1="16" y1="2" x2="16" y2="6"></line>' +
          '<line x1="8" y1="2" x2="8" y2="6"></line>' +
          '<line x1="3" y1="10" x2="21" y2="10"></line>'
      )
    );
    const label = document.createElement("span");
    label.textContent = formatDueDate(dueDate);
    badge.appendChild(label);
    return badge;
  }

  function createTaskTags(task) {
    const wrap = document.createElement("div");
    wrap.className = "task-tags";

    if (task.priority) {
      const pBadge = document.createElement("span");
      const level = task.priority.toLowerCase();
      pBadge.className = `tag-badge priority-badge is-${level}`;
      pBadge.title = "優先度";
      pBadge.textContent = task.priority;
      wrap.appendChild(pBadge);
    }

    if (task.category) {
      const cBadge = document.createElement("span");
      cBadge.className = "tag-badge category-badge";
      cBadge.title = "分類";
      cBadge.textContent = task.category;
      wrap.appendChild(cBadge);
    }

    if (task.owner) {
      const oBadge = document.createElement("span");
      oBadge.className = "tag-badge owner-badge";
      oBadge.title = "負責人";
      oBadge.appendChild(
        createSvgIcon(
          '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>' +
            '<circle cx="12" cy="7" r="4"></circle>'
        )
      );
      const label = document.createElement("span");
      label.textContent = task.owner;
      oBadge.appendChild(label);
      wrap.appendChild(oBadge);
    }

    return wrap;
  }

  function createTaskCard(task) {
    const card = document.createElement("article");
    card.className = "task-card";
    card.draggable = true;
    card.dataset.id = task.id;

    card.addEventListener("dragstart", () => {
      draggedTaskId = task.id;
      card.classList.add("is-dragging");
    });

    card.addEventListener("dragend", () => {
      draggedTaskId = null;
      card.classList.remove("is-dragging");
      document
        .querySelectorAll(".task-list.is-drag-over")
        .forEach((el) => el.classList.remove("is-drag-over"));
    });

    const top = document.createElement("div");
    top.className = "task-card-top";

    const title = document.createElement("div");
    title.className = "task-title";
    title.textContent = task.title;
    top.appendChild(title);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "icon-btn btn-delete";
    deleteBtn.title = "刪除任務";
    deleteBtn.setAttribute("aria-label", `刪除任務：${task.title}`);
    deleteBtn.appendChild(
      createSvgIcon(
        '<polyline points="3 6 5 6 21 6"></polyline>' +
          '<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>' +
          '<path d="M10 11v6"></path><path d="M14 11v6"></path>' +
          '<path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>'
      )
    );
    deleteBtn.addEventListener("click", () => deleteTask(task.id));
    top.appendChild(deleteBtn);

    card.appendChild(top);

    if (task.description) {
      const desc = document.createElement("p");
      desc.className = "task-desc";
      desc.textContent = task.description;
      card.appendChild(desc);
    }

    const tags = createTaskTags(task);
    if (tags.childElementCount > 0) {
      card.appendChild(tags);
    }

    const meta = document.createElement("div");
    meta.className = "task-meta";

    if (task.dueDate) {
      meta.appendChild(createDueBadge(task.dueDate));
    }

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const currentIndex = STATUS_ORDER.indexOf(task.status);
    if (currentIndex > 0) {
      const prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "icon-btn";
      prevBtn.title = "移至上一欄";
      prevBtn.setAttribute("aria-label", "移至上一欄");
      prevBtn.appendChild(createSvgIcon('<polyline points="15 18 9 12 15 6"></polyline>'));
      prevBtn.addEventListener("click", () =>
        moveTask(task.id, STATUS_ORDER[currentIndex - 1])
      );
      actions.appendChild(prevBtn);
    }

    if (currentIndex < STATUS_ORDER.length - 1) {
      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "icon-btn";
      nextBtn.title = "移至下一欄";
      nextBtn.setAttribute("aria-label", "移至下一欄");
      nextBtn.appendChild(createSvgIcon('<polyline points="9 18 15 12 9 6"></polyline>'));
      nextBtn.addEventListener("click", () =>
        moveTask(task.id, STATUS_ORDER[currentIndex + 1])
      );
      actions.appendChild(nextBtn);
    }

    meta.appendChild(actions);
    card.appendChild(meta);

    return card;
  }

  function render() {
    STATUS_ORDER.forEach((status) => {
      const listEl = document.getElementById(`list-${status}`);
      const countEl = document.querySelector(`[data-count="${status}"]`);
      const colTasks = tasks.filter((t) => t.status === status);

      listEl.innerHTML = "";
      if (colTasks.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "目前沒有任務";
        listEl.appendChild(empty);
      } else {
        colTasks.forEach((task) => listEl.appendChild(createTaskCard(task)));
      }

      if (countEl) {
        countEl.textContent = String(colTasks.length);
      }
    });

    if (totalCountEl) {
      totalCountEl.textContent = `共 ${tasks.length} 項任務`;
    }
  }

  function addTask({ title, description, priority, category, owner, dueDate, status }) {
    tasks.unshift(
      normalizeTask({
        id: createId(),
        title,
        description,
        priority,
        category,
        owner,
        dueDate: dueDate || "",
        status,
      })
    );
    saveTasks(tasks);
    render();
  }

  function moveTask(taskId, targetStatus) {
    if (!STATUS_ORDER.includes(targetStatus)) return;
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetStatus) return;
    task.status = targetStatus;
    saveTasks(tasks);
    render();
  }

  function deleteTask(taskId) {
    tasks = tasks.filter((t) => t.id !== taskId);
    saveTasks(tasks);
    render();
  }

  function setupDropZones() {
    document.querySelectorAll(".task-list").forEach((listEl) => {
      const targetStatus = listEl.dataset.status;

      listEl.addEventListener("dragover", (event) => {
        event.preventDefault();
        listEl.classList.add("is-drag-over");
      });

      listEl.addEventListener("dragleave", (event) => {
        if (!listEl.contains(event.relatedTarget)) {
          listEl.classList.remove("is-drag-over");
        }
      });

      listEl.addEventListener("drop", (event) => {
        event.preventDefault();
        listEl.classList.remove("is-drag-over");
        if (draggedTaskId) {
          moveTask(draggedTaskId, targetStatus);
        }
      });
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();
    if (!title) {
      titleInput.focus();
      return;
    }

    addTask({
      title,
      description: descInput.value.trim(),
      priority: prioritySelect.value,
      category: categoryInput.value.trim(),
      owner: ownerInput.value.trim(),
      dueDate: dueDateInput.value.trim(),
      status: statusSelect.value,
    });

    form.reset();
    prioritySelect.value = "Medium";
    statusSelect.value = "todo";
    titleInput.focus();
  });

  // --- Two-Way CSV Sync ---
  const STATUS_TO_CSV = {
    todo: "To-do",
    "in-progress": "Process",
    done: "Done",
  };

  function statusFromCsv(raw) {
    const val = String(raw || "").trim().toLowerCase();
    if (val === "process" || val === "in-progress" || val === "in progress" || val === "進行中") {
      return "in-progress";
    }
    if (val === "done" || val === "completed" || val === "已完成") {
      return "done";
    }
    return "todo";
  }

  function priorityFromCsv(raw) {
    const val = String(raw || "").trim().toLowerCase();
    if (val === "high" || val === "高") return "High";
    if (val === "low" || val === "低") return "Low";
    return "Medium";
  }

  function normalizeCsvDate(raw) {
    const val = String(raw || "").trim().replace(/\//g, "-");
    if (!val) return "";
    const match = val.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!match) return "";
    return `${match[1]}-${pad2(match[2])}-${pad2(match[3])}`;
  }

  function decodeCsvBuffer(buffer) {
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
      return text.replace(/^\uFEFF/, "");
    } catch {
      try {
        return new TextDecoder("big5").decode(buffer);
      } catch {
        return new TextDecoder("utf-8").decode(buffer).replace(/^\uFEFF/, "");
      }
    }
  }

  function parseCsvRows(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      const next = text[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
        i += 1;
      } else if (ch === "\n" || ch === "\r") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }

    if (cell.length > 0 || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }

    return rows.filter((r) => r.some((item) => item.trim() !== ""));
  }

  function csvEscape(value) {
    const str = String(value ?? "");
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function serializeTasksToCsv(taskList) {
    const header = ["標題", "優先度", "分類", "狀態", "負責人", "截止日期", "說明"];
    const lines = [header.map(csvEscape).join(",")];
    taskList.forEach((t) => {
      lines.push(
        [
          t.title,
          t.priority || "Medium",
          t.category || "",
          STATUS_TO_CSV[t.status] || "To-do",
          t.owner || "",
          t.dueDate ? formatDueDate(t.dueDate) : "",
          t.description || "",
        ]
          .map(csvEscape)
          .join(",")
      );
    });
    return `\uFEFF${lines.join("\r\n")}\r\n`;
  }

  function parseCsvTasks(text) {
    const rows = parseCsvRows(text);
    if (rows.length === 0) return [];

    const header = rows[0].map((h) => h.trim().replace(/^\uFEFF/, ""));
    const findCol = (...names) =>
      header.findIndex((h) =>
        names.some((name) => h.toLowerCase() === name.toLowerCase())
      );

    const idxTitle = findCol("標題", "title");
    const idxPriority = findCol("優先度", "priority");
    const idxCategory = findCol("分類", "category");
    const idxStatus = findCol("狀態", "status");
    const idxOwner = findCol("負責人", "owner");
    const idxDueDate = findCol("截止日期", "dueDate", "due_date", "due");
    const idxDesc = findCol("說明", "任務說明", "description", "desc");

    if (idxTitle === -1) {
      throw new Error("CSV 缺少「標題」欄位，請確認第一列為標題列。");
    }

    return rows
      .slice(1)
      .map((cols) => {
        const title = (cols[idxTitle] || "").trim();
        if (!title) return null;
        return normalizeTask({
          id: createId(),
          title,
          priority: idxPriority >= 0 ? priorityFromCsv(cols[idxPriority]) : "Medium",
          category: idxCategory >= 0 ? (cols[idxCategory] || "").trim() : "",
          status: idxStatus >= 0 ? statusFromCsv(cols[idxStatus]) : "todo",
          owner: idxOwner >= 0 ? (cols[idxOwner] || "").trim() : "",
          dueDate: idxDueDate >= 0 ? normalizeCsvDate(cols[idxDueDate]) : "",
          description: idxDesc >= 0 ? (cols[idxDesc] || "").trim() : "",
        });
      })
      .filter(Boolean);
  }

  function mergeTasksByTitle(incomingTasks) {
    const byTitle = new Map();
    tasks.forEach((t) => byTitle.set(t.title.trim(), t));

    let added = 0;
    let updated = 0;

    incomingTasks.forEach((incoming) => {
      const key = incoming.title.trim();
      const existing = byTitle.get(key);
      if (existing) {
        let changed = false;
        const fields = ["priority", "category", "status", "owner", "dueDate", "description"];
        fields.forEach((field) => {
          const val = incoming[field];
          if (val !== "" && val !== existing[field]) {
            existing[field] = val;
            changed = true;
          }
        });
        if (changed) updated += 1;
      } else {
        tasks.push(incoming);
        byTitle.set(key, incoming);
        added += 1;
      }
    });

    saveTasks(tasks);
    render();
    return { added, updated, total: tasks.length };
  }

  function setSyncStatus(message, type = "info") {
    syncStatusEl.hidden = false;
    syncStatusEl.textContent = message;
    syncStatusEl.className = "sync-status";
    if (type === "success") syncStatusEl.classList.add("is-success");
    if (type === "error") syncStatusEl.classList.add("is-error");
  }

  function updateLastSyncTime(label) {
    const now = new Date();
    const stamp = `${now.getFullYear()}/${pad2(now.getMonth() + 1)}/${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
    const text = `上次同步：${stamp}${label ? `（${label}）` : ""}`;
    syncLastTimeEl.textContent = text;
    try {
      localStorage.setItem(SYNC_META_KEY, text);
    } catch {
      // Ignore storage errors
    }
  }

  function loadLastSyncTime() {
    try {
      const saved = localStorage.getItem(SYNC_META_KEY);
      if (saved) syncLastTimeEl.textContent = saved;
    } catch {
      // Ignore storage errors
    }
  }

  function openSyncModal() {
    syncModal.hidden = false;
    if (typeof window.showOpenFilePicker !== "function") {
      twoWayFileSyncBtn.disabled = true;
      twoWayFileSyncBtn.textContent = "目前瀏覽器不支援直接寫回（請用下方匯入／匯出）";
    }
    closeSyncBtn.focus();
  }

  function closeSyncModal() {
    syncModal.hidden = true;
    openSyncBtn.focus();
  }

  function downloadCsv() {
    const csv = serializeTasksToCsv(tasks);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "To-do_list.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    updateLastSyncTime("已匯出 CSV");
    setSyncStatus(`已匯出 ${tasks.length} 筆任務至 To-do_list.csv（含 UTF-8 BOM）。`, "success");
  }

  async function runTwoWayFileSync() {
    try {
      const [fileHandle] = await window.showOpenFilePicker({
        types: [
          {
            description: "CSV Files",
            accept: { "text/csv": [".csv"] },
          },
        ],
        multiple: false,
      });

      const file = await fileHandle.getFile();
      const buffer = await file.arrayBuffer();
      const text = decodeCsvBuffer(buffer);
      const incoming = parseCsvTasks(text);
      const stats = mergeTasksByTitle(incoming);

      const writable = await fileHandle.createWritable();
      await writable.write(serializeTasksToCsv(tasks));
      await writable.close();

      updateLastSyncTime("一鍵雙向同步");
      setSyncStatus(
        `雙向同步完成！新增 ${stats.added} 筆、更新 ${stats.updated} 筆，已寫回「${file.name}」（共 ${stats.total} 筆）。`,
        "success"
      );
    } catch (err) {
      if (err && err.name === "AbortError") return;
      setSyncStatus(`雙向同步失敗：${err.message || err}`, "error");
    }
  }

  openSyncBtn.addEventListener("click", openSyncModal);
  closeSyncBtn.addEventListener("click", closeSyncModal);
  syncModal.addEventListener("click", (event) => {
    if (event.target === syncModal) closeSyncModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !syncModal.hidden) closeSyncModal();
  });

  twoWayFileSyncBtn.addEventListener("click", runTwoWayFileSync);
  exportCsvBtn.addEventListener("click", downloadCsv);
  importCsvBtn.addEventListener("click", () => {
    csvImportInput.value = "";
    csvImportInput.click();
  });

  csvImportInput.addEventListener("change", async () => {
    const file = csvImportInput.files && csvImportInput.files[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const text = decodeCsvBuffer(buffer);
      const incoming = parseCsvTasks(text);
      const stats = mergeTasksByTitle(incoming);
      updateLastSyncTime("已匯入 CSV");
      setSyncStatus(
        `匯入完成！新增 ${stats.added} 筆、更新 ${stats.updated} 筆（看板共 ${stats.total} 筆）。`,
        "success"
      );
    } catch (err) {
      setSyncStatus(`匯入失敗：${err.message || err}`, "error");
    }
  });

  loadLastSyncTime();
  setupDropZones();
  render();
})();
