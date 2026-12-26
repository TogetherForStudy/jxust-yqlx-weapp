<template>
  <AppModal :title="isEditMode ? '编辑课程' : '添加课程'" @close="handleCancel">
    <template #default>
      <scroll-view
        :scroll-y="true"
        :enhanced="true"
        :show-scrollbar="false"
        class="shrink"
        style="max-height: 68vh;"
      >
        <view class="p-4 flex flex-col gap-3">
          <!-- 时间显示（只读） -->
          <view class="flex items-center justify-between gap-2 bg-page px-3 py-2.5 rounded-xl">
            <text class="text-xs text-fg-muted shrink-0">上课时间</text>
            <text class="text-sm font-medium text-fg tabular-nums">
              {{ timeInfo.dayName }} {{ periodLabel }} ({{ timeInfo.time }})
            </text>
          </view>

          <!-- 课程名称 -->
          <view class="flex flex-col gap-1.5">
            <text class="text-sm font-medium text-fg">课程名称 *</text>
            <input
              v-model="formData.course"
              class="border-solid border-[1px] border-line rounded-xl px-3 h-10 text-sm box-border"
              placeholder="请输入课程名称"
              maxlength="50"
            />
          </view>

          <!-- 教室与教师 -->
          <view class="grid grid-cols-2 gap-2.5">
            <view class="flex flex-col gap-1.5">
              <text class="text-sm font-medium text-fg">教室</text>
              <input
                v-model="formData.classroom"
                class="border-solid border-[1px] border-line rounded-xl px-3 h-10 text-sm box-border"
                placeholder="如 三教3421"
                maxlength="30"
              />
            </view>

            <view class="flex flex-col gap-1.5">
              <text class="text-sm font-medium text-fg">教师</text>
              <input
                v-model="formData.teacher"
                class="border-solid border-[1px] border-line rounded-xl px-3 h-10 text-sm box-border"
                placeholder="教师姓名"
                maxlength="30"
              />
            </view>
          </view>

          <!-- 上课周次 -->
          <view class="flex flex-col gap-1.5">
            <text class="text-sm font-medium text-fg">上课周次 *</text>
            <input
              v-model="formData.week"
              class="border-solid border-[1px] rounded-xl px-3 h-10 text-sm box-border"
              :class="errors.week ? 'border-danger' : 'border-line'"
              placeholder="例如：1-16周、1-8,10-16周"
              maxlength="50"
              @blur="validateWeek"
              @input="errors.week && validateWeek()"
            />

            <!-- 常用周次快捷胶囊 -->
            <view class="flex flex-wrap gap-1.5 pt-0.5">
              <view
                v-for="preset in weekPresets"
                :key="preset.label"
                class="px-2.5 py-1 rounded-lg text-xs transition-colors active:opacity-75"
                :class="formData.week.trim() === preset.value ? 'bg-brand-soft text-brand font-medium' : 'bg-surface-muted text-fg-muted'"
                @tap="applyWeekPreset(preset.value)"
              >
                {{ preset.label }}
              </view>
            </view>

            <text v-if="errors.week" class="text-xs text-danger">
              {{ errors.week }}
            </text>
            <text v-else class="text-xs text-fg-subtle">
              支持 1-16周、1-8,10-16周、1-16单周、2-16双周
            </text>
          </view>
        </view>
      </scroll-view>
    </template>
    <template #footer>
      <view
        @tap="handleCancel"
        class="flex-1 bg-surface-muted text-fg-muted text-sm font-medium text-center py-2.5 rounded-xl active:bg-line"
      >
        取消
      </view>
      <view
        @tap="handleSubmit"
        class="flex-1 bg-brand text-white text-sm font-medium text-center py-2.5 rounded-xl"
        :class="!canSubmit || submitting ? 'opacity-50' : 'active:opacity-85'"
      >
        {{ submitting ? '保存中...' : (isEditMode ? '保存' : '添加') }}
      </view>
    </template>
  </AppModal>
</template>

<script setup>
import AppModal from '../../../components/AppModal.vue'
import { ref, computed, onMounted } from 'vue'
import { useScheduleStore } from '../../../stores/schedule'
import { useAuthStore } from '../../../stores/auth'

const props = defineProps({
  course: {
    type: Object,
    default: null
  },
  timeInfo: {
    type: Object,
    required: true
  },
  operationType: {
    type: String,
    default: 'add'
  },
  originalCourse: {
    type: Object,
    default: null
  },
  submitting: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'submit'])

const scheduleStore = useScheduleStore()
const authStore = useAuthStore()

const PERIOD_LABELS = {
  1: '第1–2节',
  2: '第3–4节',
  3: '第5–6节',
  4: '第7–8节',
  5: '第9–10节'
}

const periodLabel = computed(() => PERIOD_LABELS[props.timeInfo.period] || `第${props.timeInfo.period}大节`)
const isEditMode = computed(() => props.operationType === 'edit')
const maxWeeks = computed(() => Math.max(1, Number(scheduleStore.maxWeeks) || 20))

