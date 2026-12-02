const todoForm = document.querySelector("#todo-form");
const todoInput = document.querySelector("#todo-input");
const todoList = document.querySelector("#todo-list");
const taskCounter = document.querySelector("#task-counter");
const celebration = document.querySelector("#celebration");
const affirmationText = document.querySelector("#affirmation");

const affirmations = [
  "You showed up for yourself today.",
  "Small steps add up to big things.",
  "You did what you said you would. That's powerful.",
  "Look at you go! Be proud of yourself.",
  "Progress, not perfection, and you made progress.",
  "You've earned a break. Enjoy it!",
  "Your future self is thanking you right now.",
  "You're more capable than you think.",
  "One list at a time, you're building great habits.",
  "Today, you kept a promise to yourself.",
  "You are doing the work, and it shows.",
  "You are a task-completing machine!",
  "You are a rockstar of productivity.",
];

// Remembers whether everything was done last time we counted
let wasAllDone = false;

// Counts the tasks and shows something like "2 of 5 done".
// "playConfetti" is false when the page first opens, so a list that was
// already finished shows "All done!" quietly, without confetti.
function updateCounter(playConfetti = true) {
  const totalTasks = todoList.querySelectorAll("li").length;
  const doneTasks = todoList.querySelectorAll("input:checked").length;

  if (totalTasks === 0) {
    taskCounter.textContent = "No tasks yet";
  } else {
    taskCounter.textContent = `${doneTasks} of ${totalTasks} done`;
  }

  // All done = there is at least one task, and every task is ticked
  const allDone = totalTasks > 0 && doneTasks === totalTasks;

  // Only celebrate at the moment it BECOMES all done
  if (allDone && !wasAllDone) {
    const randomIndex = Math.floor(Math.random() * affirmations.length);
    affirmationText.textContent = affirmations[randomIndex];

    if (playConfetti) {
      launchConfetti();
    }
  }

  celebration.hidden = !allDone;
  wasAllDone = allDone;
}

// Drops lots of little coloured pieces down the screen
function launchConfetti() {
  const colours = ["#7c5cd6", "#ff8fae", "#7fd6b0", "#ffd166", "#8ec5ff"];

  for (let i = 0; i < 80; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti";

    // Give each piece a random position, colour, speed and start time
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.backgroundColor = colours[Math.floor(Math.random() * colours.length)];
    piece.style.animationDuration = 2 + Math.random() * 2 + "s";
    piece.style.animationDelay = Math.random() * 0.5 + "s";

    document.body.append(piece);

    // Tidy up: remove the piece after it has finished falling
    setTimeout(() => piece.remove(), 5000);
  }
}

// Builds one task on the page. "isDone" says whether the box starts ticked.
function addTaskToPage(taskText, isDone) {
  const taskItem = document.createElement("li");
  const taskLabel = document.createElement("label");
  const taskCheckbox = document.createElement("input");
  const taskTextElement = document.createElement("span");
  const deleteButton = document.createElement("button");

  taskLabel.className = "task-label";
  taskCheckbox.type = "checkbox";
  taskCheckbox.checked = isDone;
  taskCheckbox.setAttribute("aria-label", `Mark "${taskText}" as done`);
  taskTextElement.textContent = taskText;
  deleteButton.className = "delete-button";
  deleteButton.type = "button";
  deleteButton.textContent = "Delete";
  deleteButton.setAttribute("aria-label", `Delete "${taskText}"`);

  // Save whenever the box is ticked or unticked
  taskCheckbox.addEventListener("change", saveTasks);

  // Remove the task, then save
  deleteButton.addEventListener("click", () => {
    taskItem.remove();
    saveTasks();
  });

  taskLabel.append(taskCheckbox, taskTextElement);
  taskItem.append(taskLabel, deleteButton);
  todoList.append(taskItem);
}

// Looks at every task on the page and stores them in localStorage
function saveTasks() {
  const tasks = [];

  for (const taskItem of todoList.querySelectorAll("li")) {
    tasks.push({
      text: taskItem.querySelector("span").textContent,
      done: taskItem.querySelector("input").checked,
    });
  }

  localStorage.setItem("tasks", JSON.stringify(tasks));
  updateCounter();
}

// Reads the saved tasks (if any) and puts them back on the page
function loadTasks() {
  const savedTasks = JSON.parse(localStorage.getItem("tasks")) || [];

  for (const task of savedTasks) {
    addTaskToPage(task.text, task.done);
  }
}

todoForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const taskText = todoInput.value.trim();
  if (taskText === "") {
    return;
  }

  addTaskToPage(taskText, false);
  saveTasks();

  todoInput.value = "";
  todoInput.focus();
});

// ----- Dark mode -----
const themeButton = document.querySelector("#theme-toggle");

// Shows the chosen theme: "dark" or "light"
function showTheme(theme) {
  if (theme === "dark") {
    document.body.classList.add("dark");
    themeButton.textContent = "☀️ Light";
  } else {
    document.body.classList.remove("dark");
    themeButton.textContent = "🌙 Dark";
  }
}

themeButton.addEventListener("click", () => {
  let newTheme;

  if (document.body.classList.contains("dark")) {
    newTheme = "light";
  } else {
    newTheme = "dark";
  }

  showTheme(newTheme);
  localStorage.setItem("theme", newTheme);
});

// Run once when the page opens
loadTasks();
updateCounter(false);
showTheme(localStorage.getItem("theme"));
