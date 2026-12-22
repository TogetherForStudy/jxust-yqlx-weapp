<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page p-4 text-fg" :class="[themeStore.rootClass]">
    <!-- 搜索框 -->
    <view class="flex items-center bg-surface-muted rounded-lg px-3 py-2 h-10 mb-4">
      <text class="i-lucide-search text-fg-subtle w-4 h-4 mr-2 shrink-0"></text>
      <input v-model="searchKeyword" placeholder="请输入班级名称进行搜索"
        class="flex-1 bg-transparent text-sm outline-none h-full"
        confirm-type="search"
        @input="handleSearch"
        @confirm="search" />
    </view>

    <!-- 搜索结果 -->
    <view v-if="searchResults.length > 0" class="bg-surface rounded-lg shadow-sm">
      <view class="p-4 border-b border-line">
        <view class="text-sm font-medium text-fg">搜索结果</view>
      </view>

      <view class="divide-y divide-line">
        <view v-for="classItem in searchResults" :key="classItem.class_id" class="p-4 flex items-center justify-between"
          @tap="selectClass(classItem)">
          <view class="flex-1">
            <view class="font-medium text-fg">{{ classItem.class_id }}</view>
            <view v-if="classItem.semester" class="text-sm text-fg-muted mt-1">{{ classItem.semester }}</view>
          </view>
          <view class="text-brand text-sm">选择</view>
        </view>
      </view>

      <!-- 分页控制 -->
      <view v-if="totalPages > 1" class="p-4 border-t border-line flex justify-center">
        <view class="flex items-center space-x-2">
          <view @tap="previousPage" :disabled="currentPage <= 1"
            class="px-3 py-1 text-sm bg-brand text-white rounded" :class="{ 'opacity-50': currentPage <= 1 }">
            上一页
          </view>
          <view class="text-sm text-fg-muted px-2">
            {{ currentPage }} / {{ totalPages }}
          </view>
          <view @tap="nextPage" :disabled="currentPage >= totalPages"
            class="px-3 py-1 text-sm bg-brand text-white rounded"
            :class="{ 'opacity-50': currentPage >= totalPages }">
            下一页
          </view>
        </view>
      </view>
    </view>

    <!-- 空状态 -->
    <view v-if="hasSearched && searchResults.length === 0 && !isLoading"
      class="bg-surface rounded-lg shadow-sm p-8 text-center">
      <view class="i-lucide-search text-4xl mb-4"></view>
      <view class="text-fg-muted">没有找到相关班级</view>
      <view class="text-sm text-fg-subtle mt-2">请检查班级名称是否正确</view>
    </view>

    <!-- 搜索提示 -->
    <view v-if="!hasSearched && !isLoading" class="bg-surface rounded-lg shadow-sm p-8 text-center">
      <view v-if="!hasClassUpdateAllPermission && bindCountLoaded" class="text-sm text-fg-subtle mb-2">已绑定 {{ bindCount }}/2 次</view>
      <view class="text-fg-muted">请输入班级名称进行搜索</view>
      <view class="text-sm text-fg-subtle mt-2">如：25软件1班</view>

      <!-- 重置个人课表：仅在用户编辑过当前学期课表时显示 -->
      <view v-if="authStore.userInfo?.class_id && scheduleStore.hasPersonalSchedule" class="mt-6 pt-4 border-t border-line">
        <view class="text-xs text-fg-subtle mb-2 leading-relaxed">
          <view>重置后，当前学期课表将恢复为班级初始课表</view>
          <view>手动编辑的内容会被清除</view>
        </view>
        <view @tap="handleResetSchedule"
          class="mx-auto bg-danger-soft text-danger border border-danger rounded-lg px-4 py-2 text-sm inline-block">
          重置课表数据
        </view>
      </view>
    </view>

    <!-- 确认绑定弹窗 -->
    <view v-if="selectedClass" class="fixed inset-0 bg-overlay flex items-center justify-center z-50 px-4" :catch-move="true">
      <view class="bg-surface rounded-lg p-6 w-full max-w-sm max-h-[80vh] overflow-y-auto">
        <view class="text-lg font-semibold text-fg mb-2 text-center">确认绑定班级</view>
        <view class="text-fg-muted mb-4 text-center">
          班级：{{ selectedClass.class_id }}
        </view>

        <view class="flex space-x-3">
          <view @tap="cancelSelect" class="flex-1 px-4 py-2 bg-surface-muted text-fg-muted rounded-lg font-medium text-center active:bg-line transition-colors">
            取消
          </view>
          <view @tap="confirmBind" :disabled="isBinding"
            class="flex-1 px-4 py-2 bg-brand text-white rounded-lg font-medium text-center">
            {{ isBinding ? '绑定中...' : '确认绑定' }}
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../../composables/useThemePage'
import { ref, computed, onBeforeUnmount } from 'vue'
import Taro from '@tarojs/taro'
import { useScheduleStore } from '../../../stores/schedule'
import { useAuthStore } from '../../../stores/auth'
import { courseTableAPI } from '../../../api/index'
import { safeNavigateBack } from '../../../utils/index'

const themeStore = useThemePage()

defineOptions({
  name: 'ScheduleBindPage'
})

const scheduleStore = useScheduleStore()
const authStore = useAuthStore()

