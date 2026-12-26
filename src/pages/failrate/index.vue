<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <!-- 搜索栏 -->
    <view
      class="bg-surface px-4 shrink-0"
      :class="authStore.isLoggedIn ? 'pt-3 pb-2' : 'py-3 shadow-sm'"
    >
      <view class="flex items-center gap-2 bg-surface-muted rounded-lg px-3 py-2 h-10">
        <text class="i-lucide-search text-fg-subtle w-4 h-4 shrink-0"></text>
        <input
          v-model="searchKeyword"
          placeholder="搜索课程名称（支持高数、大物等简称）"
          confirm-type="search"
          class="flex-1 bg-transparent text-sm outline-none h-full"
          @focus="onSearchFocus"
          @input="onSearchInput"
          @confirm="handleSearch"
        />
        <view
          v-if="searchKeyword"
          @tap="clearSearch"
          class="flex h-full items-center px-1 active:opacity-60"
        >
          <text class="i-lucide-x text-fg-subtle w-4 h-4"></text>
        </view>
        <view
          @tap="handleSearch"
          class="flex h-full items-center pl-2.5 border-l border-line active:opacity-60"
        >
          <text class="text-brand text-sm font-medium leading-none">搜索</text>
        </view>
      </view>
    </view>

    <!-- 未登录引导（从分享链接直达时避免直接 401） -->
    <view v-if="!authStore.isLoggedIn" class="flex-1 flex items-center justify-center p-6">
      <view class="bg-surface rounded-xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-bar-chart-3 w-12 h-12 text-brand block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-base block">登录后查看课程挂科率</text>
        <text class="text-fg-subtle text-xs mt-1.5 block">支持课程搜索、高挂科率榜单与历史学期参考</text>
        <view
          @tap="goToLogin"
          class="mt-5 bg-brand text-white rounded-lg py-2.5 px-6 inline-flex items-center justify-center active:opacity-90"
        >
          <text class="i-lucide-log-in w-4 h-4 mr-1.5"></text>
          <text class="text-sm font-medium">立即登录</text>
        </view>
      </view>
    </view>

    <!-- 主内容区域 -->
    <view v-else class="flex-1 flex flex-col min-h-0 relative">
      <!-- 搜索聚焦快捷面板（最近搜索 + 常搜课程） -->
      <view
        v-if="showSearchPanel"
        class="absolute inset-0 z-20 flex flex-col"
      >
        <view class="bg-surface px-4 pt-2 pb-3.5 shadow-md flex flex-col gap-3.5 shrink-0">
          <!-- 最近搜索 -->
          <view v-if="searchHistory.length > 0" class="flex flex-col gap-2">
            <view class="flex items-center justify-between">
              <view class="flex items-center">
                <text class="i-lucide-clock w-3.5 h-3.5 text-fg-subtle mr-1"></text>
                <text class="text-xs font-medium text-fg-muted">最近搜索</text>
              </view>
              <view @tap="clearSearchHistory" class="px-1.5 py-0.5 rounded active:bg-surface-muted">
                <text class="text-xs text-fg-subtle">清空</text>
              </view>
            </view>
            <view class="flex flex-wrap gap-2">
              <view
                v-for="item in searchHistory"
                :key="item"
                @tap="quickSearch(item)"
                class="px-2.5 py-1 rounded-full bg-surface-muted text-fg text-xs active:bg-line"
              >
                {{ item }}
              </view>
            </view>
          </view>

          <!-- 常搜课程 -->
          <view class="flex flex-col gap-2">
            <view class="flex items-center justify-between">
              <text class="text-xs font-medium text-fg-muted">常搜课程</text>
              <view @tap="closeSearchPanel" class="px-1.5 py-0.5 rounded active:bg-surface-muted">
                <text class="text-xs text-fg-subtle">收起</text>
              </view>
            </view>
            <view class="flex flex-wrap gap-2">
              <view
                v-for="tag in HOT_COURSES"
                :key="tag"
                @tap="quickSearch(tag)"
                class="px-2.5 py-1 rounded-full bg-brand-soft text-brand text-xs active:opacity-80"
              >
                {{ tag }}
              </view>
            </view>
          </view>
        </view>
        <view
          class="flex-1 bg-overlay"
          :catch-move="true"
          @tap="closeSearchPanel"
        ></view>
      </view>
      <!-- 浏览模式切换栏（非搜索态） -->
      <view
        v-if="!isSearchMode"
        class="relative z-10 bg-surface px-4 pt-1 pb-2.5 border-b border-line shadow-xs flex items-center justify-between gap-2 shrink-0"
      >
        <view class="flex items-center bg-surface-muted rounded-lg p-0.5">
          <view
            @tap="switchBrowseMode('random')"
            :class="[
              'flex items-center px-3 h-7 rounded-md text-xs font-medium transition-colors',
              browseMode === 'random' ? 'bg-surface text-brand shadow-xs' : 'text-fg-muted'
            ]"
          >
            <text class="i-lucide-shuffle w-3.5 h-3.5 mr-1"></text>
            <text class="leading-none">随机看看</text>
          </view>
          <view
            @tap="switchBrowseMode('ranking')"
            :class="[
              'flex items-center px-3 h-7 rounded-md text-xs font-medium transition-colors',
              browseMode === 'ranking' ? 'bg-surface text-danger shadow-xs' : 'text-fg-muted'
            ]"
          >
            <text class="i-lucide-flame w-3.5 h-3.5 mr-1"></text>
            <text class="leading-none">高挂科率榜</text>
          </view>
        </view>

        <view
          v-if="browseMode === 'random'"
          @tap="refreshRandom"
          class="flex items-center h-7 px-2.5 rounded-lg text-brand active:bg-brand-soft shrink-0"
        >
          <text
            class="i-lucide-refresh-cw w-3.5 h-3.5 mr-1"
            :class="{ 'animate-spin': loading }"
          ></text>
          <text class="text-xs font-medium leading-none">换一批</text>
        </view>
        <text v-else class="text-xs text-fg-subtle shrink-0">
          TOP {{ RANKING_LIMIT }} · 降序
        </text>
      </view>

      <!-- 搜索结果状态栏（搜索态） -->
      <view
        v-else
        class="relative z-10 bg-surface px-4 pt-1 pb-2.5 border-b border-line shadow-xs shrink-0 flex flex-col gap-2"
      >
        <view class="flex items-center justify-between gap-2 min-h-6">
          <view class="min-w-0 flex-1">
            <text class="text-xs text-fg-muted block truncate">
              <text v-if="!loading && !loadError">
                共找到 <text class="text-brand font-medium">{{ totalCount }}</text> 条 · 按挂科率降序
              </text>
              <text v-else-if="loading">正在搜索「{{ activeKeyword }}」...</text>
              <text v-else>搜索「{{ activeKeyword }}」失败</text>
            </text>
          </view>
          <view
            @tap="clearSearch"
            class="shrink-0 h-6 px-2 rounded-md flex items-center active:bg-surface-muted"
          >
            <text class="text-xs text-brand leading-none">返回榜单</text>
          </view>
        </view>

        <!-- 智能别名/括号回退匹配提示 -->
        <view
          v-if="matchedFallbackKeyword && !loading && !loadError"
          class="bg-brand-soft rounded-lg px-3 py-1.5 flex items-center"
        >
          <text class="i-lucide-sparkles w-3.5 h-3.5 text-brand mr-1.5 shrink-0"></text>
          <text class="text-xs text-brand">
            已为你自动匹配「{{ matchedFallbackKeyword }}」
          </text>
        </view>

        <!-- 学期筛选条（已加载结果包含多个学期时展示） -->
        <scroll-view
          v-if="availableSemesters.length > 1 && !loading"
          :scroll-x="true"
          class="w-full whitespace-nowrap"
        >
          <view class="inline-flex items-center gap-2 py-0.5">
            <view
              @tap="selectedSemester = ''"
              :class="[
                'px-2.5 py-1 rounded-full text-xs transition-colors',
                selectedSemester === ''
                  ? 'bg-brand text-white font-medium'
                  : 'bg-surface-muted text-fg-muted'
              ]"
            >
              全部学期
            </view>
            <view
              v-for="sem in availableSemesters"
              :key="sem"
              @tap="selectedSemester = sem"
              :class="[
                'px-2.5 py-1 rounded-full text-xs transition-colors',
                selectedSemester === sem
                  ? 'bg-brand text-white font-medium'
                  : 'bg-surface-muted text-fg-muted'
              ]"
            >
              {{ sem }}
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 主滚动列表区 -->
      <scroll-view
        :scroll-y="true"
        @scrolltolower="loadMore"
        :lower-threshold="100"
        class="flex-1 h-[1px]"
      >
        <view class="p-4 flex flex-col gap-3" style="padding-bottom: calc(20px + env(safe-area-inset-bottom));">
          <!-- 加载中 -->
          <view v-if="loading" class="bg-surface rounded-xl py-16 text-center shadow-sm">
            <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-2.5"></view>
            <text class="text-fg-muted text-sm block">正在加载挂科率数据...</text>
          </view>

          <!-- 加载失败 -->
          <view v-else-if="loadError" class="bg-surface rounded-xl p-8 text-center shadow-sm">
            <text class="i-lucide-alert-circle w-10 h-10 text-danger block mx-auto mb-3"></text>
            <text class="text-fg font-medium text-sm block">加载失败</text>
            <text class="text-fg-subtle text-xs mt-1 block">请检查网络后重试</text>
            <view
              @tap="retryLoad"
              class="mt-4 inline-flex items-center px-4 py-2 rounded-lg bg-brand text-white text-xs font-medium active:opacity-90"
            >
              <text class="i-lucide-refresh-cw w-3.5 h-3.5 mr-1.5"></text>
              <text>重新加载</text>
            </view>
          </view>

          <!-- 课程列表 -->
          <template v-else-if="displayedList.length > 0">
            <view
              v-for="(item, index) in displayedList"
              :key="item.id || `${item.course_name}-${item.semester}-${index}`"
              @tap="openCourseAction(item)"
              class="bg-surface rounded-xl px-4 py-3 shadow-sm active:bg-surface-muted transition-colors"
            >
              <view class="flex justify-between items-start gap-3">
                <text class="text-fg font-medium text-base leading-snug break-all min-w-0 flex-1">
                  {{ item.course_name || '未知课程' }}
                </text>
                <!-- 挂科率胶囊 -->
                <view
                  :class="[
                    'shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums',
                    getFailRateClass(item.failrate)
                  ]"
                >
                  {{ formatFailRate(item.failrate) }}
                </view>
              </view>

              <!-- 开课单位/校区 和 学期 -->
              <view class="flex justify-between items-center mt-2 gap-3">
                <view class="flex items-center min-w-0 flex-1">
                  <text class="i-lucide-building w-3.5 h-3.5 text-fg-subtle mr-1 shrink-0"></text>
                  <text class="text-xs text-fg-muted truncate">{{ item.department || '未知单位' }}</text>
                </view>
                <view v-if="item.semester" class="flex items-center shrink-0">
                  <text class="i-lucide-calendar w-3.5 h-3.5 text-fg-subtle mr-1"></text>
                  <text class="text-xs text-fg-subtle tabular-nums">{{ item.semester }}</text>
                </view>
              </view>
            </view>

            <!-- 加载更多 -->
            <view v-if="loadingMore" class="text-center py-3">
              <text class="text-fg-muted text-xs">加载更多...</text>
            </view>

            <!-- 没有更多数据 / 榜单上限提示 -->
            <view
              v-else-if="!hasMore && isSearchMode"
              class="text-center py-2"
            >
              <text class="text-fg-subtle text-xs">已展示全部 {{ displayedList.length }} 条记录</text>
            </view>
            <view
              v-else-if="!isSearchMode && browseMode === 'ranking'"
              class="text-center py-2"
            >
              <text class="text-fg-subtle text-xs">
                仅展示挂科率前 {{ displayedList.length }} 名，更多课程请搜索查询
              </text>
            </view>
          </template>

          <!-- 空状态 -->
          <view v-else class="bg-surface rounded-xl p-8 text-center shadow-sm">
            <text class="i-lucide-search-x w-11 h-11 text-fg-subtle block mx-auto mb-3"></text>
            <text class="text-fg-muted text-sm block">
              {{
                isSearchMode
                  ? (selectedSemester
                      ? `「${selectedSemester}」暂无匹配课程`
                      : `未找到包含「${activeKeyword}」的课程`)
                  : '暂无挂科率数据'
              }}
            </text>
            <text class="text-xs text-fg-subtle mt-1.5 block">
              {{
                isSearchMode
                  ? (selectedSemester ? '可切换“全部学期”查看其他学期记录' : '试试输入课程简称或去掉括号，如“高等数学”')
                  : '请稍后再试'
              }}
            </text>
            <view v-if="isSearchMode && selectedSemester" class="mt-4">
              <view
                @tap="selectedSemester = ''"
                class="inline-block px-4 py-1.5 rounded-lg bg-brand-soft text-brand text-xs font-medium"
              >
                查看全部学期
              </view>
            </view>
          </view>

          <!-- 数据口径说明 -->
          <view class="pt-1 pb-1 px-2 text-center">
            <text class="text-fg-subtle text-xs leading-relaxed block">
              历年抽样数据仅供参考，不同学期与任课教师考核存在差异
            </text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 课程详情与资料库联动弹窗 -->
    <AppModal
      v-if="selectedCourse"
      sheet
      :title="selectedCourse.course_name || '课程详情'"
      subtitle="挂科率参考与复习资料直达"
      @close="selectedCourse = null"
    >
      <view class="px-5 py-4 flex flex-col gap-4">
        <view class="bg-page rounded-xl p-4 flex items-center justify-between gap-4">
          <view class="flex flex-col gap-1.5 min-w-0 flex-1">
            <view class="flex items-center text-xs text-fg-muted">
              <text class="i-lucide-building w-3.5 h-3.5 text-fg-subtle mr-1.5 shrink-0"></text>
              <text class="truncate">单位/校区：{{ selectedCourse.department || '未知单位' }}</text>
            </view>
            <view class="flex items-center text-xs text-fg-muted">
              <text class="i-lucide-calendar w-3.5 h-3.5 text-fg-subtle mr-1.5 shrink-0"></text>
              <text>统计学期：{{ selectedCourse.semester || '未知学期' }}</text>
            </view>
            <view class="flex items-center text-xs text-fg-muted">
              <text class="i-lucide-info w-3.5 h-3.5 text-fg-subtle mr-1.5 shrink-0"></text>
              <text>参考档位：{{ getFailRateLevelText(selectedCourse.failrate) }}</text>
            </view>
          </view>
          <view class="text-right shrink-0">
            <text
              :class="[
                'text-2xl font-bold tabular-nums block',
                getFailRateTextClass(selectedCourse.failrate)
              ]"
            >
              {{ formatFailRate(selectedCourse.failrate) }}
            </text>
            <text class="text-xs text-fg-subtle mt-0.5 block">历史挂科率</text>
          </view>
        </view>

        <view class="flex flex-col gap-2.5">
          <view
            @tap="goToMaterialsForCourse(selectedCourse.course_name)"
            class="flex items-center justify-between bg-brand text-white rounded-xl px-4 py-3 active:opacity-90"
          >
            <view class="flex items-center min-w-0">
              <text class="i-lucide-folder-open w-4 h-4 mr-2.5 shrink-0"></text>
              <view class="min-w-0">
                <text class="text-sm font-medium block">去资料库找复习资料</text>
                <text class="text-xs opacity-85 block truncate mt-0.5">
                  自动搜索「{{ extractCleanCourseKeyword(selectedCourse.course_name) }}」
                </text>
              </view>
            </view>
            <text class="i-lucide-chevron-right w-4 h-4 shrink-0 ml-2"></text>
          </view>

          <view
            @tap="copyCourseName(selectedCourse.course_name)"
            class="flex items-center justify-center bg-surface-muted rounded-xl py-3 px-4 active:bg-line"
          >
            <text class="i-lucide-copy w-4 h-4 text-fg-muted mr-1.5"></text>
            <text class="text-fg text-sm font-medium">复制课程名</text>
          </view>
        </view>
      </view>
    </AppModal>
  </view>
