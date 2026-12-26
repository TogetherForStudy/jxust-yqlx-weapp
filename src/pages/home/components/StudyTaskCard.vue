<template>
  <!-- 学习清单卡片 -->
  <view class="px-4">
    <view class="flex items-center gap-1.5 mb-2">
      <text class="shrink-0 text-fg font-medium">学习清单</text>
      <template v-if="authStore.isLoggedIn && stats.total_count > 0">
        <view
          class="flex shrink-0 items-center gap-1 text-xs text-fg-muted tabular-nums"
          role="progressbar"
          aria-label="任务完成进度"
          :aria-valuenow="stats.completed_count"
          :aria-valuemax="stats.total_count"
        >
          <view class="w-4 h-4 rounded-full p-0.5 box-border" :style="progressStyle" aria-hidden="true">
            <view class="rounded-full bg-page w-full h-full"></view>
          </view>
          <text v-if="stats.total_count < 100">{{ stats.completed_count }}/{{ stats.total_count }}</text>
        </view>
        <view class="relative ml-auto -my-1 grid grid-cols-2 text-xs tabular-nums whitespace-nowrap" role="tablist" aria-label="任务状态">
          <view
            class="flex h-9 items-center justify-center px-1.5 transition-colors"
            :class="activeTab === 'pending' ? 'font-medium text-fg' : 'text-fg-muted'"
            role="tab"
            :aria-selected="activeTab === 'pending'"
            @tap="switchToPendingTab"
          >
            未完成 {{ stats.pending_count }}
          </view>
          <view
            class="flex h-9 items-center justify-center px-1.5 transition-colors"
            :class="activeTab === 'completed' ? 'font-medium text-fg' : 'text-fg-muted'"
            role="tab"
            :aria-selected="activeTab === 'completed'"
            @tap="switchToCompletedTab"
          >
            已完成 {{ stats.completed_count }}
          </view>
          <view
            class="absolute bottom-1 left-0 w-1/2 flex justify-center pointer-events-none transition-transform duration-200"
            :style="{ transform: activeTab === 'completed' ? 'translateX(100%)' : 'translateX(0)' }"
            aria-hidden="true"
          >
            <view class="h-0.5 w-4 rounded-full bg-success"></view>
          </view>
        </view>
        <view class="flex shrink-0 items-center gap-0.5 pl-1 py-1 text-sm text-brand active:opacity-60" role="button" @tap="showAddModal = true">
          <text class="i-lucide-plus w-4 h-4"></text>
          <text>添加</text>
        </view>
      </template>
    </view>

    <!-- 学习任务内容 -->
    <view class="bg-surface rounded-xl shadow-sm">
      <!-- 加载状态 -->
      <view v-if="isLoading" class="flex items-center justify-center py-8">
        <text class="text-fg-muted text-sm">加载中...</text>
      </view>

      <!-- 未登录状态 -->
      <view v-else-if="!authStore.isLoggedIn" class="flex flex-col items-center justify-center py-8">
        <view class="i-lucide-clipboard-list text-2xl text-fg-subtle mb-2"></view>
        <text class="text-fg-muted text-sm">化繁为简 · 分而治之</text>
      </view>

      <!-- 加载失败状态 -->
      <view
        v-else-if="loadFailed && stats.total_count === 0"
        class="flex flex-col items-center justify-center py-8"
      >
        <view class="i-lucide-alert-circle text-2xl text-danger mb-2"></view>
        <text class="text-fg-muted text-sm mb-3">学习清单加载失败</text>
        <view
          @tap="loadData"
          class="px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium active:opacity-80"
        >
          重新加载
        </view>
      </view>

      <!-- 空状态 -->
      <view v-else-if="stats.total_count === 0"
        class="flex flex-col items-center justify-center py-8">
        <view class="i-lucide-clipboard text-2xl text-fg-subtle mb-2"></view>
        <text class="text-fg-muted text-sm mb-4">化繁为简 · 分而治之</text>
        <!-- 空状态时显示在提示下方 -->
        <view v-if="authStore.isLoggedIn" @tap="showAddModal = true"
          class="bg-success text-white px-3 py-1.5 rounded-lg text-sm flex items-center active:opacity-90">
          <text class="i-lucide-plus w-4 h-4 mr-1"></text>
          添加任务
        </view>
      </view>

      <view v-else class="px-3">
        <scroll-view
          :key="activeTab"
          :scroll-y="true"
          :enhanced="true"
          :show-scrollbar="false"
          class="max-h-80 study-task-list"
          :lower-threshold="100"
          @scrolltolower="loadMoreTasks"
        >
          <view v-if="activeTab === 'completed' && !completedLoaded && stats.completed_count > 0" class="text-center py-8 text-sm">
            <text v-if="isLoadingMoreCompleted" class="text-fg-muted">加载中...</text>
            <text v-else class="text-brand" @tap="switchToCompletedTab">加载失败，点击重试</text>
          </view>
          <view v-else-if="!taskViews.length" class="py-7 text-center text-sm text-fg-muted">
            {{ activeTab === 'pending' ? '暂无未完成任务' : '还没有完成的任务' }}
          </view>
          <view v-else class="py-1">
            <view
              v-for="(task, index) in taskViews"
              :key="task.id"
              class="flex items-center active:bg-page"
              @tap="showEditTaskModal(task)"
            >
              <view
                class="flex w-10 min-h-11 shrink-0 items-center justify-center self-stretch -ml-1.5"
                role="checkbox"
                :aria-checked="task.checked"
                :aria-label="task.title"
                @tap.stop="toggleTaskStatus(task)"
              >
                <view
                  class="w-5 h-5 box-border rounded-md flex items-center justify-center border-2 transition-colors"
                  :class="[task.checked ? 'bg-success border-success' : task.priorityColorClass, { 'study-check': updatingIds.has(task.id) }]"
                >
                  <text v-if="task.checked" class="i-lucide-check w-3.5 h-3.5 text-white"></text>
                </view>
              </view>
              <view class="flex-1 min-w-0 flex items-center gap-2 py-3 pr-1" :class="{ 'border-t border-line': index > 0 }">
                <view class="flex-1 min-w-0">
                  <text class="text-base leading-snug line-clamp-2 break-all" :class="task.checked ? 'text-fg-muted' : 'text-fg'">
                    {{ task.title }}
                  </text>
                  <text
                    v-if="task.description"
                    class="text-sm block truncate mt-0.5"
                    :class="task.checked ? 'text-fg-subtle' : 'text-fg-muted'"
                  >{{ task.description }}</text>
                </view>
                <text v-if="task.timeLabel" class="text-xs shrink-0 tabular-nums" :class="task.timeClass">{{ task.timeLabel }}</text>
              </view>
            </view>
            <view v-if="loadingMore || hasMore" class="py-2 text-center text-xs text-fg-muted" @tap="loadMoreTasks">
              {{ loadingMore ? '加载中...' : '加载更多' }}
            </view>
          </view>
        </scroll-view>
      </view>
    </view>

    <!-- 添加学习任务弹窗 -->
    <AppModal v-if="showAddModal" title="添加学习任务" @close="hideAddModal">
      <template #default>
        <scroll-view :scroll-y="true" style="max-height: 60vh;">
          <view class="p-4 space-y-4">
            <!-- 标题 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">任务标题 *</text>
              <input v-model="newTask.title" placeholder="请输入学习任务标题"
                class="border-solid border-[1px] border-line rounded-lg px-3 h-10 text-sm box-border" />
            </view>

            <!-- 描述 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">任务描述（可选）</text>
              <textarea v-model="newTask.description" placeholder="添加一些描述信息"
                class="border-solid border-[1px] border-line rounded-lg p-2 text-sm box-border w-full" maxlength="500" />
              <text class="text-xs text-fg-subtle">{{ newTask.description.length }}/500</text>
            </view>

            <!-- 截止日期 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">截止时间</text>
              <view class="grid grid-cols-2 gap-2 text-sm whitespace-nowrap">
                <picker mode="date" :value="newTask.due_date" @change="onDateChange">
                  <view class="flex items-center justify-between border border-line rounded-lg p-3">
                    <text :class="newTask.due_date ? 'text-fg' : 'text-fg-subtle'">
                      {{ newTask.due_date || "日期" }}
                    </text>
                    <text class="i-lucide-calendar w-4 h-4 text-fg-subtle"></text>
                  </view>
                </picker>
                <picker mode="time" :value="newTask.due_time" @change="onTimeChange">
                  <view class="flex items-center justify-between border border-line rounded-lg p-3">
                    <text :class="newTask.due_time ? 'text-fg' : 'text-fg-subtle'">
                      {{ newTask.due_time || "时间" }}
                    </text>
                    <text class="i-lucide-clock w-4 h-4 text-fg-subtle"></text>
                  </view>
                </picker>
              </view>
            </view>

            <!-- 优先级 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">优先级</text>
              <view class="flex gap-2">
                <view v-for="priority in priorityOptions" :key="priority.value"
                  @tap="newTask.priority = priority.value"
                  class="flex-1 py-2.5 rounded-lg border flex items-center justify-center gap-1.5 text-sm font-medium" :class="newTask.priority === priority.value
                      ? priority.activeClass
                      : 'border-line text-fg-muted bg-surface'
                    ">
                  <view class="w-2 h-2 rounded-full" :class="priority.dotClass"></view>
                  <text>{{ priority.label }}</text>
                </view>
              </view>
            </view>
          </view>
        </scroll-view>
      </template>
      <template #footer>
        <view @tap="hideAddModal"
          class="flex-1 py-3 px-4 bg-surface-muted text-fg-muted rounded-lg text-center text-sm font-medium">
          取消
        </view>
        <view @tap="submitTask" :class="[
          'flex-1 py-3 px-4 rounded-lg text-center text-white text-sm font-medium',
          canSubmit ? 'bg-success' : 'bg-line',
        ]">
          {{ submitting ? "添加中..." : "添加" }}
        </view>
      </template>
    </AppModal>

    <!-- 编辑学习任务弹窗 -->
    <AppModal v-if="showEditModal && currentTask" title="编辑学习任务" @close="hideEditModal">
      <template #actions>
        <view class="w-10 h-10 flex items-center justify-center rounded-full active:bg-danger-soft" role="button" aria-label="删除" @tap="deleteTask">
          <text class="i-lucide-trash-2 w-5 h-5 text-danger"></text>
        </view>
      </template>
      <template #default>
        <scroll-view :scroll-y="true" style="max-height: 60vh;">
          <view class="p-4 space-y-4">
            <!-- 标题 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">任务标题 *</text>
              <input v-model="editTask.title" placeholder="请输入学习任务标题"
                class="border-solid border-[1px] border-line rounded-lg px-3 h-10 text-sm box-border" />
            </view>

            <!-- 描述 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">任务描述（可选）</text>
              <textarea v-model="editTask.description" placeholder="添加一些描述信息"
                class="border-solid border-[1px] border-line rounded-lg p-2 text-sm box-border w-full" maxlength="500" />
              <text class="text-xs text-fg-subtle">{{ editTask.description.length }}/500</text>
            </view>

            <!-- 截止日期 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">截止日期</text>
              <view class="grid grid-cols-2 gap-2 text-sm whitespace-nowrap">
                <picker mode="date" :value="editTask.due_date" @change="onEditDateChange">
                  <view class="flex items-center justify-between border border-line rounded-lg p-3">
                    <text :class="editTask.due_date ? 'text-fg' : 'text-fg-subtle'">
                      {{ editTask.due_date || "日期" }}
                    </text>
                    <text class="i-lucide-calendar w-4 h-4 text-fg-subtle"></text>
                  </view>
                </picker>
                <picker mode="time" :value="editTask.due_time" @change="onEditTimeChange">
                  <view class="flex items-center justify-between border border-line rounded-lg p-3">
                    <text :class="editTask.due_time ? 'text-fg' : 'text-fg-subtle'">
                      {{ editTask.due_time || "时间" }}
                    </text>
                    <text class="i-lucide-clock w-4 h-4 text-fg-subtle"></text>
                  </view>
                </picker>
              </view>
            </view>

            <!-- 优先级 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">优先级</text>
              <view class="flex gap-2">
                <view v-for="priority in priorityOptions" :key="priority.value"
                  @tap="editTask.priority = priority.value"
                  class="flex-1 py-2.5 rounded-lg border flex items-center justify-center gap-1.5 text-sm font-medium" :class="editTask.priority === priority.value
                      ? priority.activeClass
                      : 'border-line text-fg-muted bg-surface'
                    ">
                  <view class="w-2 h-2 rounded-full" :class="priority.dotClass"></view>
                  <text>{{ priority.label }}</text>
                </view>
              </view>
            </view>
          </view>
        </scroll-view>
      </template>
      <template #footer>
        <view @tap="hideEditModal"
          class="flex-1 py-3 px-4 bg-surface-muted text-fg-muted rounded-lg text-center text-sm font-medium">
          取消
        </view>
        <view @tap="updateTask" :class="[
          'flex-1 py-3 px-4 rounded-lg text-center text-white text-sm font-medium',
          canEditSubmit ? 'bg-success' : 'bg-line',
        ]">
          {{ submitting ? "更新中..." : "更新" }}
        </view>
      </template>
    </AppModal>
  </view>
