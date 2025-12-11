let students = [];
let filteredStudents = [];
let sortField = "name";
let sortDirection = "asc";
let scoreBarChart = null;
let scorePieChart = null;
let currentDateFormat = "YYYY-MM-DD";

const form = document.getElementById("studentForm");
const nameInput = document.getElementById("nameInput");
const groupInput = document.getElementById("groupInput");
const scoreInput = document.getElementById("scoreInput");
const statusSelect = document.getElementById("statusSelect");
const deadlineInput = document.getElementById("deadlineInput");
const editingIdInput = document.getElementById("editingId");
const resetFormBtn = document.getElementById("resetFormBtn");

const tableBody = document.getElementById("studentsTableBody");
const searchInput = document.getElementById("searchInput");
const thresholdInput = document.getElementById("thresholdInput");
const thresholdLabel = document.getElementById("thresholdLabel");
const onlyHighScoreCheckbox = document.getElementById("onlyHighScoreCheckbox");

const loadFromJsonBtn = document.getElementById("loadFromJsonBtn");
const loadDemoDataBtn = document.getElementById("loadDemoDataBtn");
const saveToStorageBtn = document.getElementById("saveToStorageBtn");
const clearStorageBtn = document.getElementById("clearStorageBtn");

const chartColorSelect = document.getElementById("chartColorSelect");
const secondaryChartToggle = document.getElementById("secondaryChartToggle");

const dateFormatSelect = document.getElementById("dateFormatSelect");
const countdownDateInput = document.getElementById("countdownDateInput");
const daysToDeadlineEl = document.getElementById("daysToDeadline");

const themeToggle = document.getElementById("themeToggle");
const currentDateTimeEl = document.getElementById("currentDateTime");
const secondaryChartBlock = document.getElementById("secondaryChartBlock");

const STORAGE_STUDENTS = "lab5_students";
const STORAGE_THEME = "lab5_theme";
const STORAGE_DATE_FORMAT = "lab5_date_format";
const STORAGE_CHART_COLOR = "lab5_chart_color";
const STORAGE_COUNTDOWN_DATE = "lab5_countdown_date";

function generateId() {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function toNumber(value) {
  const n = Number(value);
  return Number.isNaN(n) ? 0 : n;
}

function getChartColor() {
  const value = chartColorSelect.value;
  if (value === "blue") return "rgba(54, 162, 235, 0.8)";
  if (value === "green") return "rgba(75, 192, 192, 0.8)";
  if (value === "red") return "rgba(255, 99, 132, 0.8)";
  if (value === "orange") return "rgba(255, 159, 64, 0.8)";
  if (value === "purple") return "rgba(153, 102, 255, 0.8)";
  return "rgba(54, 162, 235, 0.8)";
}

function saveStudentsToStorage() {
  localStorage.setItem(STORAGE_STUDENTS, JSON.stringify(students));
}

function loadStudentsFromStorage() {
  const raw = localStorage.getItem(STORAGE_STUDENTS);
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    if (Array.isArray(data)) {
      students = data.map((s) => ({
        id: s.id || generateId(),
        name: s.name || "",
        group: s.group || "",
        score: toNumber(s.score),
        status: s.status || "active",
        deadline: s.deadline || "",
      }));
    }
  } catch {}
}

function saveThemeToStorage() {
  localStorage.setItem(
    STORAGE_THEME,
    document.body.classList.contains("dark") ? "dark" : "light"
  );
}

function loadThemeFromStorage() {
  const theme = localStorage.getItem(STORAGE_THEME);
  if (theme === "dark") {
    document.body.classList.add("dark");
    themeToggle.checked = true;
  } else {
    document.body.classList.remove("dark");
    themeToggle.checked = false;
  }
}

function saveDateFormatToStorage() {
  localStorage.setItem(STORAGE_DATE_FORMAT, currentDateFormat);
}

function loadDateFormatFromStorage() {
  const stored = localStorage.getItem(STORAGE_DATE_FORMAT);
  if (stored) {
    currentDateFormat = stored;
    dateFormatSelect.value = stored;
  }
}

function saveChartColorToStorage() {
  localStorage.setItem(STORAGE_CHART_COLOR, chartColorSelect.value);
}

function loadChartColorFromStorage() {
  const stored = localStorage.getItem(STORAGE_CHART_COLOR);
  if (stored) {
    chartColorSelect.value = stored;
  }
}