</template>

<script setup>
import AppModal from '../../components/AppModal.vue'
import { useThemePage } from '../../composables/useThemePage'
import { useAuthStore } from '../../stores/auth'
import { ref, computed, onMounted } from 'vue'
import Taro from '@tarojs/taro'
import { failRateAPI } from '../../api/index'

const themeStore = useThemePage()
const authStore = useAuthStore()

const PAGE_SIZE = 10
const RANKING_LIMIT = 50
const SEARCH_HISTORY_KEY = 'failrate_search_history'
const MAX_HISTORY = 8

const HOT_COURSES = [
  '高等数学',
  '大学物理',
  '模拟电子技术',
  '数据结构',
  '信号与系统',
  '线性代数',
  '概率统计',
  '微机原理'
]

// 常见学生口语简称 -> 教务课程关键词映射（仅原词 0 结果时触发回退）
const COURSE_ALIAS_MAP = {
  高数: '高等数学',
  大物: '大学物理',
  线代: '线性代数',
  概统: '概率统计',
  概率论: '概率',
  模电: '模拟电子',
  数电: '数字电子',
  马原: '马克思主义基本原理',
  毛概: '毛泽东思想',
  近代史: '中国近现代史',
  史纲: '中国近现代史',
  思修: '思想道德',
  习概: '习近平新时代中国特色社会主义思想',
  微原: '微机原理',
  计组: '计算机组成',
  计网: '计算机网络',
  大英: '大学英语',
  工图: '工程制图',
  c语言: 'C语言',
  C语言: 'C语言'
}

