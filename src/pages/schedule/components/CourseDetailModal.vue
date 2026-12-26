<template>
  <AppModal title="课程详情" @close="$emit('close')">
    <template #actions>
      <view
        class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-muted active:bg-line text-xs text-fg-muted"
        @tap="copyInfo"
      >
        <text class="i-lucide-copy w-3.5 h-3.5"></text>
        <text>复制</text>
      </view>
    </template>
    <template #default>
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
              class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs transition-all border shrink-0"
              :class="[
                currentCourseIndex === index
                  ? 'bg-brand text-white border-brand font-medium shadow-xs'
                  : item.isCurrentWeek
                    ? 'bg-surface text-fg border-line active:bg-surface-muted'
                    : 'bg-page text-fg-subtle border-dashed border-line active:bg-surface-muted'
              ]"
            >
              <text class="truncate max-w-36">{{ item.label }}</text>
              <text
                v-if="!item.isCurrentWeek"
                class="text-xs opacity-75"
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
        :enhanced="true"
        :show-scrollbar="false"
        class="shrink"
        style="max-height: 60vh;"
        @touchstart="handleTouchStart"
        @touchend="handleTouchEnd"
      >
        <view class="px-5 py-4 flex flex-col gap-4">
          <!-- 课程主标题与状态徽标 -->
          <view class="flex items-start justify-between gap-3">
            <view class="min-w-0 flex-1">
              <view class="text-base font-semibold text-fg leading-snug" :user-select="true">
                {{ currentCourse.course }}
              </view>
            </view>

            <view
              class="px-2.5 py-1 rounded-full text-xs font-medium shrink-0"
              :class="scheduleStore.isCourseInCurrentWeek(currentCourse.week)
                ? 'bg-success-soft text-success'
                : 'bg-surface-muted text-fg-muted'"
            >
              {{ scheduleStore.isCourseInCurrentWeek(currentCourse.week) ? '本周有课' : '本周无课' }}
            </view>
          </view>

          <!-- 详细属性列表 -->
          <view class="flex flex-col gap-3">
            <!-- 教室 -->
            <view
              class="flex items-center justify-between py-1"
              :class="currentCourse.classroom ? 'active:opacity-75' : ''"
              @tap="copyClassroom"
            >
              <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                <text class="i-lucide-map-pin text-brand w-4 h-4 shrink-0"></text>
                <text>教室</text>
              </view>
              <view class="flex items-center gap-1.5 text-sm text-fg font-medium max-w-[65%] text-right min-w-0">
                <text class="truncate">{{ currentCourse.classroom || '未安排教室' }}</text>
                <text v-if="currentCourse.classroom" class="i-lucide-copy w-3.5 h-3.5 text-fg-subtle shrink-0"></text>
              </view>
            </view>

            <!-- 教师 -->
            <view
              class="flex items-center justify-between py-1"
              :class="currentCourse.teacher ? 'active:opacity-75' : ''"
              @tap="copyTeacher"
            >
              <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                <text class="i-lucide-user text-brand w-4 h-4 shrink-0"></text>
                <text>教师</text>
              </view>
              <view class="flex items-center gap-1.5 text-sm text-fg font-medium max-w-[65%] text-right min-w-0">
                <text class="truncate">{{ displayTeacherName }}</text>
                <text v-if="currentCourse.teacher" class="i-lucide-copy w-3.5 h-3.5 text-fg-subtle shrink-0"></text>
              </view>
            </view>

            <!-- 班级 -->
            <view
              v-if="currentCourse.class"
              class="flex items-center justify-between py-1"
            >
              <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0 mr-2">
                <text class="i-lucide-users text-brand w-4 h-4 shrink-0"></text>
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
                <text class="i-lucide-calendar text-brand w-4 h-4 shrink-0"></text>
                <text>周次</text>
              </view>
              <view class="text-sm text-fg font-medium max-w-[65%] text-right truncate tabular-nums">
                {{ currentCourse.week || '未知周次' }}
              </view>
            </view>

            <!-- 时间 -->
            <view class="flex items-center justify-between py-1">
              <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                <text class="i-lucide-clock text-brand w-4 h-4 shrink-0"></text>
                <text>时间</text>
              </view>
              <view class="text-sm text-fg font-medium text-right tabular-nums">
                {{ course.dayName }} {{ periodLabel }} ({{ course.time }})
              </view>
            </view>
          </view>

          <!-- 滑动/分页提示（多课程时显示） -->
          <view
            v-if="course.hasMultipleCourses"
            class="flex items-center justify-center gap-1 pt-1 text-xs text-fg-subtle"
          >
            <text class="i-lucide-arrow-left-right w-3.5 h-3.5"></text>
            <text>左右滑动快速切换课程</text>
          </view>
        </view>
      </scroll-view>
    </template>
    <template #footer>
      <view
        @tap="handleAddNew"
        class="flex-1 bg-surface-muted text-fg text-sm font-medium text-center py-2.5 rounded-xl active:bg-line"
      >
        新增
      </view>
      <view
        @tap="handleEdit"
        class="flex-1 bg-brand-soft text-brand text-sm font-medium text-center py-2.5 rounded-xl active:opacity-75"
      >
        编辑
      </view>
      <view
        @tap="handleDelete"
        class="flex-1 bg-danger-soft text-danger text-sm font-medium text-center py-2.5 rounded-xl active:opacity-75"
      >
        删除
      </view>
    </template>
  </AppModal>
</template>

<script setup>
import AppModal from '../../../components/AppModal.vue'
import { computed, ref } from 'vue'
import Taro from '@tarojs/taro'
import { showNativeModal } from '../../../utils/modal'
import { useScheduleStore } from '../../../stores/schedule'

const props = defineProps({
  course: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['close', 'edit', 'delete', 'add-new'])

const scheduleStore = useScheduleStore()

const PERIOD_LABELS = {
  1: '第1–2节',
  2: '第3–4节',
  3: '第5–6节',
  4: '第7–8节',
  5: '第9–10节'
}

const periodLabel = computed(() => PERIOD_LABELS[props.course.period] || `第${props.course.period}大节`)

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

// 多课程胶囊标签（胶囊优先显示教师名）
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

const goToPreviousCourse = () => {
  if (currentCourseIndex.value > 0) {
    currentCourseIndex.value--
  }
}

const goToNextCourse = () => {
  const max = props.course.allCourses?.length || 1
  if (currentCourseIndex.value < max - 1) {
    currentCourseIndex.value++
  }
}

const selectCourse = (index) => {
  currentCourseIndex.value = index
}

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

const copyInfo = () => {
  const info = `课程：${currentCourse.value.course}
时间：${props.course.dayName} ${periodLabel.value} (${props.course.time})
教室：${currentCourse.value.classroom || '未安排'}
教师：${displayTeacherName.value}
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

const copyTeacher = () => {
  if (!currentCourse.value.teacher) return
  Taro.setClipboardData({
    data: displayTeacherName.value,
    success: () => {
      Taro.showToast({
        title: '已复制教师',
        icon: 'success'
      })
    }
  })
}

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

const handleDelete = () => {
  showNativeModal({
    title: '确认删除',
    destructive: true,
    content: `确定要删除课程“${currentCourse.value.course}”吗？`,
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