function saveCountdownDateToStorage() {
  localStorage.setItem(STORAGE_COUNTDOWN_DATE, countdownDateInput.value || "");
}

function loadCountdownDateFromStorage() {
  const stored = localStorage.getItem(STORAGE_COUNTDOWN_DATE);
  if (stored) {
    countdownDateInput.value = stored;
  }
}

function applyTheme(toggleValue) {
  if (toggleValue) {
    document.body.classList.add("dark");
  } else {
    document.body.classList.remove("dark");
  }
  saveThemeToStorage();
}

function updateCurrentDateTime() {
  if (!currentDateTimeEl) return;
  currentDateTimeEl.textContent = dayjs().format("YYYY-MM-DD HH:mm:ss");
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  if (!currentDateFormat) return dateStr;
  return dayjs(dateStr).isValid()
    ? dayjs(dateStr).format(currentDateFormat)
    : dateStr;
}

function updateCountdown() {
  const target = countdownDateInput.value;
  if (!target) {
    daysToDeadlineEl.textContent = "–";
    return;
  }
  const now = dayjs().startOf("day");
  const deadline = dayjs(target).startOf("day");
  if (!deadline.isValid()) {
    daysToDeadlineEl.textContent = "–";
    return;
  }
  const diff = deadline.diff(now, "day");
  daysToDeadlineEl.textContent = diff;
}

function getFilteredStudents() {
  const search = searchInput.value.trim().toLowerCase();
  const threshold = toNumber(thresholdInput.value || 0);
  const highOnly = onlyHighScoreCheckbox.checked;

  let result = [...students];

  if (search) {
    result = _.filter(result, (s) => {
      const n = (s.name || "").toLowerCase();
      const g = (s.group || "").toLowerCase();
      return n.includes(search) || g.includes(search);
    });
  }

  if (highOnly) {
    result = _.filter(result, (s) => toNumber(s.score) >= threshold);
  }

  if (sortField) {
    result = _.orderBy(
      result,
      [
        (s) =>
          sortField === "score"
            ? toNumber(s.score)
            : String(s[sortField] || "").toLowerCase(),
      ],
      [sortDirection === "desc" ? "desc" : "asc"]
    );
  }

  return result;
}

function clearTableBody() {
  while (tableBody.firstChild) {
    tableBody.removeChild(tableBody.firstChild);
  }
}

function renderTable() {
  filteredStudents = getFilteredStudents();
  clearTableBody();
  filteredStudents.forEach((student, index) => {
    const tr = document.createElement("tr");
    tr.dataset.id = student.id;

    const tdIndex = document.createElement("td");
    tdIndex.textContent = index + 1;

    const tdName = document.createElement("td");
    tdName.textContent = student.name;
    tdName.dataset.field = "name";

    const tdGroup = document.createElement("td");
    tdGroup.textContent = student.group;
    tdGroup.dataset.field = "group";

    const tdScore = document.createElement("td");
    tdScore.textContent = toNumber(student.score);
    tdScore.dataset.field = "score";

    const tdStatus = document.createElement("td");
    tdStatus.textContent = student.status;
    tdStatus.dataset.field = "status";

    const tdDeadline = document.createElement("td");
    tdDeadline.textContent = formatDate(student.deadline);
    tdDeadline.dataset.field = "deadline";

    const tdActions = document.createElement("td");
    const editBtn = document.createElement("button");
    const deleteBtn = document.createElement("button");

    editBtn.textContent = "Редагувати";
    editBtn.className = "action-btn action-edit";
    editBtn.dataset.action = "edit";
    editBtn.dataset.id = student.id;

    deleteBtn.textContent = "Видалити";
    deleteBtn.className = "action-btn action-delete";
    deleteBtn.dataset.action = "delete";
    deleteBtn.dataset.id = student.id;

    tdActions.appendChild(editBtn);
    tdActions.appendChild(deleteBtn);

    tr.appendChild(tdIndex);
    tr.appendChild(tdName);
    tr.appendChild(tdGroup);
    tr.appendChild(tdScore);
    tr.appendChild(tdStatus);
    tr.appendChild(tdDeadline);
    tr.appendChild(tdActions);

    tableBody.appendChild(tr);
  });
}

function getScoreCategories() {
  const groups = {
    low: 0,
    medium: 0,
    high: 0,
  };
  students.forEach((s) => {
    const score = toNumber(s.score);
    if (score < 60) groups.low += 1;
    else if (score < 80) groups.medium += 1;
    else groups.high += 1;
  });
  return groups;
}