// 响应式数据
const searchKeyword = ref('')
const activeKeyword = ref('')
const effectiveQueryKeyword = ref('')
const matchedFallbackKeyword = ref('')
const isSearchMode = ref(false)
const showSearchPanel = ref(false)
const browseMode = ref('random') // 'random' | 'ranking'

const failRateList = ref([])
const totalCount = ref(0)
const loading = ref(false)
const loadingMore = ref(false)
const loadError = ref(false)
const hasMore = ref(false)
const currentPage = ref(1)
const selectedSemester = ref('')
const searchHistory = ref([])
const selectedCourse = ref(null)

let requestSeq = 0
let initialLoaded = false

const availableSemesters = computed(() => {
  const set = new Set()
  failRateList.value.forEach((item) => {
    if (item?.semester) set.add(item.semester)
  })
  return Array.from(set).sort((a, b) => b.localeCompare(a))
})

const displayedList = computed(() => {
  if (!isSearchMode.value || !selectedSemester.value) {
    return failRateList.value
  }
  return failRateList.value.filter((item) => item.semester === selectedSemester.value)
})

const formatFailRate = (rate) => {
  if (rate === null || rate === undefined || Number.isNaN(Number(rate))) return '未知'
  return `${Number(rate).toFixed(1)}%`
}

