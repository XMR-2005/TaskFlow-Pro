import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'

export const useTaskStore = defineStore('tasks', () => {
  const tasks = ref([])
  const boards = ref([
    { id: 'work', name: '工作', icon: '💼', color: '#6366f1' },
    { id: 'life', name: '生活', icon: '🏠', color: '#10b981' },
    { id: 'study', name: '学习', icon: '📚', color: '#f59e0b' },
    { id: 'health', name: '健康', icon: '💪', color: '#ef4444' }
  ])
  const currentBoard = ref('all')
  const searchQuery = ref('')
  const theme = ref('light')
  const soundEnabled = ref(true)
  const tags = ref([])
  const achievements = ref([
    { id: 'first_task', name: '初学者', description: '创建第一个任务', icon: '🌱', unlocked: false, unlockedAt: null },
    { id: 'ten_tasks', name: '小有所成', description: '创建10个任务', icon: '🌿', unlocked: false, unlockedAt: null },
    { id: 'hundred_tasks', name: '任务达人', description: '创建100个任务', icon: '🌳', unlocked: false, unlockedAt: null },
    { id: 'first_complete', name: '初战告捷', description: '完成第一个任务', icon: '🎯', unlocked: false, unlockedAt: null },
    { id: 'ten_complete', name: '十全十美', description: '完成10个任务', icon: '🏆', unlocked: false, unlockedAt: null },
    { id: 'week_streak', name: '坚持不懈', description: '连续7天完成任务', icon: '🔥', unlocked: false, unlockedAt: null },
    { id: 'month_streak', name: '一周奇迹', description: '连续30天完成任务', icon: '⚡', unlocked: false, unlockedAt: null },
    { id: 'pomodoro_master', name: '番茄爱好者', description: '完成10个番茄钟', icon: '🍅', unlocked: false, unlockedAt: null }
  ])
  const taskStats = ref({
    totalTasksCreated: 0,
    totalTasksCompleted: 0,
    totalPomodoros: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastCompletionDate: null
  })
  const reminders = ref([])
  const statusFilter = ref('all')

  const filteredTasks = computed(() => {
    let result = [...tasks.value]

    if (currentBoard.value !== 'all') {
      result = result.filter(t => t.category === currentBoard.value)
    }

    if (statusFilter.value === 'active') {
      result = result.filter(t => !t.completed)
    } else if (statusFilter.value === 'completed') {
      result = result.filter(t => t.completed)
    }

    if (searchQuery.value) {
      const query = searchQuery.value.toLowerCase()
      result = result.filter(t =>
        t.title.toLowerCase().includes(query) ||
        (t.description && t.description.toLowerCase().includes(query))
      )
    }

    return result.sort((a, b) => b.createdAt - a.createdAt)
  })

  const stats = computed(() => {
    const today = new Date().toISOString().split('T')[0]
    return {
      total: tasks.value.length,
      completed: tasks.value.filter(t => t.completed).length,
      active: tasks.value.filter(t => !t.completed).length,
      overdue: tasks.value.filter(t => t.dueDate && t.dueDate < today && !t.completed).length
    }
  })

  function addTask(taskData) {
    const task = {
      id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title: taskData.title,
      description: taskData.description || '',
      category: taskData.category || currentBoard.value,
      priority: taskData.priority || 'medium',
      dueDate: taskData.dueDate || null,
      completed: false,
      subtasks: [],
      createdAt: Date.now(),
      completedAt: null,
      estimatedTime: taskData.estimatedTime || null,
      actualTime: 0,
      repeat: taskData.repeat || null,
      tags: []
    }
    tasks.value.unshift(task)
    taskStats.value.totalTasksCreated++
    checkAchievements('task_created')
    saveToStorage()
    return task
  }

  function toggleTask(taskId) {
    const task = tasks.value.find(t => t.id === taskId)
    if (task) {
      task.completed = !task.completed
      task.completedAt = task.completed ? Date.now() : null

      if (task.completed) {
        taskStats.value.totalTasksCompleted++
        updateStreak()
        checkAchievements('task_completed')
      }
      saveToStorage()
    }
  }

  function deleteTask(taskId) {
    const index = tasks.value.findIndex(t => t.id === taskId)
    if (index !== -1) {
      const task = tasks.value[index]
      if (task.parentId) {
        const parent = tasks.value.find(t => t.id === task.parentId)
        if (parent) {
          parent.subtasks = parent.subtasks.filter(id => id !== taskId)
        }
      }
      task.subtasks?.forEach(subId => deleteTask(subId))
      tasks.value.splice(index, 1)
      saveToStorage()
    }
  }

  function updateTask(taskId, updates) {
    const task = tasks.value.find(t => t.id === taskId)
    if (task) {
      Object.assign(task, updates)
      saveToStorage()
    }
  }

  function updateStreak() {
    const today = new Date().toDateString()
    const lastDate = taskStats.value.lastCompletionDate

    if (lastDate) {
      const last = new Date(lastDate).toDateString()
      const yesterday = new Date(Date.now() - 86400000).toDateString()

      if (last === yesterday) {
        taskStats.value.currentStreak++
      } else if (last !== today) {
        taskStats.value.currentStreak = 1
      }
    } else {
      taskStats.value.currentStreak = 1
    }

    taskStats.value.lastCompletionDate = today
    taskStats.value.longestStreak = Math.max(taskStats.value.longestStreak, taskStats.value.currentStreak)
  }

  function checkAchievements(action) {
    const stats = taskStats.value
    achievements.value.forEach(achievement => {
      if (achievement.unlocked) return

      let unlocked = false
      switch (achievement.id) {
        case 'first_task':
          unlocked = tasks.value.length >= 1
          break
        case 'ten_tasks':
          unlocked = stats.totalTasksCreated >= 10
          break
        case 'hundred_tasks':
          unlocked = stats.totalTasksCreated >= 100
          break
        case 'first_complete':
          unlocked = stats.totalTasksCompleted >= 1
          break
        case 'ten_complete':
          unlocked = stats.totalTasksCompleted >= 10
          break
        case 'week_streak':
          unlocked = stats.currentStreak >= 7
          break
        case 'month_streak':
          unlocked = stats.currentStreak >= 30
          break
        case 'pomodoro_master':
          unlocked = stats.totalPomodoros >= 10
          break
      }

      if (unlocked) {
        achievement.unlocked = true
        achievement.unlockedAt = Date.now()
      }
    })
  }

  function addPomodoro() {
    taskStats.value.totalPomodoros++
    checkAchievements('pomodoro')
    saveToStorage()
  }

  function setCurrentBoard(boardId) {
    currentBoard.value = boardId
    saveToStorage()
  }

  function setStatusFilter(filter) {
    statusFilter.value = filter
    saveToStorage()
  }

  function setSearchQuery(query) {
    searchQuery.value = query
  }

  function setReminder(taskId, reminderTime) {
    const task = tasks.value.find(t => t.id === taskId)
    if (task) {
      task.reminder = reminderTime
      const existingIndex = reminders.value.findIndex(r => r.taskId === taskId)
      if (existingIndex !== -1) {
        reminders.value[existingIndex].time = reminderTime
      } else {
        reminders.value.push({
          id: `reminder-${Date.now()}`,
          taskId: taskId,
          time: reminderTime,
          notified: false
        })
      }
      saveToStorage()
    }
  }

  function removeReminder(taskId) {
    const task = tasks.value.find(t => t.id === taskId)
    if (task) {
      task.reminder = null
    }
    reminders.value = reminders.value.filter(r => r.taskId !== taskId)
    saveToStorage()
  }

  function checkReminders() {
    const now = Date.now()
    console.log('checkReminders called, now:', now, 'reminders:', reminders.value)

    for (const reminder of reminders.value) {
      if (reminder.notified) {
        console.log('跳过已提醒:', reminder)
        continue
      }

      const task = tasks.value.find(t => t.id === reminder.taskId)
      if (!task || task.completed) {
        console.log('跳过无任务或已完成:', reminder.taskId)
        continue
      }

      const reminderTime = new Date(reminder.time).getTime()
      console.log('比较时间:', { now, reminderTime, diff: now - reminderTime, inRange: now >= reminderTime && now < reminderTime + 60000 })

      if (now >= reminderTime && now < reminderTime + 60000) {
        reminder.notified = true
        saveToStorage()
        console.log('返回提醒:', { task, reminder })
        return { task, reminder }
      }
    }
    return null
  }

  function toggleTheme() {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
    document.body.dataset.theme = theme.value
    saveToStorage()
  }

  function toggleSound() {
    soundEnabled.value = !soundEnabled.value
    saveToStorage()
    return soundEnabled.value
  }

  function addBoard(board) {
    boards.value.push({
      id: `board-${Date.now()}`,
      name: board.name,
      icon: board.icon || '📋',
      color: board.color || '#6366f1'
    })
    saveToStorage()
  }

  function saveToStorage() {
    const data = {
      tasks: tasks.value,
      boards: boards.value,
      currentBoard: currentBoard.value,
      tags: tags.value,
      theme: theme.value,
      achievements: achievements.value,
      taskStats: taskStats.value,
      reminders: reminders.value,
      statusFilter: statusFilter.value,
      soundEnabled: soundEnabled.value
    }
    localStorage.setItem('taskflow-pro', JSON.stringify(data))
  }

  function loadFromStorage() {
    const saved = localStorage.getItem('taskflow-pro')
    if (saved) {
      const data = JSON.parse(saved)
      tasks.value = data.tasks || []
      boards.value = data.boards?.length > 0 ? data.boards : boards.value
      currentBoard.value = data.currentBoard || 'all'
      tags.value = data.tags || []
      theme.value = data.theme || 'light'
      achievements.value = data.achievements || achievements.value
      taskStats.value = data.taskStats || taskStats.value
      reminders.value = data.reminders || []
      statusFilter.value = data.statusFilter || 'all'
      soundEnabled.value = data.soundEnabled ?? true
      document.body.dataset.theme = theme.value
    }
  }

  loadFromStorage()

  return {
    tasks,
    boards,
    currentBoard,
    searchQuery,
    theme,
    soundEnabled,
    tags,
    achievements,
    taskStats,
    reminders,
    filteredTasks,
    stats,
    addTask,
    toggleTask,
    deleteTask,
    updateTask,
    addPomodoro,
    setCurrentBoard,
    setStatusFilter,
    setSearchQuery,
    setReminder,
    removeReminder,
    checkReminders,
    toggleTheme,
    toggleSound,
    addBoard,
    saveToStorage,
    loadFromStorage,
    statusFilter
  }
})