// 绑定次数
const bindCount = ref(0)
const bindCountLoaded = ref(false)

// 判断用户是否拥有 coursetable.class.update.all 权限
const hasClassUpdateAllPermission = computed(() => {
  const userInfo = authStore.userInfo
  if (!userInfo) return false

  const targetPermission = 'coursetable.class.update.all'

  // 检查 permissions 列表（支持字符串数组或包含 permission_tag/name 的对象数组）
  if (Array.isArray(userInfo.permissions)) {
    const matched = userInfo.permissions.some((p) => {
      if (typeof p === 'string') return p === targetPermission
      return p?.permission_tag === targetPermission || p?.name === targetPermission
    })
    if (matched) return true
  }

  // 检查 permission_tags 数组
  if (Array.isArray(userInfo.permission_tags)) {
    if (userInfo.permission_tags.includes(targetPermission)) return true
  }

  // 检查 features 数组
  if (Array.isArray(userInfo.features)) {
    if (userInfo.features.includes(targetPermission)) return true
  }

  return false
})

const fetchBindCount = async () => {
  try {
    const res = await courseTableAPI.getBindCount()
    bindCount.value = res.bind_count || 0
    bindCountLoaded.value = true
  } catch (error) {
    console.error('获取绑定次数失败:', error)
  }
}

fetchBindCount()

// 搜索相关
const searchKeyword = ref('')
const searchResults = ref([])
const hasSearched = ref(false)
const isLoading = ref(false)

// 分页相关
const currentPage = ref(1)
const totalPages = ref(1)
const pageSize = 10

// 选择班级相关
const selectedClass = ref(null)
const isBinding = ref(false)

// 防抖搜索
let searchTimer = null
onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }
})

const handleSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer)
  }

  searchTimer = setTimeout(() => {
    if (searchKeyword.value.trim()) {
      search()
    }
  }, 500)
}

// 搜索班级
const search = async () => {
  if (!searchKeyword.value.trim()) {
    Taro.showToast({
      title: '请输入班级',
      icon: 'error'
    })
    return
  }

  try {
    isLoading.value = true
    currentPage.value = 1

    const result = await scheduleStore.searchClass(searchKeyword.value.trim(), currentPage.value, pageSize)

    searchResults.value = result.classes || []
    totalPages.value = Math.ceil(result.total / pageSize)
    hasSearched.value = true

  } catch (error) {
    console.error('搜索班级失败:', error)
  } finally {
    isLoading.value = false
  }
}

// 上一页
const previousPage = async () => {
  if (currentPage.value > 1) {
    currentPage.value--
    await loadPage()
  }
}

// 下一页
const nextPage = async () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
    await loadPage()
  }
}

// 加载指定页
const loadPage = async () => {
  try {
    isLoading.value = true

    const result = await scheduleStore.searchClass(searchKeyword.value.trim(), currentPage.value, pageSize)

    searchResults.value = result.classes || []

  } catch (error) {
    console.error('加载页面失败:', error)
  } finally {
    isLoading.value = false
  }
}

// 选择班级
const selectClass = (classItem) => {
  selectedClass.value = classItem
}

// 取消选择
const cancelSelect = () => {
  selectedClass.value = null
}

// 确认绑定
const confirmBind = async () => {
  if (!selectedClass.value) return

  try {
    isBinding.value = true

    // 调用后端更新班级绑定
    await scheduleStore.updateClass(selectedClass.value.class_id)

    // 绑定成功后，仅更新本地用户信息（不再调用 updateProfile API）
    const updatedUserInfo = { ...authStore.userInfo, class_id: selectedClass.value.class_id }
    authStore.userInfo = updatedUserInfo
    Taro.setStorageSync('userInfo', updatedUserInfo)

    Taro.showToast({
      title: '绑定成功',
      icon: 'success'
    })

    // 延迟返回上一页
    setTimeout(() => {
      // 传递消息通知课表页刷新
      Taro.eventCenter.trigger('reloadSchedule')
      safeNavigateBack('/pages/schedule/index', true)
    }, 1000)

  } catch (error) {
    console.error('绑定班级失败:', error)
  } finally {
    isBinding.value = false
    selectedClass.value = null
  }
}

// 重置个人课表
const handleResetSchedule = () => {
  const currentSemester = scheduleStore.semester

  if (!currentSemester) {
    Taro.showToast({ title: '无学期信息', icon: 'error' })
    return
  }

  Taro.showModal({
    title: '重置个人课表',
    content: `确定要重置「${currentSemester}」的课表吗？重置后，当前学期课表将恢复为班级初始课表，手动编辑的内容会被清除。`,
    confirmColor: '#ef4444',
    success: async (res) => {
      if (res.confirm) {
        try {
          await courseTableAPI.deleteSchedule(currentSemester)
          scheduleStore.fetchCourseTable(currentSemester, true)
          Taro.showToast({ title: '重置成功', icon: 'success' })
          setTimeout(() => {
            // 传递消息通知课表页刷新
            Taro.eventCenter.trigger('reloadSchedule')
            safeNavigateBack('/pages/schedule/index', true)
          }, 1000)

        } catch (error) {
        }
      }
    }
  })
}
</script>

<style scoped>
input:focus {
  outline: none;
}
</style>