const weekPresets = computed(() => {
  const max = maxWeeks.value
  const current = Math.min(max, Math.max(1, Number(scheduleStore.currentWeek) || 1))
  const list = [
    { label: `1-${Math.min(16, max)}周`, value: `1-${Math.min(16, max)}周` },
    { label: `1-${Math.min(18, max)}周`, value: `1-${Math.min(18, max)}周` },
    { label: '1-8周', value: '1-8周' },
    { label: `9-${Math.min(16, max)}周`, value: `9-${Math.min(16, max)}周` },
    { label: '单周', value: `1-${Math.min(16, max)}单周` },
    { label: '双周', value: `2-${Math.min(16, max)}双周` },
    { label: `仅第${current}周`, value: `${current}周` }
  ]
  const seen = new Set()
  return list.filter((item) => {
    if (seen.has(item.value)) return false
    seen.add(item.value)
    return true
  })
})

const formData = ref({
  course: '',
  classroom: '',
  teacher: '',
  week: ''
})

const errors = ref({
  week: ''
})

// 容错归一化：中文逗号/顿号转英文逗号、全角破折号/波浪号转连字符、缺「周」自动补全
const normalizeWeekInput = (raw) => {
  if (!raw) return ''
  let normalized = String(raw)
    .trim()
    .replace(/[，、]/g, ',')
    .replace(/[—–～~]/g, '-')
    .replace(/\s+/g, '')
    .replace(/,+$/g, '')
  if (normalized && /\d$/.test(normalized) && !normalized.includes('周')) {
    normalized += '周'
  } else if (normalized && /[单双]$/.test(normalized) && !normalized.includes('周')) {
    normalized += '周'
  }
  return normalized
}

const validateWeekFormat = (weekStr) => {
  const trimmed = normalizeWeekInput(weekStr)
  if (!trimmed) {
    return '请输入上课周次'
  }

  const basicPattern = /^[\d\-,单双周]+$/
  if (!basicPattern.test(trimmed)) {
    return '周次格式不正确，请参考示例格式'
  }

  if (!trimmed.includes('周')) {
    return '周次需包含“周”字，如：1-16周'
  }

  const numbers = trimmed.match(/\d+/g)
  if (!numbers || numbers.length === 0) {
    return '周次必须包含数字，如：1-16周'
  }

  if (trimmed.includes('-')) {
    if (trimmed.startsWith('-') || trimmed.endsWith('-')) {
      return '范围格式不完整，应为：起始周-结束周'
    }

    if (trimmed.includes('--') || /\-[^\d]/.test(trimmed) || /[^\d]\-/.test(trimmed.replace(/[单双]/g, ''))) {
      return '范围格式不完整，应为：起始周-结束周'
    }

    const ranges = trimmed.match(/(\d+)-(\d+)/g)
    if (!ranges) {
      return '范围格式错误，应为：起始周-结束周'
    }

    const dashCount = (trimmed.match(/-/g) || []).length
    const rangeMatches = ranges.join('').match(/-/g) || []
    if (dashCount !== rangeMatches.length) {
      return '范围格式不完整，应为：起始周-结束周'
    }

    for (const range of ranges) {
      const [start, end] = range.split('-').map(Number)
      if (start >= end) {
        return '起始周数应小于结束周数'
      }
    }
  }

  const max = maxWeeks.value
  for (const num of numbers) {
    const week = parseInt(num, 10)
    if (week < 1 || week > max) {
      return `周数应在 1-${max} 之间`
    }
  }

  return ''
}

const validateWeek = () => {
  const normalized = normalizeWeekInput(formData.value.week)
  if (normalized) {
    formData.value.week = normalized
  }
  errors.value.week = validateWeekFormat(formData.value.week)
}

const applyWeekPreset = (value) => {
  formData.value.week = value
  errors.value.week = ''
}

const canSubmit = computed(() => {
  return Boolean(formData.value.course.trim() && formData.value.week.trim() && !errors.value.week)
})

const initFormData = () => {
  errors.value.week = ''

  if (isEditMode.value && props.course) {
    formData.value = {
      course: props.course.course || '',
      classroom: props.course.classroom || '',
      teacher: props.course.teacher || '',
      week: props.course.week || ''
    }
  } else {
    const defaultEnd = Math.min(16, maxWeeks.value)
    formData.value = {
      course: '',
      classroom: '',
      teacher: '',
      week: `1-${defaultEnd}周`
    }
  }
}

const handleCancel = () => {
  if (props.submitting) return
  emit('close')
}

const handleSubmit = () => {
  if (props.submitting) return
  validateWeek()

  if (!canSubmit.value) return

  const courseData = {
    course: formData.value.course.trim(),
    classroom: formData.value.classroom.trim() || '',
    teacher: formData.value.teacher.trim() || '',
    class: authStore.userClass || '',
    week: formData.value.week.trim()
  }

  emit('submit', {
    courseData,
    operationType: props.operationType,
    originalCourse: props.originalCourse
  })
}

onMounted(() => {
  initFormData()
})
</script>

<style scoped>
input {
  -webkit-appearance: none;
  appearance: none;
}
</style>