</template>

<script setup>
import AppModal from "../../../components/AppModal.vue";
import { computed, ref, watch } from "vue";
import { useHomeSection } from "../../../composables/useHomeSection";
import { HOME_TASK_SIZE } from "../../../api/home";
import Taro from "@tarojs/taro";
import { showNativeModal } from "../../../utils/modal";
import { useAuthStore } from "../../../stores/auth";
import { useStudyTaskStore } from "../../../stores/study-tasks";
import { formatDateTime } from "../../../utils/time";

// 定义组件名称
defineOptions({
  name: "StudyTaskCard",
});

const emit = defineEmits(['modal-visibility-change']);
const authStore = useAuthStore();
const studyTaskStore = useStudyTaskStore();

// 响应式数据
const showAddModal = ref(false);
const showEditModal = ref(false);
const activeTab = ref('pending'); // 当前激活的tab: 'pending' 或 'completed'
const submitting = ref(false);
const currentTask = ref(null);
const updatingIds = ref(new Set());

watch(() => showAddModal.value || showEditModal.value, visible => emit('modal-visibility-change', visible));

// 待完成任务分页相关
const isLoadingMorePending = ref(false);
const hasMorePendingData = ref(true);

// 已完成任务分页相关
const completedCurrentPage = ref(1);
const completedPageSize = ref(10);
const isLoadingMoreCompleted = ref(false);
const hasMoreCompletedData = ref(true);
const completedLoaded = ref(false);

