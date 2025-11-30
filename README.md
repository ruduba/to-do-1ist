# Smart Task Analyzer

An intelligent task management system that scores and prioritizes tasks based on multiple factors including urgency, importance, effort, and dependencies.

## Quick Start

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd task-analyzer

# Install Python dependencies
pip install -r requirements.txt

# Run the Django development server
python manage.py runserver
```

Visit `http://localhost:8000` in your browser.

### Running Tests

```bash
# Install tape for JavaScript tests
npm install tape

# Run tests
node test_scoring.js
```

## Algorithm Explanation

The priority scoring algorithm calculates a score from 0-100 based on four weighted factors:

### Factor Breakdown

1. **Urgency (35%)** - Time sensitivity based on due date
   - Overdue tasks: Maximum urgency (35 points)
   - Due today: 33 points
   - Due within 2 days: 30 points
   - Due within 1 week: 20 points
   - Due within 2 weeks: 10 points
   - Beyond 2 weeks: Decreasing score

2. **Importance (30%)** - User-provided rating (1-10 scale)
   - Directly proportional: (importance / 10) × 30
   - Allows users to manually flag critical tasks

3. **Effort (15%)** - Quick wins vs. time-intensive tasks
   - ≤1 hour: 15 points (maximum quick win)
   - 1-3 hours: 12 points
   - 3-8 hours: 8 points
   - 8+ hours: Decreasing score
   - Encourages tackling smaller tasks to build momentum

4. **Dependencies (20%)** - Tasks blocking other work
   - +10 points per task that depends on this one
   - Maximum 20 points (capped at 2 dependents)
   - Ensures blocker tasks are prioritized

### Strategy Modes

The system supports four sorting strategies:

- **Smart Balance**: Uses the full algorithm above (default)
- **Fastest Wins**: Prioritizes low-effort tasks for quick progress
- **High Impact**: Focuses purely on importance ratings
- **Deadline Driven**: Sorts by due date proximity only

### Edge Cases Handled

- **Missing data**: Defaults to neutral values (importance: 5, effort: 5h)
- **Overdue tasks**: Receive maximum urgency score to highlight critical delays
- **Circular dependencies**: Detected and flagged with warnings
- **Invalid dates**: Default to today's date to avoid crashes

## Design Decisions

### Architecture Choices

**In-Memory Storage vs. Database**
- Chose in-memory storage for simplicity and faster development
- Easy to migrate to Django models later by uncommenting model code
- Sufficient for the assignment scope

**Weighted Scoring System**
- Urgency weighted highest (35%) because deadlines are hard constraints
- Importance second (30%) to respect user priorities
- Dependencies third (20%) to prevent bottlenecks
- Effort last (15%) as a tiebreaker for equal-priority tasks

**Frontend Approach**
- Vanilla JavaScript to avoid build tool complexity
- Single-page application feel with dynamic updates
- Responsive design using CSS Grid and Flexbox

### Trade-offs

**Simplicity vs. Configurability**
- Fixed weights for initial version (could make configurable later)
- Pro: Consistent, predictable scoring
- Con: Less flexible for different use cases

**Algorithm Complexity**
- Linear scoring rather than machine learning
- Pro: Transparent, explainable results
- Con: Doesn't learn from user behavior

**Circular Dependency Detection**
- Basic depth-first search implementation
- Pro: Catches most common cases
- Con: Doesn't suggest fixes, just flags issues


## Testing

The test suite (`test_scoring.js`) covers:
- Overdue task prioritization
- Importance weighting
- Quick win detection (low effort)
- Dependency blocking
- Edge cases (missing data, invalid inputs)
- Date-based urgency calculations

Run with: `node test_scoring.js`

## Future Improvements

Given more time, I would add:

1. **Persistent Storage**: Migrate to Django models with PostgreSQL
2. **User Authentication**: Multi-user support with personal task lists
3. **Smart Scheduling**: Consider work hours, weekends, and holidays
4. **Dependency Visualization**: Interactive graph showing task relationships
5. **Learning System**: Adjust weights based on which suggestions users follow
6. **Subtasks**: Break large tasks into smaller milestones
7. **Time Tracking**: Actual vs. estimated hours for better predictions
8. **Calendar Integration**: Sync with Google Calendar, Outlook, etc.
9. **Mobile App**: Native iOS/Android versions
10. **Team Collaboration**: Shared task lists and assignments

## Project Structure

```
task-analyzer/
├── backend/
│   ├── manage.py
│   ├── task_analyzer/
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   └── tasks/
│       ├── views.py
│       ├── scoring.py
│       └── urls.py
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── script.js
├── test_scoring.js
├── requirements.txt
└── README.md
```

## API Endpoints

### POST /api/tasks/analyze/

Analyzes and sorts tasks by priority.

**Request:**
```json
{
  "tasks": [
    {
      "title": "Fix login bug",
      "due_date": "2025-11-30",
      "estimated_hours": 3,
      "importance": 8,
      "dependencies": []
    }
  ],
  "strategy": "smart_balance"
}
```

**Response:**
```json
{
  "tasks": [
    {
      "id": "task_1",
      "title": "Fix login bug",
      "priority_score": 78.5,
      "explanation": "Due in 0 days • High importance",
      "has_circular_dependency": false
    }
  ],
  "circular_dependencies": []
}
```

### POST /api/tasks/suggest/

Returns top 3 recommended tasks.

**Request:**
```json
{
  "tasks": [...]
}
```

**Response:**
```json
{
  "suggestions": [...],
  "message": "Here are your top 3 recommended tasks for today"
}
```

## Usage Tips

1. **Bulk Import**: Use the JSON textarea to quickly load multiple tasks
2. **Strategy Comparison**: Try different strategies to see how priorities shift
3. **Quick Wins**: Use "Fastest Wins" mode when you want to build momentum
4. **Blockers First**: Use "Smart Balance" to surface dependency bottlenecks

## Notes

- No authentication required (as per assignment specs)
- SQLite database not used (in-memory storage instead)
- All dates should be in YYYY-MM-DD format
- Importance must be between 1-10
- Estimated hours must be positive

## Contributing

This is an assignment project, but suggestions are welcome! Feel free to open issues or submit PRs.

## License

MIT License - feel free to use this code for learning purposes.