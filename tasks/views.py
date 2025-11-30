"""
REST API views =
"""
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
import json
from .scoring import calculate_priority_score, get_score_explanation, detect_circular_dependencies


@csrf_exempt
@require_http_methods(["POST"])
def analyze_tasks(request):
    """
    POST /api/tasks/analyze/
    accept tasks and return them sorted by priority score
    """
    try:
        data = json.loads(request.body)
        tasks = data.get('tasks', [])
        strategy = data.get('strategy', 'smart_balance')
        
        if not tasks:
            return JsonResponse({'error': 'no tasks provided'}, status=400)
        
        # Add IDs if missing
        for i, task in enumerate(tasks):
            if 'id' not in task:
                task['id'] = f"task_{i}"
        
        # Detect circular dependencies
        circular_deps = detect_circular_dependencies(tasks)
        
        # calculate scores based on strategy
        scored_tasks = []
        for task in tasks:
            if strategy == 'fastest_wins':
                score = (1 / max(0.5, task.get('estimated_hours', 5))) * 100
            elif strategy == 'high_impact':
                score = task.get('importance', 5) * 10
            elif strategy == 'deadline_driven':
                from datetime import datetime, date
                try:
                    due_date = datetime.strptime(task['due_date'], '%Y-%m-%d').date()
                    days_until = (due_date - date.today()).days
                    score = 100 - min(100, max(0, days_until * 2))
                except:
                    score = 50
            else:  # smart_balance
                score = calculate_priority_score(task, tasks)
            
            scored_tasks.append({
                **task,
                'priority_score': score,
                'explanation': get_score_explanation(task, score),
                'has_circular_dependency': task.get('id') in circular_deps
            })
        
        # sort by score (highest first)
        scored_tasks.sort(key=lambda x: x['priority_score'], reverse=True)
        
        return JsonResponse({
            'tasks': scored_tasks,
            'circular_dependencies': circular_deps
        })
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def suggest_tasks(request):
    """
    POST /api/tasks/suggest/
    return top 3 tasks to work on today with explanations
    """
    try:
        data = json.loads(request.body)
        tasks = data.get('tasks', [])
        
        if not tasks:
            return JsonResponse({'error': 'No tasks provided'}, status=400)
        
        # Add IDs if missing
        for i, task in enumerate(tasks):
            if 'id' not in task:
                task['id'] = f"task_{i}"
        
        # Calculate scores
        scored_tasks = []
        for task in tasks:
            score = calculate_priority_score(task, tasks)
            scored_tasks.append({
                **task,
                'priority_score': score,
                'explanation': get_score_explanation(task, score)
            })
        
        # Sort and get top 3
        scored_tasks.sort(key=lambda x: x['priority_score'], reverse=True)
        top_3 = scored_tasks[:3]
        
        return JsonResponse({
            'suggestions': top_3,
            'message': f'Here are your top {len(top_3)} recommended tasks for today'
        })
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)