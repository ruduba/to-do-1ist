// task storage
let tasks = [];

// DOM elements
const taskForm = document.getElementById('task-form');
const jsonInput = document.getElementById('json-input');
const loadJsonBtn = document.getElementById('load-json');
const analyzeBtn = document.getElementById('analyze-btn');
const suggestBtn = document.getElementById('suggest-btn');
const clearBtn = document.getElementById('clear-btn');
const tasksList = document.getElementById('tasks-list');
const taskCount = document.getElementById('task-count');
const results = document.getElementById('results');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const strategySelect = document.getElementById('strategy');

// initialize
updateTasksList();

// event listeners
taskForm.addEventListener('submit', handleAddTask);
loadJsonBtn.addEventListener('click', handleLoadJson);
analyzeBtn.addEventListener('click', handleAnalyze);
suggestBtn.addEventListener('click', handleSuggest);
clearBtn.addEventListener('click', handleClear);

// add task manually
function handleAddTask(e) {
    e.preventDefault();
    
    const task = {
        id: `task_${Date.now()}`,
        title: document.getElementById('title').value,
        due_date: document.getElementById('due_date').value,
        estimated_hours: parseFloat(document.getElementById('estimated_hours').value),
        importance: parseInt(document.getElementById('importance').value),
        dependencies: []
    };
    
    // validation
    if (task.importance < 1 || task.importance > 10) {
        showError('Importance must be between 1 and 10');
        return;
    }
    
    if (task.estimated_hours <= 0) {
        showError('Estimated hours must be greater than 0');
        return;
    }
    
    tasks.push(task);
    updateTasksList();
    taskForm.reset();
    hideError();
}

// load tasks from json
function handleLoadJson() {
    try {
        const jsonData = JSON.parse(jsonInput.value);
        
        if (!Array.isArray(jsonData)) {
            showError('JSON must be an array of tasks');
            return;
        }
        
        // validate and add id
        jsonData.forEach((task, index) => {
            if (!task.id) {
                task.id = `task_${Date.now()}_${index}`;
            }
            if (!task.dependencies) {
                task.dependencies = [];
            }
        });
        
        tasks = jsonData;
        updateTasksList();
        jsonInput.value = '';
        hideError();
    } catch (e) {
        showError('Invalid JSON format: ' + e.message);
    }
}

// update tasks list display
function updateTasksList() {
    taskCount.textContent = tasks.length;
    
    if (tasks.length === 0) {
        tasksList.innerHTML = '<p style="color: #999; text-align: center;">No tasks added yet</p>';
        return;
    }
    
    tasksList.innerHTML = tasks.map((task, index) => `
        <div class="task-item">
            <div class="task-info">
                <div class="task-title">${escapeHtml(task.title)}</div>
                <div class="task-details">
                    Due: ${task.due_date} | ${task.estimated_hours}h | Importance: ${task.importance}/10
                </div>
            </div>
            <button onclick="removeTask(${index})">Remove</button>
        </div>
    `).join('');
}

// remove task
function removeTask(index) {
    tasks.splice(index, 1);
    updateTasksList();
}

// analyze tasks
async function handleAnalyze() {
    if (tasks.length === 0) {
        showError('Please add tasks first');
        return;
    }
    
    showLoading();
    hideError();
    
    try {
        const strategy = strategySelect.value;
        const response = await fetch('/api/tasks/analyze/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ tasks, strategy })
        });
        
        if (!response.ok) {
            throw new Error('API request failed');
        }
        
        const data = await response.json();
        displayResults(data.tasks, strategy);
        
        if (data.circular_dependencies && data.circular_dependencies.length > 0) {
            showError(`warning: circular dependencies detected in tasks: ${data.circular_dependencies.join(', ')}`);
        }
    } catch (e) {
        showError('error analyzing tasks: ' + e.message);
    } finally {
        hideLoading();
    }
}