// 新增任务数据
const newTask = ref({
  title: "",
  description: "",
  due_date: "",
  due_time: "", // 临时存储时间部分，用于picker绑定
  priority: 2, // 默认中优先级
});

// 编辑任务数据
const editTask = ref({
  title: "",
  description: "",
  due_date: "",
  due_time: "", // 临时存储时间部分，用于picker绑定
  priority: 2,
  status: 1,
});

// 优先级选项
const priorityOptions = [
  {
    value: 1,
    label: "高",
    dotClass: "bg-danger",
    activeClass: "border-danger bg-danger-soft text-danger",
  },
  {
    value: 2,
    label: "中",
    dotClass: "bg-warning",
    activeClass: "border-warning bg-warning-soft text-warning",
  },
  {
    value: 3,
    label: "低",
    dotClass: "bg-success",
    activeClass: "border-success bg-success-soft text-success",
  },
];

// 计算属性
const now = ref(Date.now());
const { visible, loading: initializing, failed: loadFailed, reload: loadData } = useHomeSection(
  'tasks', studyTaskStore, applyTaskOverview, studyTaskStore.clearStudyTasks
);
const isLoading = computed(() => initializing.value || studyTaskStore.isLoading);
const pendingTasks = computed(() => studyTaskStore.sortedPendingTasks);
const completedTasks = computed(() => studyTaskStore.completedTasksList);
const stats = computed(() => studyTaskStore.stats);
const progressStyle = computed(() => {
  const { total_count, completed_count } = stats.value;
  const percent = total_count ? Math.min(100, completed_count / total_count * 100) : 0;
  return { background: `conic-gradient(var(--theme-success) ${percent}%, var(--theme-line) 0)` };
});
const loadingMore = computed(() => activeTab.value === 'pending' ? isLoadingMorePending.value : isLoadingMoreCompleted.value);
const hasMore = computed(() => activeTab.value === 'pending'
  ? hasMorePendingData.value && pendingTasks.value.length < stats.value.pending_count
  : hasMoreCompletedData.value && completedTasks.value.length < stats.value.completed_count);