const getFailRateClass = (rate) => {
  if (rate === null || rate === undefined) return 'bg-surface-muted text-fg-muted'
  const percentage = Number(rate)
  if (percentage <= 10) return 'bg-success-soft text-success'
  if (percentage <= 20) return 'bg-brand-soft text-brand'
  if (percentage <= 30) return 'bg-warning-soft text-warning'
  return 'bg-danger-soft text-danger'
}

const getFailRateTextClass = (rate) => {
  if (rate === null || rate === undefined) return 'text-fg-muted'
  const percentage = Number(rate)
  if (percentage <= 10) return 'text-success'
  if (percentage <= 20) return 'text-brand'
  if (percentage <= 30) return 'text-warning'
  return 'text-danger'
}

const getFailRateLevelText = (rate) => {
  if (rate === null || rate === undefined) return '暂无数据'
  const percentage = Number(rate)
  if (percentage <= 10) return '较低（常规通过率较高）'
  if (percentage <= 20) return '中等（需要认真复习）'
  if (percentage <= 30) return '偏高（建议提前准备）'
  return '较高（重点关注，切勿裸考）'
}

const extractCleanCourseKeyword = (name = '') => {
  return String(name)
    .replace(/[（(][^）)]*[）)]/g, '')
    .trim() || String(name).trim()
}