// get suggestions
async function handleSuggest() {
    if (tasks.length === 0) {
        showError('please add tasks first');
        return;
    }
    
    showLoading();
    hideError();
    
    try {
        const response = await fetch('/api/tasks/suggest/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ tasks })
        });
        
        if (!response.ok) {
            throw new Error('API request failed');
        }
        
        const data = await response.json();
        displaySuggestions(data.suggestions, data.message);
    } catch (e) {
        showError('error getting suggestions: ' + e.message);
    } finally {
        hideLoading();
    }
}

// display analysis results
function displayResults(sortedTasks, strategy) {
    const strategyNames = {
        'smart_balance': 'Smart Balance',
        'fastest_wins': 'Fastest Wins',
        'high_impact': 'High Impact',
        'deadline_driven': 'Deadline Driven'
    };
    
    results.innerHTML = `
        <h3>Results (Sorted by: ${strategyNames[strategy]})</h3>
        <div class="results-container">
            ${sortedTasks.map((task, index) => renderTaskResult(task, index)).join('')}
        </div>
    `;
}

// display suggestions
function displaySuggestions(suggestions, message) {
    results.innerHTML = `
        <h3>${message}</h3>
        <div class="suggestions-container">
            ${suggestions.map((task, index) => renderTaskResult(task, index, true)).join('')}
        </div>
    `;
}

// render individual task result
function renderTaskResult(task, index, isSuggestion = false) {
    const score = task.priority_score;
    let priorityClass, priorityLabel;
    
    if (score >= 70) {
        priorityClass = 'priority-high';
        priorityLabel = 'HIGH';
    } else if (score >= 40) {
        priorityClass = 'priority-medium';
        priorityLabel = 'MEDIUM';
    } else {
        priorityClass = 'priority-low';
        priorityLabel = 'LOW';
    }
    
    // check if task is overdue
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(task.due_date);
    dueDate.setHours(0, 0, 0, 0);
    const isOverdue = dueDate < today;
    
    const rank = isSuggestion ? `#${index + 1} Recommendation` : `Rank #${index + 1}`;
    
    return `
        <div class="result-item">
            <div class="result-header">
                <div>
                    <div style="color: #999; font-size: 12px; margin-bottom: 5px;">${rank}</div>
                    <div class="result-title">
                        ${escapeHtml(task.title)}
                        ${isOverdue ? '<span class="overdue-badge">OVERDUE</span>' : ''}
                    </div>
                </div>
                <div class="priority-badge ${priorityClass}">
                    ${priorityLabel} (${score.toFixed(1)})
                </div>
            </div>
            
            <div class="result-details">
                <div class="detail-item">
                    <span class="detail-label">Due Date</span>
                    <span class="detail-value">${task.due_date}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Estimated Hours</span>
                    <span class="detail-value">${task.estimated_hours}h</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Importance</span>
                    <span class="detail-value">${task.importance}/10</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Dependencies</span>
                    <span class="detail-value">${task.dependencies.length || 'None'}</span>
                </div>
            </div>
            
            ${task.explanation ? `
                <div class="explanation">
                    <strong>Why this priority?</strong> ${escapeHtml(task.explanation)}
                </div>
            ` : ''}
            
            ${task.has_circular_dependency ? `
                <div class="explanation" style="background: #ffebee; border-left-color: #f44336; color: #c62828;">
                    <strong>⚠️ Warning:</strong> This task is part of a circular dependency
                </div>
            ` : ''}
        </div>
    `;
}

//clear all tasks
function handleClear() {
    if (confirm('Are you sure you want to clear all tasks?')) {
        tasks = [];
        updateTasksList();
        results.innerHTML = '';
        hideError();
    }
}

// utility functions
function showLoading() {
    loading.classList.remove('hidden');
    results.innerHTML = '';
}

function hideLoading() {
    loading.classList.add('hidden');
}

function showError(message) {
    error.textContent = message;
    error.classList.remove('hidden');
}

function hideError() {
    error.classList.add('hidden');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