const taskViews = computed(() => {
  const completed = activeTab.value === 'completed';
  const tasks = completed ? completedTasks.value : pendingTasks.value;
  return tasks.map(task => ({
    ...task,
    checked: updatingIds.value.has(task.id) ? !completed : completed,
    priorityColorClass: getPriorityColorClass(task.priority),
    ...(completed
      ? { timeLabel: formatCompletedTime(task.completed_at || task.updated_at), timeClass: 'text-fg-muted' }
      : getDeadlineBadge(task.due_date, now.value)),
  }));
});

watch([visible, activeTab, () => pendingTasks.value.some(task => task.due_date)], ([shown, tab, hasDeadline], previous, onCleanup) => {
  if (!shown || tab !== 'pending' || !hasDeadline) return;
  now.value = Date.now();
  const timer = setInterval(() => { now.value = Date.now(); }, 60000);
  onCleanup(() => clearInterval(timer));
});

const canSubmit = computed(() => {
  return newTask.value.title.trim() && !submitting.value;
});

const canEditSubmit = computed(() => {
  return editTask.value.title.trim() && !submitting.value;
});

// 处理后端返回的日期格式：2025-09-28T00:00:00+08:00
const parseDate = (dateStr) => {
  if (!dateStr) return null;
  return new Date(dateStr);
};

