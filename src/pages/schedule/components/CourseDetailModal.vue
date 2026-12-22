<template>
  <view class="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4" :catch-move="true" @tap="handleOverlayClick">
    <view
      class="bg-surface rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden"
      @tap.stop
      style="animation: modal-enter 0.25s cubic-bezier(0.16, 1, 0.3, 1);"
    >
      <!-- 头部 -->
      <view class="flex items-center justify-between px-4 py-3 border-b border-line bg-surface shrink-0">
        <text class="font-bold text-fg text-base">课程详情</text>

        <view class="flex items-center gap-1.5 shrink-0">
          <!-- 复制按钮 -->
          <view
            @tap="copyInfo"
            class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-muted active:bg-line transition-colors cursor-pointer text-xs text-fg-muted"
          >
            <text class="i-lucide-copy text-sm"></text>
            <text>复制</text>
          </view>
          <!-- 关闭按钮 -->
          <view
            @tap="$emit('close')"
            class="w-8 h-8 flex items-center justify-center rounded-lg active:bg-surface-muted transition-colors cursor-pointer text-fg-muted"
          >
            <text class="i-lucide-x text-lg"></text>
          </view>
        </view>
      </view>

      <!-- 多课程横向切换胶囊（仅在多门课程时展示） -->
      <view
        v-if="course.hasMultipleCourses"
        class="shrink-0 px-4 py-2.5 border-b border-line bg-surface"
      >
        <scroll-view
          :scroll-x="true"
          :show-scrollbar="false"
          :enhanced="true"
          :scroll-into-view="'course-tab-' + currentCourseIndex"
          class="whitespace-nowrap"
        >
          <view class="inline-flex gap-2 items-center py-0.5">
            <view
              v-for="(item, index) in courseTabs"
              :id="'course-tab-' + index"
              :key="index"
              @tap="selectCourse(index)"
              class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs transition-all cursor-pointer border shrink-0"
              :class="[
                currentCourseIndex === index
                  ? 'bg-brand text-white border-brand font-medium shadow-xs'
                  : item.isCurrentWeek
                    ? 'bg-surface text-fg border-line hover:border-brand/40 active:bg-surface-muted'
                    : 'bg-page text-fg-subtle border-dashed border-line active:bg-surface-muted'
              ]"
            >
              <text class="truncate max-w-[140px]">{{ item.label }}</text>
              <text
                v-if="!item.isCurrentWeek"
                class="text-[10px] scale-90 origin-center opacity-80"
                :class="currentCourseIndex === index ? 'text-white/80' : 'text-fg-subtle'"
              >
                (非本周)
              </text>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 详情内容区（支持左右滑动手势切换） -->
      <scroll-view
        :scroll-y="true"
        class="shrink"
        style="max-height: 60vh;"
        @touchstart="handleTouchStart"
        @touchend="handleTouchEnd"
      >
        <view class="px-5 py-4 space-y-4">
          <!-- 课程主标题与状态徽标 -->
          <view class="flex items-start justify-between gap-3">
            <view class="min-w-0 flex-1">
              <view class="text-base font-semibold text-fg leading-snug" :user-select="true">
                {{ currentCourse.course }}
              </view>
            </view>

            <view
              class="px-2.5 py-1 rounded-full text-xs font-medium shrink-0 mt-0.5"
              :class="scheduleStore.isCourseInCurrentWeek(currentCourse.week)
                ? 'bg-success-soft text-success'
                : 'bg-surface-muted text-fg-muted'"
            >
              {{ scheduleStore.isCourseInCurrentWeek(currentCourse.week) ? '本周有课' : '本周无课' }}
            </view>
          </view>

          <!-- 详细属性列表 -->
          <view class="space-y-3.5">
            <!-- 教室 -->
            <view
              class="flex items-center justify-between active:opacity-75 cursor-pointer py-1"
              @tap="copyClassroom"
            >
              <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                <text class="i-lucide-map-pin text-brand text-base shrink-0"></text>
                <text>教室</text>
              </view>
              <view class="flex items-center gap-1.5 text-sm text-fg font-medium max-w-[65%] text-right truncate">
                <text class="truncate">{{ currentCourse.classroom || '未安排教室' }}</text>
                <text v-if="currentCourse.classroom" class="i-lucide-copy text-xs text-fg-subtle shrink-0"></text>
              </view>
            </view>

            <!-- 教师 -->
            <view
              class="flex items-center justify-between py-1 active:opacity-75 cursor-pointer"
              @tap="copyTeacher"
            >
              <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                <text class="i-lucide-user text-brand text-base shrink-0"></text>
                <text>教师</text>
              </view>
              <view class="flex items-center gap-1.5 text-sm text-fg font-medium max-w-[65%] text-right truncate">
                <text class="truncate">{{ displayTeacherName }}</text>
                <text v-if="currentCourse.teacher" class="i-lucide-copy text-xs text-fg-subtle shrink-0"></text>
              </view>
            </view>

            <!-- 班级 -->
            <view
              v-if="currentCourse.class"
              class="flex items-center justify-between py-1"
            >
              <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0 mr-2">
                <text class="i-lucide-users text-brand text-base shrink-0"></text>
                <text>班级</text>
              </view>
              <scroll-view
                :scroll-x="true"
                :show-scrollbar="false"
                :enhanced="true"
                class="max-w-[70%] whitespace-nowrap text-right"
              >
                <text class="inline-block text-sm text-fg font-medium" :user-select="true">
                  {{ currentCourse.class }}
                </text>
              </scroll-view>
            </view>

            <!-- 上课周次 -->
            <view class="flex items-center justify-between py-1">
              <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                <text class="i-lucide-calendar text-brand text-base shrink-0"></text>
                <text>周次</text>
              </view>
              <view class="text-sm text-fg font-medium max-w-[65%] text-right truncate">
                {{ currentCourse.week || '未知周次' }}
              </view>
            </view>

            <!-- 时间 -->
            <view class="flex items-center justify-between py-1">
              <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                <text class="i-lucide-clock text-brand text-base shrink-0"></text>
                <text>时间</text>
              </view>
              <view class="text-sm text-fg font-medium text-right">
                {{ course.dayName }} 第{{ course.period }}节 ({{ course.time }})
              </view>
            </view>
          </view>

          <!-- 滑动/分页提示（多课程时显示） -->
          <view
            v-if="course.hasMultipleCourses"
            class="flex items-center justify-center gap-1 pt-2 pb-1 text-xs text-fg-subtle"
          >
            <text class="i-lucide-arrow-left-right text-xs"></text>
            <text>左右滑动快速切换课程</text>
          </view>
        </view>
      </scroll-view>

      <!-- 底部操作按钮 -->
      <view class="shrink-0 px-4 pb-4 pt-2 border-t border-line">
        <view class="flex gap-2">
          <view
            @tap="handleAddNew"
            class="flex-1 bg-surface-muted text-fg text-center py-3 rounded-lg active:bg-line transition-colors"
          >
            新增
          </view>
          <view
            @tap="handleEdit"
            class="flex-1 bg-brand-soft text-brand text-center py-3 rounded-lg active:bg-brand-soft transition-colors"
          >
            编辑
          </view>
          <view
            @tap="handleDelete"
            class="flex-1 bg-danger-soft text-danger text-center py-3 rounded-lg active:bg-danger-soft transition-colors"
          >
            删除
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import Taro from '@tarojs/taro'
import { useScheduleStore } from '../../../stores/schedule'

