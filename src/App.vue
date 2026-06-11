<template>
  <div class="app-container">
    <header class="header">
      <div class="header-left">
        <h1 class="logo">TaskFlow Pro</h1>
      </div>

      <div class="header-center">
        <div class="search-container">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            class="search-input"
            placeholder="搜索任务..."
            v-model="searchQuery"
            @input="handleSearch"
          >
        </div>
      </div>

      <div class="header-right">
        <button class="header-btn" @click="toggleSound" :title="soundEnabled ? '声音开启' : '声音关闭'">
          {{ soundEnabled ? '🔊' : '🔇' }}
        </button>
        <button class="header-btn" @click="testSound" title="测试声音">🔔</button>
        <button class="header-btn" @click="showAchievements = true" title="成就">🏆</button>
        <button class="header-btn" @click="toggleTheme" title="深色模式">
          {{ theme === 'dark' ? '☀️' : '🌙' }}
        </button>
      </div>
    </header>

    <aside class="sidebar" @click="handleSidebarClick">
      <div class="sidebar-section">
        <div class="sidebar-title">我的清单</div>
        <div class="board-grid">
          <div
            class="board-card"
            :class="{ active: currentBoard === 'all' }"
            data-board="all"
          >
            <div class="board-card-icon">📋</div>
            <div class="board-card-name">全部任务</div>
            <div class="nav-item-badge">{{ activeTasksCount }}</div>
          </div>
          <div
            v-for="board in boards"
            :key="board.id"
            class="board-card"
            :class="{ active: currentBoard === board.id }"
            :data-board="board.id"
          >
            <div class="board-card-icon">{{ board.icon }}</div>
            <div class="board-card-name">{{ board.name }}</div>
            <div class="nav-item-badge">{{ getBoardTaskCount(board.id) }}</div>
          </div>
        </div>
        <button class="add-board-btn" @click="showAddBoard = true">➕ 新建清单</button>
      </div>
    </aside>

    <main class="main-content">
      <div class="stats-grid">
        <div
          class="stat-card clickable"
          :class="{ active: statusFilter === 'all' }"
          @click="setStatusFilter('all')"
        >
          <div class="stat-icon primary">📋</div>
          <div class="stat-info">
            <h3>{{ stats.total }}</h3>
            <p>总任务数</p>
          </div>
        </div>
        <div
          class="stat-card clickable"
          :class="{ active: statusFilter === 'completed' }"
          @click="setStatusFilter('completed')"
        >
          <div class="stat-icon success">✅</div>
          <div class="stat-info">
            <h3>{{ stats.completed }}</h3>
            <p>已完成</p>
          </div>
        </div>
        <div
          class="stat-card clickable"
          :class="{ active: statusFilter === 'active' }"
          @click="setStatusFilter('active')"
        >
          <div class="stat-icon warning">⏳</div>
          <div class="stat-info">
            <h3>{{ stats.active }}</h3>
            <p>进行中</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon danger">⚠️</div>
          <div class="stat-info">
            <h3>{{ stats.overdue }}</h3>
            <p>已逾期</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon info">🔥</div>
          <div class="stat-info">
            <h3>{{ taskStats.currentStreak }}</h3>
            <p>连续天数</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon purple">🍅</div>
          <div class="stat-info">
            <h3>{{ taskStats.totalPomodoros }}</h3>
            <p>番茄钟</p>
          </div>
        </div>
      </div>

      <div class="input-section">
        <div class="input-row">
          <input
            type="text"
            class="task-input"
            placeholder="输入新任务，按 Enter 添加..."
            v-model="newTaskTitle"
            @keyup.enter="addTask"
          >
          <button class="btn btn-primary" @click="addTask">添加任务</button>
        </div>
        <div class="input-options">
          <select class="input-select" v-model="newTaskCategory">
            <option v-for="board in boards" :key="board.id" :value="board.id">
              {{ board.icon }} {{ board.name }}
            </option>
          </select>
          <select class="input-select" v-model="newTaskPriority">
            <option value="high">🔴 高优先级</option>
            <option value="medium">🟡 中优先级</option>
            <option value="low">🟢 低优先级</option>
          </select>
          <input type="date" class="input-date" v-model="newTaskDueDate">
          <input type="datetime-local" class="input-date" v-model="newTaskReminder" title="提醒时间">
        </div>
      </div>

      <div class="task-list">
        <div v-if="filteredTasks.length === 0" class="empty-state">
          <div class="empty-state-icon">📝</div>
          <h3>暂无任务</h3>
          <p>添加一个新任务开始吧！</p>
        </div>

        <div
          v-for="task in filteredTasks"
          :key="task.id"
          class="task-card"
          :class="{ completed: task.completed }"
        >
          <input
            type="checkbox"
            class="task-checkbox"
            :checked="task.completed"
            @change="toggleTask(task.id)"
          >
          <div class="task-content">
            <h3 class="task-title" v-html="highlightKeyword(task.title)"></h3>
            <p class="task-description" v-if="task.description" v-html="highlightKeyword(task.description)"></p>
            <div class="task-meta">
              <span class="task-tag">{{ getBoardIcon(task.category) }}</span>
              <span class="priority-tag" :class="task.priority">
                {{ getPriorityLabel(task.priority) }}
              </span>
              <span v-if="task.dueDate" class="due-date-tag" :class="getDateClass(task.dueDate)">
                📅 {{ formatDate(task.dueDate) }}
              </span>
              <span v-if="task.estimatedTime" class="estimated-time-tag">
                ⏱️ {{ task.estimatedTime }}分钟
              </span>
              <span v-if="task.repeat" class="repeat-tag">
                🔄 {{ getRepeatLabel(task.repeat) }}
              </span>
              <span v-if="task.reminder" class="reminder-tag" :title="task.reminder">
                🔔 {{ formatReminder(task.reminder) }}
              </span>
            </div>
          </div>
          <div class="task-actions">
            <button class="action-btn edit" @click="editTask(task)" title="编辑">✏️</button>
            <button class="action-btn delete" @click="deleteTask(task.id)" title="删除">🗑️</button>
          </div>
        </div>
      </div>
    </main>

    <div class="modal-overlay" :class="{ show: showEditModal }" @click.self="closeEditModal">
      <div class="modal">
        <div class="modal-header">
          <h2>✏️ 编辑任务</h2>
          <button class="modal-close" @click="closeEditModal">×</button>
        </div>
        <div class="modal-body">
          <input type="text" class="modal-input" v-model="editingTask.title" placeholder="任务标题">
          <textarea class="modal-input" v-model="editingTask.description" placeholder="任务描述" rows="3"></textarea>
          <select class="modal-select" v-model="editingTask.category">
            <option v-for="board in boards" :key="board.id" :value="board.id">
              {{ board.icon }} {{ board.name }}
            </option>
          </select>
          <select class="modal-select" v-model="editingTask.priority">
            <option value="high">🔴 高优先级</option>
            <option value="medium">🟡 中优先级</option>
            <option value="low">🟢 低优先级</option>
          </select>
          <input type="date" class="modal-input" v-model="editingTask.dueDate">
          <div class="reminder-row">
            <input type="datetime-local" class="modal-input" v-model="editingTask.reminder" title="提醒时间">
            <button v-if="editingTask.reminder" class="modal-btn modal-btn-danger" @click="clearReminder">清除提醒</button>
          </div>
          <button class="modal-btn modal-btn-primary" @click="saveTask">保存修改</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" :class="{ show: showAddBoard }" @click.self="showAddBoard = false">
      <div class="modal">
        <div class="modal-header">
          <h2>➕ 新建清单</h2>
          <button class="modal-close" @click="showAddBoard = false">×</button>
        </div>
        <div class="modal-body">
          <input type="text" class="modal-input" v-model="newBoardName" placeholder="清单名称">
          <input type="text" class="modal-input" v-model="newBoardIcon" placeholder="图标 (如: 📁)">
          <button class="modal-btn modal-btn-primary" @click="addBoard">创建清单</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" :class="{ show: showAchievements }" @click.self="showAchievements = false">
      <div class="modal" style="max-width: 700px;">
        <div class="modal-header">
          <h2>🏆 成就系统</h2>
          <button class="modal-close" @click="showAchievements = false">×</button>
        </div>
        <div class="modal-body">
          <div class="achievements-grid">
            <div
              v-for="achievement in achievements"
              :key="achievement.id"
              class="achievement-card"
              :class="{ unlocked: achievement.unlocked, locked: !achievement.unlocked }"
            >
              <div class="achievement-icon">{{ achievement.icon }}</div>
              <div class="achievement-name">{{ achievement.name }}</div>
              <div class="achievement-desc">{{ achievement.description }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="toast-container">
      <div v-for="toast in toasts" :key="toast.id" class="toast" :class="toast.type">
        {{ toast.message }}
      </div>
    </div>

    <canvas ref="confettiCanvas" class="confetti" v-if="showConfetti"></canvas>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useTaskStore } from './stores/taskStore'