// 工具方法

const formatCompletedTime = (dateStr) => {
  // 如果没有完成时间，返回默认文本
  if (!dateStr) return "刚刚完成";

  const date = new Date(dateStr);
  // 检查日期是否有效
  if (isNaN(date.getTime())) return "刚刚完成";

  const today = new Date();
  const diffTime = today - date;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  // 防止负数天数的情况
  if (diffDays < 0) return "刚刚完成";
  if (diffDays === 0) return "今天完成";
  if (diffDays === 1) return "昨天完成";
  if (diffDays <= 7) return `${diffDays}天前完成`;
  return formatDateTime(date, 'yyyy-MM-dd HH:mm');
};

const getPriorityColorClass = (priority) => {
  if (priority === 1) return 'border-danger';
  if (priority === 3) return 'border-success';
  return 'border-fg-subtle';
};

const getDeadlineBadge = (dueDate, timestamp) => {
  const target = parseDate(dueDate);
  if (!target || isNaN(target.getTime())) return {};

  const hasTime = target.getHours() !== 0 || target.getMinutes() !== 0;
  const days = studyTaskStore.calculateDaysLeft(dueDate);
  const remaining = target.getTime() - timestamp;
  // 只有日期的任务在当天结束后才过期。
  if (days < 0 || (hasTime && remaining <= 0)) return { timeLabel: '已过期', timeClass: 'text-danger' };
  if (hasTime) {
    const hours = Math.ceil(remaining / 3600000);
    if (hours <= 1) return { timeLabel: '1小时内', timeClass: 'text-danger' };
    if (hours <= 6) return { timeLabel: `${hours}小时`, timeClass: 'text-warning' };
  }
  if (days > 3) return {};
  const day = ['今天', '明天', '后天', '3 天后'][days];
  return {
    timeLabel: hasTime ? `${day} ${formatDateTime(target, 'HH:mm')}` : day,
    timeClass: days === 0 ? 'text-warning' : 'text-fg-muted',
  };
};

// 显示编辑弹窗
const showEditTaskModal = (task) => {
  if (updatingIds.value.has(task.id) || !authStore.requireAuth()) return;

  currentTask.value = task;

  // 分离日期和时间
  const { dateStr, timeStr } = separateDateAndTime(task.due_date);

  editTask.value = {
    title: task.title,
    description: task.description || "",
    due_date: dateStr,
    due_time: timeStr,
    priority: task.priority,
    status: task.status,
  };
  showEditModal.value = true;
};

// 分离日期和时间
const separateDateAndTime = (dateTimeStr) => {
  if (!dateTimeStr) return { dateStr: "", timeStr: "" };

  const date = parseDate(dateTimeStr);
  if (!date || isNaN(date.getTime())) return { dateStr: "", timeStr: "" };

  // 格式化为picker需要的日期格式
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const dateStr = `${year}-${month}-${day}`;

  // 检查是否有具体时间（不是00:00）
  const hasTime = date.getHours() !== 0 || date.getMinutes() !== 0;
  const timeStr = hasTime
    ? `${String(date.getHours()).padStart(2, "0")}:${String(
      date.getMinutes()
    ).padStart(2, "0")}`
    : "";

  return { dateStr, timeStr };
};