const props = defineProps({
  course: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['close', 'edit', 'delete', 'add-new'])

const scheduleStore = useScheduleStore()

// 当前选中的课程索引（用于多课程切换）
const currentCourseIndex = ref(0)

// 当前显示的课程
const currentCourse = computed(() => {
  if (props.course.hasMultipleCourses && props.course.allCourses) {
    return props.course.allCourses[currentCourseIndex.value] || props.course
  }
  return props.course
})

// 过滤工号/编号前缀的教师姓名
const cleanTeacher = (t) => {
  if (!t) return ''
  return String(t).trim().replace(/^[A-Za-z0-9]+[,\s，、]\s*/, '').trim() || String(t).trim()
}

// 详情中显示的教师姓名
const displayTeacherName = computed(() => {
  const raw = currentCourse.value?.teacher || ''
  return cleanTeacher(raw) || raw || '未知教师'
})

// 多课程胶囊标签（胶囊只显示教师名）
const courseTabs = computed(() => {
  if (!props.course.hasMultipleCourses || !props.course.allCourses) {
    return []
  }
  return props.course.allCourses.map((item, index) => {
    const rawTeacher = item.teacher ? String(item.teacher).trim() : ''
    const teacherName = cleanTeacher(rawTeacher) || rawTeacher
    return {
      index,
      label: teacherName || item.course || `课程 ${index + 1}`,
      teacher: teacherName,
      classroom: item.classroom,
      className: item.class,
      week: item.week,
      isCurrentWeek: scheduleStore.isCourseInCurrentWeek(item.week),
      item
    }
  })
})

// 处理遮罩点击
const handleOverlayClick = () => {
  emit('close')
}

// 切换至上一门课程
const goToPreviousCourse = () => {
  if (currentCourseIndex.value > 0) {
    currentCourseIndex.value--
  }
}

// 切换至下一门课程
const goToNextCourse = () => {
  const max = props.course.allCourses?.length || 1
  if (currentCourseIndex.value < max - 1) {
    currentCourseIndex.value++
  }
}

// 选择指定课程
const selectCourse = (index) => {
  currentCourseIndex.value = index
}

// 触控滑动手势支持
const touchStartX = ref(0)
const touchStartY = ref(0)

const handleTouchStart = (e) => {
  const touch = e.touches?.[0]
  if (!touch) return
  touchStartX.value = touch.clientX
  touchStartY.value = touch.clientY
}

const handleTouchEnd = (e) => {
  const touch = e.changedTouches?.[0]
  if (!touch || !props.course.hasMultipleCourses) return
  const deltaX = touch.clientX - touchStartX.value
  const deltaY = touch.clientY - touchStartY.value

  if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
    if (deltaX < 0) {
      goToNextCourse()
    } else {
      goToPreviousCourse()
    }
  }
}