function destroyCharts() {
  if (scoreBarChart) {
    scoreBarChart.destroy();
    scoreBarChart = null;
  }
  if (scorePieChart) {
    scorePieChart.destroy();
    scorePieChart = null;
  }
}

function renderBarChart() {
  const ctx = document.getElementById("scoreBarChart");
  if (!ctx) return;
  const data = filteredStudents.length ? filteredStudents : students;
  const labels = data.map((s) => s.name || "");
  const scores = data.map((s) => toNumber(s.score));
  const color = getChartColor();

  if (scoreBarChart) scoreBarChart.destroy();

  scoreBarChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Середній бал",
          data: scores,
          backgroundColor: color,
        },
      ],
    },
    options: {
      responsive: true,
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: 100,
        },
      },
    },
  });
}

function renderPieChart() {
  if (!secondaryChartToggle.checked) {
    if (secondaryChartBlock) secondaryChartBlock.style.display = "none";
    if (scorePieChart) {
      scorePieChart.destroy();
      scorePieChart = null;
    }
    return;
  }

  if (secondaryChartBlock) secondaryChartBlock.style.display = "";

  const ctx = document.getElementById("scorePieChart");
  if (!ctx) return;
  const categories = getScoreCategories();
  const labels = ["< 60", "60–79", "80+"];
  const data = [categories.low, categories.medium, categories.high];

  if (scorePieChart) scorePieChart.destroy();

  scorePieChart = new Chart(ctx, {
    type: "pie",
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: [
            "rgba(255, 99, 132, 0.8)",
            "rgba(255, 206, 86, 0.8)",
            "rgba(75, 192, 192, 0.8)",
          ],
        },
      ],
    },
    options: {
      responsive: true,
    },
  });
}

function renderAll() {
  renderTable();
  renderBarChart();
  renderPieChart();
}

function resetForm() {
  editingIdInput.value = "";
  form.reset();
}

function fillFormForEdit(student) {
  editingIdInput.value = student.id;
  nameInput.value = student.name || "";
  groupInput.value = student.group || "";
  scoreInput.value = student.score || "";
  statusSelect.value = student.status || "active";
  deadlineInput.value = student.deadline || "";
}

function handleFormSubmit(e) {
  e.preventDefault();
  const id = editingIdInput.value || generateId();
  const existingIndex = students.findIndex((s) => s.id === id);
  const student = {
    id,
    name: nameInput.value.trim(),
    group: groupInput.value.trim(),
    score: toNumber(scoreInput.value),
    status: statusSelect.value,
    deadline: deadlineInput.value || "",
  };
  if (existingIndex >= 0) {
    students.splice(existingIndex, 1, student);
  } else {
    students.push(student);
  }
  saveStudentsToStorage();
  resetForm();
  renderAll();
}

function handleTableClick(e) {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.action;
  if (!id || !action) return;
  const index = students.findIndex((s) => s.id === id);
  if (index === -1) return;
  if (action === "delete") {
    students.splice(index, 1);
    saveStudentsToStorage();
    renderAll();
  }
  if (action === "edit") {
    fillFormForEdit(students[index]);
  }
}

function handleTableDblClick(e) {
  const td = e.target.closest("td[data-field]");
  if (!td) return;
  const tr = td.closest("tr");
  if (!tr || !tr.dataset.id) return;
  const id = tr.dataset.id;
  const field = td.dataset.field;
  if (!field) return;
  const student = students.find((s) => s.id === id);
  if (!student) return;

  const initialValue =
    field === "deadline"
      ? student.deadline || ""
      : field === "score"
      ? toNumber(student.score)
      : student[field] || "";

  const input = document.createElement("input");
  input.type = field === "score" ? "number" : "text";
  input.value = initialValue;
  input.style.width = "100%";

  if (field === "deadline") {
    input.type = "date";
    input.value = student.deadline || "";
  }

  td.textContent = "";
  td.appendChild(input);
  input.focus();

  function commit() {
    let value = input.value;
    if (field === "score") value = toNumber(value);
    if (field === "deadline") student.deadline = value || "";
    else student[field] = value;
    saveStudentsToStorage();
    renderAll();
  }

  input.addEventListener("blur", commit);
  input.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      commit();
    }
    if (ev.key === "Escape") {
      renderAll();
    }
  });
}