const store = useTaskStore()
window.store = store

const searchQuery = ref('')
const newTaskTitle = ref('')
const newTaskCategory = ref('work')
const newTaskPriority = ref('medium')
const newTaskDueDate = ref('')
const newTaskReminder = ref('')
const showEditModal = ref(false)
const showAddBoard = ref(false)
const showAchievements = ref(false)
const editingTask = ref({})
const newBoardName = ref('')
const newBoardIcon = ref('')
const toasts = ref([])
const showConfetti = ref(false)
const confettiCanvas = ref(null)
const reminderCheckInterval = ref(null)
let currentAudio = null

const currentBoard = computed(() => store.currentBoard)
const boards = computed(() => store.boards)
const filteredTasks = computed(() => store.filteredTasks)
const stats = computed(() => store.stats)
const theme = computed(() => store.theme)
const soundEnabled = computed(() => store.soundEnabled)
const achievements = computed(() => store.achievements)
const taskStats = computed(() => store.taskStats)
const statusFilter = computed(() => store.statusFilter)

const activeTasksCount = computed(() => {
  return store.tasks.filter(t => !t.completed).length
})

function getBoardTaskCount(boardId) {
  return store.tasks.filter(t => t.category === boardId && !t.completed).length
}

function getBoardIcon(boardId) {
  const board = boards.value.find(b => b.id === boardId)
  return board ? board.icon : '📋'
}

