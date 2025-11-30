/**
 * Tests for Task Priority Scoring Algorithm
 * Run with: node test_scoring.js
 * Install tape: npm install tape
 */

const test = require('tape');

// mock Python scoring logic in js for testing
function calculatePriorityScore(task, allTasks = []) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // parse due date
    let dueDate;
    try {
        dueDate = new Date(task.due_date);
        dueDate.setHours(0, 0, 0, 0);
    } catch {
        dueDate = today;
    }
    
    // calculate days until due
    const daysUntilDue = Math.floor((dueDate - today) / (1000 * 60 * 60 * 24));
    
    // urgency score (0-35)
    let urgencyScore;
    if (daysUntilDue < 0) urgencyScore = 35;
    else if (daysUntilDue === 0) urgencyScore = 33;
    else if (daysUntilDue <= 2) urgencyScore = 30;
    else if (daysUntilDue <= 7) urgencyScore = 20;
    else if (daysUntilDue <= 14) urgencyScore = 10;
    else urgencyScore = Math.max(0, 10 - (daysUntilDue - 14) * 0.5);
    
    // importance score (0-30)
    const importance = task.importance || 5;
    const importanceScore = (importance / 10) * 30;
    
    // Effort score (0-15)
    const hours = task.estimated_hours || 5;
    let effortScore;
    if (hours <= 1) effortScore = 15;
    else if (hours <= 3) effortScore = 12;
    else if (hours <= 8) effortScore = 8;
    else effortScore = Math.max(0, 8 - (hours - 8) * 0.5);
    
    // Dependency score (0-20)
    const taskId = task.id;
    let dependencyCount = 0;
    if (taskId && allTasks) {
        allTasks.forEach(other => {
            if ((other.dependencies || []).includes(taskId)) {
                dependencyCount++;
            }
        });
    }
    const dependencyScore = Math.min(20, dependencyCount * 10);
    
    return Math.round((urgencyScore + importanceScore + effortScore + dependencyScore) * 100) / 100;
}

// tests
test('overdue tasks get maximum urgency score', (t) => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    const task = {
        title: 'overdue task',
        due_date: yesterday.toISOString().split('T')[0],
        estimated_hours: 5,
        importance: 5
    };
    
    const score = calculatePriorityScore(task);
    t.ok(score > 50, 'overdue task should have high priority score');
    t.end();
});

test('jigh importance tasks score higher', (t) => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];
    
    const highImportance = {
        title: 'important task',
        due_date: dateStr,
        estimated_hours: 5,
        importance: 10
    };
    
    const lowImportance = {
        title: 'less important task',
        due_date: dateStr,
        estimated_hours: 5,
        importance: 3
    };
    
    const highScore = calculatePriorityScore(highImportance);
    const lowScore = calculatePriorityScore(lowImportance);
    
    t.ok(highScore > lowScore, 'high importance task should score higher');
    t.end();
});

test('low effort tasks (quick wins) score higher', (t) => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];
    
    const quickTask = {
        title: 'quick task',
        due_date: dateStr,
        estimated_hours: 1,
        importance: 5
    };
    
    const longTask = {
        title: 'long task',
        due_date: dateStr,
        estimated_hours: 10,
        importance: 5
    };
    
    const quickScore = calculatePriorityScore(quickTask);
    const longScore = calculatePriorityScore(longTask);
    
    t.ok(quickScore > longScore, 'quick win task should score higher with same importance');
    t.end();
});

test('tasks with dependencies (blocking others) score higher', (t) => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];
    
    const blockingTask = {
        id: 'task1',
        title: 'blocking task',
        due_date: dateStr,
        estimated_hours: 5,
        importance: 5
    };
    
    const dependentTask1 = {
        id: 'task2',
        title: 'Depends on task1',
        due_date: dateStr,
        estimated_hours: 5,
        importance: 5,
        dependencies: ['task1']
    };
    
    const dependentTask2 = {
        id: 'task3',
        title: 'also depends on task1',
        due_date: dateStr,
        estimated_hours: 5,
        importance: 5,
        dependencies: ['task1']
    };
    
    const normalTask = {
        id: 'task4',
        title: 'normal task',
        due_date: dateStr,
        estimated_hours: 5,
        importance: 5
    };
    
    const allTasks = [blockingTask, dependentTask1, dependentTask2, normalTask];
    
    const blockingScore = calculatePriorityScore(blockingTask, allTasks);
    const normalScore = calculatePriorityScore(normalTask, allTasks);
    
    t.ok(blockingScore > normalScore, 'task blocking others should score higher');
    t.end();
});

test('Handles missing or invalid data gracefully', (t) => {
    const incompleteTask = {
        title: 'Incomplete task'
        
    };
    
    t.doesNotThrow(() => {
        const score = calculatePriorityScore(incompleteTask);
        t.ok(typeof score === 'number', 'should return a valid number');
        t.ok(score >= 0 && score <= 100, 'score should be in valid range');
    }, 'should handle missing data without errors');
    
    t.end();
});

test('tasks due today get very high urgency', (t) => {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    
    const taskDueToday = {
        title: 'due today',
        due_date: dateStr,
        estimated_hours: 5,
        importance: 5
    };
    
    const taskDueLater = {
        title: 'due in 10 days',
        due_date: new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        estimated_hours: 5,
        importance: 5
    };
    
    const todayScore = calculatePriorityScore(taskDueToday);
    const laterScore = calculatePriorityScore(taskDueLater);
    
    t.ok(todayScore > laterScore, 'task due today should score higher');
    t.end();
});