// 合并日期和时间
const combineDateAndTime = (dateStr, timeStr) => {
  if (!dateStr) return "";

  if (timeStr) {
    return `${dateStr} ${timeStr}`;
  } else {
    return `${dateStr} 00:00`;
  }
};

// 隐藏添加弹窗
const hideAddModal = () => {
  showAddModal.value = false;
  resetNewTask();
};

// 隐藏编辑弹窗
const hideEditModal = () => {
  showEditModal.value = false;
  currentTask.value = null;
  resetEditTask();
};

// 重置新增表单
const resetNewTask = () => {
  newTask.value = {
    title: "",
    description: "",
    due_date: "",
    due_time: "",
    priority: 2,
  };
};

// 重置编辑表单
const resetEditTask = () => {
  editTask.value = {
    title: "",
    description: "",
    due_date: "",
    due_time: "",
    priority: 2,
    status: 1,
  };
};

// 日期选择处理
const onDateChange = (e) => {
  newTask.value.due_date = e.detail.value;
};

// 时间选择处理
const onTimeChange = (e) => {
  newTask.value.due_time = e.detail.value;
};

// 编辑日期选择处理
const onEditDateChange = (e) => {
  editTask.value.due_date = e.detail.value;
};

// 编辑时间选择处理
const onEditTimeChange = (e) => {
  editTask.value.due_time = e.detail.value;
};

// 提交新增任务
const submitTask = async () => {
  if (!canSubmit.value) return;

  submitting.value = true;
  try {
    // 准备提交数据
    const taskData = {
      title: newTask.value.title,
      description: newTask.value.description,
      priority: newTask.value.priority,
    };

    // 合并日期和时间到due_date字段
    if (newTask.value.due_date) {
      taskData.due_date = combineDateAndTime(
        newTask.value.due_date,
        newTask.value.due_time
      );
    }

    await studyTaskStore.createStudyTask(taskData);

    Taro.showToast({
      title: "添加成功",
      icon: "success",
    });

    hideAddModal();
  } catch (error) {

  } finally {
    submitting.value = false;
  }
};

// 更新任务
const updateTask = async () => {
  if (!canEditSubmit.value || !currentTask.value) return;

  submitting.value = true;
  try {
    // 准备更新数据
    const taskData = {
      title: editTask.value.title,
      description: editTask.value.description,
      priority: editTask.value.priority,
      status: editTask.value.status,
    };

    // 合并日期和时间到due_date字段
    if (editTask.value.due_date) {
      taskData.due_date = combineDateAndTime(
        editTask.value.due_date,
        editTask.value.due_time
      );
    }

    await studyTaskStore.updateStudyTask(currentTask.value.id, taskData);

    Taro.showToast({
      title: "更新成功",
      icon: "success",
    });

    hideEditModal();
  } catch (error) {

  } finally {
    submitting.value = false;
  }
};

// 删除任务
const deleteTask = async () => {
  if (!currentTask.value) return;

  const res = await showNativeModal({
    title: "删除任务",
    content: "确定要删除这个学习任务吗？",
    confirmText: "删除",
    destructive: true,
  });

  if (res.confirm) {
    try {
      await studyTaskStore.deleteStudyTask(currentTask.value.id);

      Taro.showToast({
        title: "删除成功",
        icon: "success",
      });

      hideEditModal();
    } catch (error) {

    }
  }
};

// 切换任务完成状态
const toggleTaskStatus = async (task) => {
  if (updatingIds.value.has(task.id)) return;
  const version = studyTaskStore.version;
  const updateData = { status: task.status === 1 ? 2 : 1 };
  if (updateData.status === 2) updateData.completed_at = new Date().toISOString();

  updatingIds.value.add(task.id);
  try {
    await studyTaskStore.updateStudyTask(task.id, updateData);
    if (version !== studyTaskStore.version) return;
    Taro.showToast({ title: '已更新', icon: 'success', duration: 1000 });
  } catch (error) {
    console.error('更新学习任务状态失败:', error);
  } finally {
    if (version === studyTaskStore.version) updatingIds.value.delete(task.id);
  }
};

