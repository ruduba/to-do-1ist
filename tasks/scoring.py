"""
scoring algorithm
calculates priority scores based on urgency, importance, effort, and dependencies
"""
from datetime import datetime, date
from typing import List, Dict, Any


def calculate_priority_score(task: Dict[str, Any], all_tasks: List[Dict[str, Any]] = None) -> float:
    """
    calculate priority score for a task (0-100 scale)
    
    factors:
    - urgency (35%): based on due date proximity
    - importance (30%): user-provided rating (1-10)
    - effort (15%): lower effort = quick wins
    - dependencies (20%): tasks blocking others get priority
    """
    if all_tasks is None:
        all_tasks = []
    
    # Parse due date
    try:
        if isinstance(task.get('due_date'), str):
            due_date = datetime.strptime(task['due_date'], '%Y-%m-%d').date()
        else:
            due_date = task.get('due_date', date.today())
    except (ValueError, TypeError):
        due_date = date.today()
    
    # Calculate days until due
    days_until_due = (due_date - date.today()).days
    
    # Urgency score (0-35 points)
    if days_until_due < 0:  # Overdue
        urgency_score = 35
    elif days_until_due == 0:  # Due today
        urgency_score = 33
    elif days_until_due <= 2:
        urgency_score = 30
    elif days_until_due <= 7:
        urgency_score = 20
    elif days_until_due <= 14:
        urgency_score = 10
    else:
        urgency_score = max(0, 10 - (days_until_due - 14) * 0.5)
    
    # Importance score (0-30 points)
    importance = task.get('importance', 5)
    importance_score = (importance / 10) * 30
    
    # Effort score (0-15 points) - lower effort = higher score
    estimated_hours = task.get('estimated_hours', 5)
    if estimated_hours <= 1:
        effort_score = 15
    elif estimated_hours <= 3:
        effort_score = 12
    elif estimated_hours <= 8:
        effort_score = 8
    else:
        effort_score = max(0, 8 - (estimated_hours - 8) * 0.5)
    
    # Dependency score (0-20 points)
    task_id = task.get('id')
    dependency_count = 0
    if task_id and all_tasks:
        for other_task in all_tasks:
            if task_id in other_task.get('dependencies', []):
                dependency_count += 1
    
    dependency_score = min(20, dependency_count * 10)
    
    total_score = urgency_score + importance_score + effort_score + dependency_score
    
    return round(total_score, 2)


def get_score_explanation(task: Dict[str, Any], score: float) -> str:
    """generate human-readable explanation for the score"""
    try:
        if isinstance(task.get('due_date'), str):
            due_date = datetime.strptime(task['due_date'], '%Y-%m-%d').date()
        else:
            due_date = task.get('due_date', date.today())
    except (ValueError, TypeError):
        due_date = date.today()
    
    days_until_due = (due_date - date.today()).days
    
    reasons = []
    
    if days_until_due < 0:
        reasons.append(f"OVERDUE by {abs(days_until_due)} days")
    elif days_until_due == 0:
        reasons.append("Due TODAY")
    elif days_until_due <= 2:
        reasons.append(f"Due in {days_until_due} days")
    
    importance = task.get('importance', 5)
    if importance >= 8:
        reasons.append("High importance")
    
    estimated_hours = task.get('estimated_hours', 5)
    if estimated_hours <= 2:
        reasons.append("Quick win")
    
    return " • ".join(reasons) if reasons else "Standard priority task"


def detect_circular_dependencies(tasks: List[Dict[str, Any]]) -> List[str]:
    """detect circular dependencies in task list"""
    def has_cycle(task_id, visited, rec_stack, task_map):
        visited.add(task_id)
        rec_stack.add(task_id)
        
        task = task_map.get(task_id)
        if task:
            for dep_id in task.get('dependencies', []):
                if dep_id not in visited:
                    if has_cycle(dep_id, visited, rec_stack, task_map):
                        return True
                elif dep_id in rec_stack:
                    return True
        
        rec_stack.remove(task_id)
        return False
    
    task_map = {task.get('id'): task for task in tasks if task.get('id')}
    visited = set()
    circular = []
    
    for task in tasks:
        task_id = task.get('id')
        if task_id and task_id not in visited:
            if has_cycle(task_id, visited, set(), task_map):
                circular.append(task_id)
    
    return circular