function handleSearchInput() {
  renderAll();
}

function handleThresholdChange() {
  thresholdLabel.textContent = thresholdInput.value || "0";
  renderAll();
}

function handleHighScoreCheckboxChange() {
  renderAll();
}

function handleSortButtonClick(e) {
  const btn = e.target.closest(".sort-btn");
  if (!btn) return;
  const field = btn.dataset.sortField;
  const dir = btn.dataset.sortDirection;
  if (!field || !dir) return;
  sortField = field;
  sortDirection = dir;
  renderAll();
}

function handleLoadDemoData() {
  students = [
    {
      id: generateId(),
      name: "Іван Петренко",
      group: "ПЗ-221",
      score: 92,
      status: "active",
      deadline: dayjs().add(3, "day").format("YYYY-MM-DD"),
    },
    {
      id: generateId(),
      name: "Марія Іваненко",
      group: "ПЗ-222",
      score: 78,
      status: "on_probation",
      deadline: dayjs().add(5, "day").format("YYYY-MM-DD"),
    },
    {
      id: generateId(),
      name: "Олег Сидоренко",
      group: "ПЗ-251",
      score: 55,
      status: "active",
      deadline: dayjs().add(10, "day").format("YYYY-MM-DD"),
    },
    {
      id: generateId(),
      name: "Анна Коваленко",
      group: "ПЗ-231",
      score: 88,
      status: "active",
      deadline: dayjs().add(1, "day").format("YYYY-MM-DD"),
    },
  ];
  saveStudentsToStorage();
  renderAll();
}

function handleLoadFromJson() {
  axios
    .get("students.json")
    .then((response) => {
      if (!Array.isArray(response.data)) return;
      students = response.data.map((s) => ({
        id: s.id || generateId(),
        name: s.name || "",
        group: s.group || "",
        score: toNumber(s.score),
        status: s.status || "active",
        deadline: s.deadline || "",
      }));
      saveStudentsToStorage();
      renderAll();
    })
    .catch(() => {});
}

function handleSaveToStorage() {
  saveStudentsToStorage();
}

function handleClearStorage() {
  localStorage.removeItem(STORAGE_STUDENTS);
  students = [];
  renderAll();
}

function handleDateFormatChange() {
  currentDateFormat = dateFormatSelect.value;
  saveDateFormatToStorage();
  renderAll();
}

function handleCountdownChange() {
  saveCountdownDateToStorage();
  updateCountdown();
}

function handleChartColorChange() {
  saveChartColorToStorage();
  renderAll();
}

function handleSecondaryChartToggle() {
  renderPieChart();
}

function initTheme() {
  loadThemeFromStorage();
  themeToggle.addEventListener("change", () => applyTheme(themeToggle.checked));
}

function initDateTime() {
  updateCurrentDateTime();
  setInterval(updateCurrentDateTime, 1000);
}

function initFromStorage() {
  loadStudentsFromStorage();
  loadDateFormatFromStorage();
  loadChartColorFromStorage();
  loadCountdownDateFromStorage();
  thresholdLabel.textContent = thresholdInput.value || "0";
  updateCountdown();
}

function initEvents() {
  form.addEventListener("submit", handleFormSubmit);
  resetFormBtn.addEventListener("click", resetForm);
  tableBody.addEventListener("click", handleTableClick);
  tableBody.addEventListener("dblclick", handleTableDblClick);
  searchInput.addEventListener("input", handleSearchInput);
  thresholdInput.addEventListener("input", handleThresholdChange);
  onlyHighScoreCheckbox.addEventListener(
    "change",
    handleHighScoreCheckboxChange
  );
  document.addEventListener("click", handleSortButtonClick);
  loadDemoDataBtn.addEventListener("click", handleLoadDemoData);
  loadFromJsonBtn.addEventListener("click", handleLoadFromJson);
  saveToStorageBtn.addEventListener("click", handleSaveToStorage);
  clearStorageBtn.addEventListener("click", handleClearStorage);
  dateFormatSelect.addEventListener("change", handleDateFormatChange);
  countdownDateInput.addEventListener("change", handleCountdownChange);
  chartColorSelect.addEventListener("change", handleChartColorChange);
  secondaryChartToggle.addEventListener("change", handleSecondaryChartToggle);
}

function init() {
  initTheme();
  initDateTime();
  initFromStorage();
  initEvents();
  renderAll();
}

document.addEventListener("DOMContentLoaded", init);