const buildFallbackKeywords = (raw) => {
  const candidates = []
  const trimmed = raw.trim()
  if (!trimmed) return candidates

  const alias = COURSE_ALIAS_MAP[trimmed] || COURSE_ALIAS_MAP[trimmed.toLowerCase()]
  if (alias && alias !== trimmed) {
    candidates.push(alias)
  }

  // 全角括号与半角括号互转
  if (/[（）]/.test(trimmed)) {
    candidates.push(trimmed.replace(/（/g, '(').replace(/）/g, ')'))
  } else if (/[()]/.test(trimmed)) {
    candidates.push(trimmed.replace(/\(/g, '（').replace(/\)/g, '）'))
  }

  // 去掉括号及其内容兜底
  const stripped = extractCleanCourseKeyword(trimmed)
  if (stripped && stripped !== trimmed) {
    candidates.push(stripped)
  }

  return Array.from(new Set(candidates))
}

const loadSearchHistory = () => {
  try {
    const saved = Taro.getStorageSync(SEARCH_HISTORY_KEY)
    if (Array.isArray(saved)) {
      searchHistory.value = saved.filter(Boolean).slice(0, MAX_HISTORY)
    }
  } catch (error) {
    console.error('加载挂科率搜索历史失败:', error)
  }
}

const saveSearchHistory = (keyword) => {
  const clean = keyword.trim()
  if (!clean) return
  const next = [clean, ...searchHistory.value.filter((item) => item !== clean)].slice(0, MAX_HISTORY)
  searchHistory.value = next
  try {
    Taro.setStorageSync(SEARCH_HISTORY_KEY, next)
  } catch (error) {
    console.error('保存挂科率搜索历史失败:', error)
  }
}