function getPriorityLabel(priority) {
  const labels = { high: '高', medium: '中', low: '低' }
  return labels[priority] || '中'
}

function getRepeatLabel(repeat) {
  const labels = { daily: '每天', weekly: '每周', monthly: '每月' }
  return labels[repeat] || repeat
}

function getDateClass(dateStr) {
  const today = new Date().toISOString().split('T')[0]
  const dueDate = new Date(dateStr)
  const todayDate = new Date(today)

  if (dateStr < today) return 'overdue'
  if (dateStr === today) return 'today'

  const diff = (dueDate - todayDate) / (1000 * 60 * 60 * 24)
  if (diff <= 3) return 'soon'

  return ''
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

function formatReminder(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const now = new Date()
  const diff = date - now

  if (diff < 0) return '已过期'
  if (diff < 60000) return '即将提醒'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟后`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时后`

  return `${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
}

function escapeHtml(text) {
  if (!text) return ''
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

function highlightKeyword(text) {
  if (!searchQuery.value || !text) return escapeHtml(text)

  const keyword = searchQuery.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regex = new RegExp(`(${keyword})`, 'gi')
  return escapeHtml(text).replace(regex, '<mark class="search-highlight">$1</mark>')
}

function handleSearch() {
  store.setSearchQuery(searchQuery.value)
}

function handleSidebarClick(e) {
  const card = e.target.closest('.board-card')
  if (card && card.dataset.board) {
    store.setCurrentBoard(card.dataset.board)
  }
}

function setStatusFilter(filter) {
  store.setStatusFilter(filter)
}

function addTask() {
  if (!newTaskTitle.value.trim()) {
    newTaskTitle.value.classList?.add('shake')
    setTimeout(() => newTaskTitle.value?.classList?.remove('shake'), 300)
    return
  }

  const task = store.addTask({
    title: newTaskTitle.value.trim(),
    category: newTaskCategory.value,
    priority: newTaskPriority.value,
    dueDate: newTaskDueDate.value || null
  })

  if (newTaskReminder.value) {
    store.setReminder(task.id, newTaskReminder.value)
  }

  newTaskTitle.value = ''
  newTaskDueDate.value = ''
  newTaskReminder.value = ''
  showToast('任务添加成功', 'success')
}

function toggleTask(taskId) {
  store.toggleTask(taskId)
}

function deleteTask(taskId) {
  store.deleteTask(taskId)
  showToast('任务已删除', 'success')
}

function editTask(task) {
  editingTask.value = { ...task }
  showEditModal.value = true
}

function closeEditModal() {
  showEditModal.value = false
  editingTask.value = {}
}

function saveTask() {
  if (!editingTask.value.title?.trim()) {
    showToast('请输入任务标题', 'warning')
    return
  }

  store.updateTask(editingTask.value.id, {
    title: editingTask.value.title,
    description: editingTask.value.description,
    category: editingTask.value.category,
    priority: editingTask.value.priority,
    dueDate: editingTask.value.dueDate
  })

  if (editingTask.value.reminder) {
    store.setReminder(editingTask.value.id, editingTask.value.reminder)
  } else {
    store.removeReminder(editingTask.value.id)
  }

  closeEditModal()
  showToast('任务已更新', 'success')
}

function clearReminder() {
  editingTask.value.reminder = null
}

function addBoard() {
  if (!newBoardName.value.trim()) {
    showToast('请输入清单名称', 'warning')
    return
  }

  store.addBoard({
    name: newBoardName.value.trim(),
    icon: newBoardIcon.value.trim() || '📋'
  })

  newBoardName.value = ''
  newBoardIcon.value = ''
  showAddBoard.value = false
  showToast('清单创建成功', 'success')
}

function toggleTheme() {
  store.toggleTheme()
}

function toggleSound() {
  const enabled = store.toggleSound()
  if (!enabled && currentAudio) {
    currentAudio.pause()
    currentAudio = null
  }
  showToast(enabled ? '声音已开启' : '声音已关闭', 'success')
}

function showToast(message, type = 'success') {
  const id = Date.now()
  toasts.value.push({ id, message, type })
  setTimeout(() => {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }, 3000)
}

function drawConfetti() {
  if (!confettiCanvas.value) return

  const ctx = confettiCanvas.value.getContext('2d')
  confettiCanvas.value.width = window.innerWidth
  confettiCanvas.value.height = window.innerHeight

  const particles = []
  const colors = ['#f94144', '#f3722c', '#f8961e', '#f9c74f', '#90be6d', '#43aa8b', '#577590']

  for (let i = 0; i < 150; i++) {
    particles.push({
      x: Math.random() * confettiCanvas.value.width,
      y: Math.random() * confettiCanvas.value.height - confettiCanvas.value.height,
      vx: (Math.random() - 0.5) * 4,
      vy: Math.random() * 3 + 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 8 + 4,
      rotation: Math.random() * 360
    })
  }

  let animationId
  function animate() {
    ctx.clearRect(0, 0, confettiCanvas.value.width, confettiCanvas.value.height)

    particles.forEach(p => {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rotation * Math.PI / 180)
      ctx.fillStyle = p.color
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size)
      ctx.restore()

      p.x += p.vx
      p.y += p.vy
      p.rotation += 5
    })

    if (particles.some(p => p.y < confettiCanvas.value.height)) {
      animationId = requestAnimationFrame(animate)
    } else {
      showConfetti.value = false
    }
  }

  animate()
  setTimeout(() => {
    if (animationId) cancelAnimationFrame(animationId)
    showConfetti.value = false
  }, 5000)
}

watch(() => store.taskStats.totalTasksCompleted, (newVal, oldVal) => {
  if (newVal > oldVal) {
    showConfetti.value = true
    nextTick(() => drawConfetti())
  }
})

function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission()
  }
}

function playReminderSound() {
  if (!soundEnabled.value) return

  if (currentAudio) {
    currentAudio.pause()
    currentAudio = null
  }

  currentAudio = new Audio('/汪苏泷 - 乌梅子酱 (Live).mp3')
  currentAudio.volume = 0.5
  currentAudio.play().catch(err => {
    console.warn('音频播放失败:', err)
    alert('🔔 提醒时间到了！')
  })
}

function testSound() {
  playReminderSound()
  showToast('🔔 测试声音', 'success')
}

function showReminderNotification(task) {
  playReminderSound()

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('🔔 任务提醒', {
      body: task.title,
      icon: '📋'
    })
  }
  showToast(`提醒：${task.title}`, 'warning')
}

function checkReminders() {
  const reminder = store.checkReminders()
  console.log('检查提醒:', reminder)
  if (reminder) {
    showReminderNotification(reminder.task)
  }
}

requestNotificationPermission()
reminderCheckInterval.value = setInterval(checkReminders, 30000)

function testReminder() {
  const firstTaskWithReminder = store.tasks.find(t => t.reminder && !t.completed)
  if (firstTaskWithReminder) {
    store.removeReminder(firstTaskWithReminder.id)
    const testTime = new Date(Date.now() + 60000).toISOString().slice(0, 16)
    store.setReminder(firstTaskWithReminder.id, testTime)
    showToast(`测试提醒已设置为1分钟后`, 'success')
  } else {
    showToast('请先创建一个带提醒的任务', 'warning')
  }
}

window.testReminder = testReminder

console.log('💡 输入 testReminder() 可以测试提醒功能')
</script>

<style scoped>
.shake {
  animation: shake 0.3s ease;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}
</style>
