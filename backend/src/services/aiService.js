const config = require('../config');

const STATUS_LABELS = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'In Review',
  done: 'Completed',
};

const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

function buildRuleBasedSummary(task) {
  const status = STATUS_LABELS[task.status] || task.status;
  const priority = PRIORITY_LABELS[task.priority] || task.priority;
  const parts = [
    `Task "${task.title}" is currently ${status.toLowerCase()} with ${priority.toLowerCase()} priority.`,
  ];

  if (task.description) {
    const desc = task.description.length > 120
      ? `${task.description.slice(0, 120)}...`
      : task.description;
    parts.push(`Description: ${desc}`);
  }

  if (task.assignee_name) {
    parts.push(`Assigned to ${task.assignee_name}.`);
  } else {
    parts.push('Currently unassigned.');
  }

  if (task.due_date) {
    const due = new Date(task.due_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      parts.push(`Overdue by ${Math.abs(diffDays)} day(s).`);
    } else if (diffDays === 0) {
      parts.push('Due today.');
    } else if (diffDays <= 3) {
      parts.push(`Due in ${diffDays} day(s) — approaching deadline.`);
    } else {
      parts.push(`Due on ${due.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}.`);
    }
  }

  if (task.status === 'done') {
    parts.push('This task has been completed successfully.');
  } else if (task.status === 'in_progress') {
    parts.push('Active work is in progress on this item.');
  }

  return parts.join(' ');
}

async function generateWithOpenAI(task) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a project management assistant. Generate concise, actionable 2-3 sentence task summaries.',
        },
        {
          role: 'user',
          content: `Summarize this task:\nTitle: ${task.title}\nDescription: ${task.description || 'N/A'}\nStatus: ${task.status}\nPriority: ${task.priority}\nAssignee: ${task.assignee_name || 'Unassigned'}\nDue: ${task.due_date || 'No due date'}`,
        },
      ],
      max_tokens: 150,
      temperature: 0.7,
    }),
  });

  if (!response.ok) throw new Error('OpenAI API request failed');

  const data = await response.json();
  return data.choices[0].message.content.trim();
}

async function generateTaskSummary(task) {
  if (config.openaiApiKey) {
    try {
      return await generateWithOpenAI(task);
    } catch (err) {
      console.warn('OpenAI summary failed, using rule-based fallback:', err.message);
    }
  }
  return buildRuleBasedSummary(task);
}

module.exports = { generateTaskSummary, buildRuleBasedSummary };