const clearSearchHistory = () => {
  searchHistory.value = []
  try {
    Taro.removeStorageSync(SEARCH_HISTORY_KEY)
  } catch (error) {
    console.error('清空搜索历史失败:', error)
  }
}

const loadRandomData = async () => {
  const seq = ++requestSeq
  loading.value = true
  loadError.value = false
  totalCount.value = 0
  hasMore.value = false

  try {
    const result = await failRateAPI.getRandom()
    if (seq !== requestSeq) return
    failRateList.value = result?.list || []
  } catch (error) {
    if (seq !== requestSeq) return
    console.error('获取随机挂科率数据失败:', error)
    loadError.value = true
    failRateList.value = []
  } finally {
    if (seq === requestSeq) {
      loading.value = false
    }
  }
}

const loadRankingData = async () => {
  const seq = ++requestSeq
  loading.value = true
  failRateList.value = []
  loadError.value = false
  totalCount.value = 0
  hasMore.value = false

  try {
    const result = await failRateAPI.search({
      keyword: '',
      page: 1,
      size: RANKING_LIMIT
    })
    if (seq !== requestSeq) return

    const list = (result?.list || []).slice(0, RANKING_LIMIT)
    failRateList.value = list
    currentPage.value = 1
  } catch (error) {
    if (seq !== requestSeq) return
    console.error('获取挂科率榜单失败:', error)
    loadError.value = true
    failRateList.value = []
  } finally {
    if (seq === requestSeq) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

const searchFailRate = async (keyword, page = 1) => {
  const seq = ++requestSeq
  if (page === 1) {
    loading.value = true
    failRateList.value = []
    loadError.value = false
    selectedSemester.value = ''
    matchedFallbackKeyword.value = ''
    effectiveQueryKeyword.value = keyword
  } else {
    loadingMore.value = true
  }

  try {
    const queryTerm = page === 1 ? keyword : effectiveQueryKeyword.value
    let result = await failRateAPI.search({
      keyword: queryTerm,
      page,
      size: PAGE_SIZE
    })
    if (seq !== requestSeq) return

    let newData = result?.list || []
    let total = Number(result?.total ?? 0)

    // 第一页直接查无结果时，尝试常用简称/括号归一化回退搜索
    if (page === 1 && newData.length === 0) {
      const fallbacks = buildFallbackKeywords(keyword)
      for (const candidate of fallbacks) {
        const retryRes = await failRateAPI.search({
          keyword: candidate,
          page: 1,
          size: PAGE_SIZE
        })
        if (seq !== requestSeq) return
        const retryList = retryRes?.list || []
        if (retryList.length > 0) {
          result = retryRes
          newData = retryList
          total = Number(retryRes?.total ?? retryList.length)
          effectiveQueryKeyword.value = candidate
          matchedFallbackKeyword.value = candidate
          break
        }
      }
    }

    totalCount.value = total
    if (page === 1) {
      failRateList.value = newData
      if (newData.length > 0) {
        saveSearchHistory(keyword)
      }
    } else {
      failRateList.value = [...failRateList.value, ...newData]
    }

    currentPage.value = page
    hasMore.value = total > 0 ? failRateList.value.length < total : newData.length >= PAGE_SIZE
  } catch (error) {
    if (seq !== requestSeq) return
    console.error('搜索挂科率数据失败:', error)
    if (page === 1) {
      loadError.value = true
      failRateList.value = []
    }
  } finally {
    if (seq === requestSeq) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

const loadCurrentBrowseMode = () => {
  if (browseMode.value === 'ranking') {
    loadRankingData()
  } else {
    loadRandomData()
  }
}

const switchBrowseMode = (mode) => {
  if (browseMode.value === mode && failRateList.value.length > 0 && !loadError.value) return
  browseMode.value = mode
  currentPage.value = 1
  loadCurrentBrowseMode()
}

const refreshRandom = () => {
  if (loading.value) return
  loadRandomData()
}

const onSearchFocus = () => {
  if (authStore.isLoggedIn) {
    showSearchPanel.value = true
  }
}

const closeSearchPanel = () => {
  showSearchPanel.value = false
}

const onSearchInput = (e) => {
  const val = e.detail.value
  searchKeyword.value = val
  // 仅当输入框完全删空且处于搜索态时自动切回默认榜单，打字过程不清空列表
  if (!val.trim() && isSearchMode.value) {
    isSearchMode.value = false
    activeKeyword.value = ''
    effectiveQueryKeyword.value = ''
    matchedFallbackKeyword.value = ''
    selectedSemester.value = ''
    currentPage.value = 1
    loadCurrentBrowseMode()
  }
}

const handleSearch = () => {
  const kw = searchKeyword.value.trim()
  if (!kw) {
    Taro.showToast({
      title: '请输入课程名称',
      icon: 'none'
    })
    return
  }
  showSearchPanel.value = false
  isSearchMode.value = true
  activeKeyword.value = kw
  currentPage.value = 1
  searchFailRate(kw, 1)
}

const quickSearch = (keyword) => {
  searchKeyword.value = keyword
  handleSearch()
}

const clearSearch = () => {
  searchKeyword.value = ''
  if (!isSearchMode.value) return
  showSearchPanel.value = false
  isSearchMode.value = false
  activeKeyword.value = ''
  effectiveQueryKeyword.value = ''
  matchedFallbackKeyword.value = ''
  selectedSemester.value = ''
  currentPage.value = 1
  loadCurrentBrowseMode()
}

const retryLoad = () => {
  if (isSearchMode.value && activeKeyword.value) {
    searchFailRate(activeKeyword.value, 1)
  } else {
    loadCurrentBrowseMode()
  }
}

const loadMore = () => {
  if (loading.value || loadingMore.value || !hasMore.value) return
  if (isSearchMode.value && effectiveQueryKeyword.value) {
    const nextPage = currentPage.value + 1
    searchFailRate(activeKeyword.value, nextPage)
  }
}

const openCourseAction = (item) => {
  selectedCourse.value = item
}

const goToMaterialsForCourse = (courseName) => {
  const kw = extractCleanCourseKeyword(courseName)
  selectedCourse.value = null
  Taro.navigateTo({
    url: `/pages/materials/index?keyword=${encodeURIComponent(kw)}`
  })
}

const copyCourseName = (courseName) => {
  if (!courseName) return
  Taro.setClipboardData({
    data: courseName,
    success: () => {
      selectedCourse.value = null
      Taro.showToast({
        title: '课程名已复制',
        icon: 'success',
        duration: 1500
      })
    }
  })
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

const initPageData = () => {
  if (!authStore.isLoggedIn) return
  initialLoaded = true

  const instance = Taro.getCurrentInstance()
  const paramKeyword = instance.router?.params?.keyword
    ? decodeURIComponent(instance.router.params.keyword).trim()
    : ''

  if (paramKeyword) {
    searchKeyword.value = paramKeyword
    handleSearch()
  } else {
    loadCurrentBrowseMode()
  }
}

onMounted(() => {
  loadSearchHistory()
  initPageData()
})

Taro.useDidShow(() => {
  if (authStore.isLoggedIn && !initialLoaded) {
    initPageData()
  }
})

Taro.useShareAppMessage(() => {
  if (isSearchMode.value && activeKeyword.value) {
    return {
      title: `「${activeKeyword.value}」挂科率查询 - 江理一起来学`,
      path: `/pages/failrate/index?keyword=${encodeURIComponent(activeKeyword.value)}`
    }
  }
  return {
    title: '课程挂科率查询 - 江理一起来学',
    path: '/pages/failrate/index'
  }
})

Taro.useShareTimeline(() => {
  if (isSearchMode.value && activeKeyword.value) {
    return {
      title: `「${activeKeyword.value}」挂科率查询 - 江理一起来学`,
      query: `keyword=${encodeURIComponent(activeKeyword.value)}`
    }
  }
  return {
    title: '课程挂科率查询 - 江理一起来学'
  }
})
</script>