// 首屏与统计同时更新，完成记录只在打开对应标签时读取。
function applyTaskOverview({ pending, stats }) {
  studyTaskStore.homeRevision++;
  studyTaskStore.pendingTasks = pending;
  studyTaskStore.pendingPage = 1;
  studyTaskStore.stats = stats;
  hasMorePendingData.value = pending.length === HOME_TASK_SIZE && pending.length < stats.pending_count;
  studyTaskStore.completedTasks = [];
  completedCurrentPage.value = 1;
  completedLoaded.value = false;
  hasMoreCompletedData.value = true;
  if (visible.value && activeTab.value === 'completed') loadMoreCompletedTasks();
}

const loadMorePendingTasks = async () => {
  if (isLoadingMorePending.value || !authStore.isLoggedIn || !hasMorePendingData.value) return;
  const version = studyTaskStore.version;
  const page = studyTaskStore.pendingPage + 1;
  isLoadingMorePending.value = true;
  try {
    const response = await studyTaskStore.fetchStudyTasks({
      page,
      size: HOME_TASK_SIZE,
      status: 1,
      append: true,
    });
    if (!response || version !== studyTaskStore.version) return;
    hasMorePendingData.value = response?.data?.length === HOME_TASK_SIZE &&
      pendingTasks.value.length < stats.value.pending_count;
  } catch (error) {
    console.error("加载更多待完成任务失败:", error);
  } finally {
    if (version === studyTaskStore.version) isLoadingMorePending.value = false;
  }
};

const loadMoreCompletedTasks = async () => {
  if (isLoadingMoreCompleted.value || !authStore.isLoggedIn || !hasMoreCompletedData.value) return;
  if (!stats.value.completed_count) {
    // 先切到空列表、再收到勾选结果时，直接展示本地移入的任务。
    completedLoaded.value = true;
    hasMoreCompletedData.value = false;
    return;
  }
  const version = studyTaskStore.version;
  const revision = studyTaskStore.homeRevision;
  const page = completedLoaded.value ? completedCurrentPage.value + 1 : 1;
  isLoadingMoreCompleted.value = true;
  try {
    const response = await studyTaskStore.fetchCompletedStudyTasks({
      status: 2,
      page,
      size: completedPageSize.value,
      append: page > 1,
    });
    if (!response || version !== studyTaskStore.version) return;
    completedCurrentPage.value = page;
    completedLoaded.value = true;
    hasMoreCompletedData.value = response?.data?.length === completedPageSize.value &&
      completedTasks.value.length < stats.value.completed_count;
  } catch (error) {
    console.error("加载已完成任务失败:", error);
  } finally {
    if (version === studyTaskStore.version) {
      isLoadingMoreCompleted.value = false;
      // 请求期间首页数据已刷新，旧分页结果已丢弃，重新读取当前完成列表。
      if (revision !== studyTaskStore.homeRevision && visible.value && activeTab.value === 'completed' && !completedLoaded.value) {
        loadMoreCompletedTasks();
      }
    }
  }
};

const loadMoreTasks = () => {
  if (activeTab.value === 'pending') return loadMorePendingTasks();
  return loadMoreCompletedTasks();
};

const switchToPendingTab = () => {
  activeTab.value = 'pending';
  now.value = Date.now();
  if (!pendingTasks.value.length && stats.value.pending_count > 0) return loadData();
};

const switchToCompletedTab = () => {
  activeTab.value = 'completed';
  if (!completedLoaded.value) return loadMoreCompletedTasks();
};

watch(visible, shown => {
  if (shown && activeTab.value === 'completed' && !completedLoaded.value) loadMoreCompletedTasks();
});

watch(() => authStore.isLoggedIn ? authStore.userId : undefined, () => {
  updatingIds.value.clear();
  activeTab.value = 'pending';
  isLoadingMorePending.value = false;
  isLoadingMoreCompleted.value = false;
  completedLoaded.value = false;
  hasMoreCompletedData.value = true;
  hideAddModal();
  hideEditModal();
}, { flush: 'sync' });
</script>