// 复制完整课程信息
const copyInfo = () => {
  const info = `课程：${currentCourse.value.course}
时间：${props.course.dayName} 第${props.course.period}节 (${props.course.time})
教室：${currentCourse.value.classroom || '未安排'}
教师：${currentCourse.value.teacher || '未知'}
${currentCourse.value.class ? `班级：${currentCourse.value.class}\n` : ''}周次：${currentCourse.value.week || '未知'}`

  Taro.setClipboardData({
    data: info.trim(),
    success: () => {
      Taro.showToast({
        title: '已复制课程信息',
        icon: 'success'
      })
    }
  })
}

// 单独复制教室
const copyClassroom = () => {
  if (!currentCourse.value.classroom) return
  Taro.setClipboardData({
    data: currentCourse.value.classroom,
    success: () => {
      Taro.showToast({
        title: '已复制教室',
        icon: 'success'
      })
    }
  })
}

// 单独复制教师
const copyTeacher = () => {
  if (!currentCourse.value.teacher) return
  Taro.setClipboardData({
    data: currentCourse.value.teacher,
    success: () => {
      Taro.showToast({
        title: '已复制教师',
        icon: 'success'
      })
    }
  })
}

// 处理编辑课程
const handleEdit = () => {
  emit('edit', {
    course: currentCourse.value,
    timeInfo: {
      period: props.course.period,
      dayIndex: props.course.dayIndex,
      dayName: props.course.dayName,
      time: props.course.time
    }
  })
}

// 处理添加新课程
const handleAddNew = () => {
  emit('add-new', {
    timeInfo: {
      period: props.course.period,
      dayIndex: props.course.dayIndex,
      dayName: props.course.dayName,
      time: props.course.time
    }
  })
}

// 处理删除课程
const handleDelete = () => {
  Taro.showModal({
    title: '确认删除',
    content: `确定要删除课程"${currentCourse.value.course}"吗？`,
    success: (res) => {
      if (res.confirm) {
        emit('delete', {
          course: currentCourse.value,
          timeInfo: {
            period: props.course.period,
            dayIndex: props.course.dayIndex,
            dayName: props.course.dayName,
            time: props.course.time
          }
        })
      }
    }
  })
}
</script>

<style scoped>
@keyframes modal-enter {
  from {
    opacity: 0;
    transform: scale(0.95) translateY(12px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}
</style>
