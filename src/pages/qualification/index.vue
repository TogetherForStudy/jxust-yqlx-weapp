<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <!-- 未登录引导 -->
    <view v-if="!authStore.isLoggedIn" class="flex-1 flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-award w-12 h-12 text-brand block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-base block">登录后查看考级考证</text>
        <text class="text-fg-subtle text-xs mt-1.5 block">支持常见考级与年度职业资格考试时间查询</text>
        <view
          @tap="goToLogin"
          class="mt-5 bg-brand text-white rounded-xl py-2.5 px-6 inline-flex items-center justify-center active:opacity-90"
        >
          <text class="i-lucide-log-in w-4 h-4 mr-1.5"></text>
          <text class="text-sm font-medium">立即登录</text>
        </view>
      </view>
    </view>

    <template v-else>
      <!-- 顶部固定 Tab + 职业资格筛选区 -->
      <view class="relative z-10 bg-surface px-4 pt-2.5 pb-2.5 border-b border-line shadow-xs shrink-0 flex flex-col gap-2.5">
        <view class="grid grid-cols-2 gap-1 bg-surface-muted p-1 rounded-xl">
          <view
            v-for="tab in topTabs"
            :key="tab.key"
            @tap="switchTab(tab.key)"
            :class="[
              'h-8 rounded-lg flex items-center justify-center gap-1 text-xs transition-colors',
              activeTab === tab.key
                ? 'bg-surface text-brand font-semibold shadow-xs'
                : 'text-fg-muted font-medium'
            ]"
          >
            <text class="leading-none">{{ tab.label }}</text>
            <text
              v-if="!pageLoading"
              class="leading-none tabular-nums"
              :class="activeTab === tab.key ? 'text-brand opacity-80' : 'text-fg-subtle'"
            >
              {{ tab.key === TEST_TAB ? testList.length : qualificationList.length }}
            </text>
          </view>
        </view>

        <!-- 职业资格搜索 + 分类筛选（仅在职业资格 Tab 且有数据时显示） -->
        <template v-if="activeTab === QUALIFICATION_TAB && !pageLoading && qualificationList.length > 0">
          <view class="flex items-center gap-2 bg-surface-muted rounded-lg px-3 h-9">
            <text class="i-lucide-search text-fg-subtle w-4 h-4 shrink-0"></text>
            <input
              v-model="qualKeyword"
              placeholder="搜索证书名称（如教资、造价、会计）"
              class="flex-1 bg-transparent text-sm outline-none h-full"
              confirm-type="search"
            />
            <view
              v-if="qualKeyword"
              @tap="qualKeyword = ''"
              class="flex h-full items-center px-1 active:opacity-60"
            >
              <text class="i-lucide-x text-fg-subtle w-4 h-4"></text>
            </view>
          </view>

          <scroll-view
            v-if="qualCategories.length > 2"
            :scroll-x="true"
            class="w-full whitespace-nowrap"
            :enhanced="true"
            :show-scrollbar="false"
          >
            <view class="inline-flex items-center gap-1.5 py-0.5">
              <view
                v-for="cat in qualCategories"
                :key="cat"
                @tap="activeQualCategory = cat"
                :class="[
                  'px-2.5 h-7 rounded-full text-xs flex items-center transition-colors shrink-0',
                  activeQualCategory === cat
                    ? 'bg-brand text-white font-medium'
                    : 'bg-surface-muted text-fg-muted active:bg-line'
                ]"
              >
                <text class="leading-none">{{ cat }}</text>
              </view>
            </view>
          </scroll-view>
        </template>
      </view>

      <!-- 主滚动内容区 -->
      <scroll-view :scroll-y="true" :scroll-top="scrollTop" class="flex-1 h-[1px]">
        <view
          class="p-4 flex flex-col gap-3"
          style="padding-bottom: calc(20px + env(safe-area-inset-bottom));"
        >
          <!-- 加载中 -->
          <view v-if="pageLoading" class="bg-surface rounded-2xl py-16 text-center shadow-sm">
            <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-2.5"></view>
            <text class="text-fg-muted text-sm block">正在加载考级考证数据...</text>
          </view>

          <!-- 加载失败（带重试） -->
          <view v-else-if="activeError" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
            <text class="i-lucide-alert-circle w-10 h-10 text-danger block mx-auto mb-2.5"></text>
            <text class="text-fg font-medium text-sm block">{{ activeError }}</text>
            <text class="text-fg-subtle text-xs mt-1 block">请检查网络后重试</text>
            <view
              @tap="loadPageData"
              class="mt-4 inline-flex items-center gap-1.5 bg-brand text-white px-4 py-2 rounded-xl text-xs font-medium active:opacity-90"
            >
              <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
              <text>重新加载</text>
            </view>
          </view>

          <!-- 考级考试 -->
          <template v-else-if="activeTab === TEST_TAB">
            <view v-if="testList.length === 0" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
              <text class="text-fg-muted text-sm">暂无考级考试数据</text>
            </view>

            <template v-else>
              <view
                v-for="item in testList"
                :key="item.id"
                class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-2"
              >
                <text class="text-base font-semibold text-fg leading-snug" :user-select="true">
                  {{ item.name }}
                </text>
                <view
                  v-if="item.displayDate"
                  class="inline-flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-warning-soft text-warning text-xs font-medium"
                >
                  <text class="i-lucide-calendar w-3.5 h-3.5 shrink-0 mt-0.5"></text>
                  <text class="leading-snug flex-1" :user-select="true">{{ item.displayDate }}</text>
                </view>
                <text class="text-sm leading-relaxed text-fg-muted block" :user-select="true">
                  {{ item.intro || '暂无介绍' }}
                </text>
              </view>
            </template>
          </template>

          <!-- 职业资格 -->
          <template v-else>
            <view v-if="qualificationMeta.title" class="px-1 flex items-center justify-between gap-2 text-xs text-fg-subtle">
              <text class="truncate flex-1">{{ qualificationMeta.title }}</text>
              <text class="shrink-0 tabular-nums">{{ filteredQualifications.length }} 项</text>
            </view>

            <view v-if="filteredQualifications.length === 0" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
              <text class="i-lucide-search-x w-10 h-10 text-fg-subtle block mx-auto mb-2.5"></text>
              <text class="text-fg-muted text-sm block">
                {{ qualKeyword.trim() ? `未找到包含「${qualKeyword.trim()}」的职业资格` : '暂无职业资格数据' }}
              </text>
              <view
                v-if="qualKeyword.trim() || activeQualCategory !== ALL_CATEGORY"
                @tap="resetQualFilters"
                class="mt-4 inline-block px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium"
              >
                重置筛选
              </view>
            </view>

            <template v-else>
              <view
                v-for="item in filteredQualifications"
                :key="item.id"
                class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-2"
              >
                <!-- 标题 + 右上角紧凑分类胶囊（消灭原大片留白） -->
                <view class="flex items-start justify-between gap-2.5">
                  <text class="text-base font-semibold text-fg leading-snug flex-1 min-w-0" :user-select="true">
                    {{ item.name }}
                  </text>
                  <view class="px-2 py-0.5 rounded-md bg-brand-soft text-brand text-xs font-medium shrink-0">
                    {{ item.category || '职业资格' }}
                  </view>
                </view>

                <!-- 考试时间 -->
                <view class="flex items-center gap-1.5 text-xs text-fg-muted">
                  <text class="i-lucide-calendar w-3.5 h-3.5 text-fg-subtle shrink-0"></text>
                  <text class="leading-snug tabular-nums" :user-select="true">
                    {{ item.displayDate || '时间待更新' }}
                  </text>
                </view>

                <!-- 子级考试安排 -->
                <view v-if="item.children.length > 0" class="rounded-xl bg-page px-3 py-2 flex flex-col">
                  <view
                    v-for="(child, childIndex) in item.children"
                    :key="`${item.id}-${child.name}-${childIndex}`"
                    class="flex items-start justify-between gap-3 py-1.5"
                    :class="childIndex > 0 ? 'border-t border-line' : ''"
                  >
                    <text class="min-w-0 flex-1 text-xs font-medium leading-snug text-fg" :user-select="true">
                      {{ child.name }}
                    </text>
                    <text class="shrink-0 text-xs leading-snug text-fg-subtle tabular-nums" :user-select="true">
                      {{ child.displayDate || '时间待更新' }}
                    </text>
                  </view>
                </view>
              </view>
            </template>
          </template>
        </view>
      </scroll-view>
    </template>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { useAuthStore } from '../../stores/auth'
import { computed, nextTick, onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'
import { configAPI } from '../../api/index'

const themeStore = useThemePage()
const authStore = useAuthStore()

const TEST_TAB = 'tests'
const QUALIFICATION_TAB = 'qualifications'
const ALL_CATEGORY = '全部'

const topTabs = [
  { key: TEST_TAB, label: '考级考试' },
  { key: QUALIFICATION_TAB, label: '职业资格' },
]

const activeTab = ref(TEST_TAB)
const pageLoading = ref(true)
const sectionErrors = ref({
  tests: '',
  qualifications: '',
})
const testList = ref([])
const qualificationMeta = ref({
  title: '',
  year: '',
  updatedAt: '',
})
const qualificationList = ref([])
const qualKeyword = ref('')
const activeQualCategory = ref(ALL_CATEGORY)
const scrollTop = ref(0)
let initialLoaded = false

const parseConfigValue = (payload, fallback) => {
  if (payload === null || payload === undefined || payload === '') return fallback
  if (typeof payload === 'string') {
    try {
      return JSON.parse(payload)
    } catch (error) {
      console.warn('parse qualification config error', error)
      return fallback
    }
  }
  return payload
}

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '')

const normalizeTestList = (payload) => {
  if (!Array.isArray(payload)) return []
  return payload
    .map((item, index) => ({
      id: item?.id ?? index + 1,
      name: normalizeText(item?.name) || `考试 ${index + 1}`,
      displayDate: normalizeText(item?.displayDate),
      intro: normalizeText(item?.intro),
    }))
    .filter((item) => item.name)
}

const normalizeQualificationChildren = (children) => {
  if (!Array.isArray(children)) return []
  return children
    .map((child) => ({
      name: normalizeText(child?.name),
      displayDate: normalizeText(child?.displayDate),
    }))
    .filter((child) => child.name)
}

const resolveQualificationDisplayDate = (item) => {
  if (item.displayDate) return item.displayDate
  if (item.children.length > 0) {
    const childDates = item.children.map((child) => child.displayDate).filter(Boolean)
    if (childDates.length > 0) return childDates.join(' / ')
  }
  return ''
}

const normalizeQualificationPayload = (payload) => {
  const source = Array.isArray(payload) ? { items: payload } : (payload || {})
  const items = Array.isArray(source.items)
    ? source.items
    : Array.isArray(source.data)
      ? source.data
      : []

  return {
    meta: {
      title: normalizeText(source?.meta?.title),
      year: source?.meta?.year ?? '',
      updatedAt: normalizeText(source?.meta?.updatedAt),
    },
    items: items
      .map((item, index) => {
        const normalized = {
          id: item?.id ?? index + 1,
          name: normalizeText(item?.name) || `职业资格 ${index + 1}`,
          category: normalizeText(item?.category),
          displayDate: normalizeText(item?.displayDate),
          children: normalizeQualificationChildren(item?.children),
        }
        normalized.displayDate = resolveQualificationDisplayDate(normalized)
        return normalized
      })
      .filter((item) => item.name),
  }
}

const qualCategories = computed(() => {
  const cats = new Set()
  qualificationList.value.forEach((item) => {
    if (item.category) cats.add(item.category)
  })
  return [ALL_CATEGORY, ...Array.from(cats)]
})

const filteredQualifications = computed(() => {
  const kw = qualKeyword.value.trim().toLowerCase()
  return qualificationList.value.filter((item) => {
    if (activeQualCategory.value !== ALL_CATEGORY && item.category !== activeQualCategory.value) {
      return false
    }
    if (!kw) return true
    return (
      item.name.toLowerCase().includes(kw)
      || item.category.toLowerCase().includes(kw)
      || item.children.some((c) => c.name.toLowerCase().includes(kw))
    )
  })
})

const activeError = computed(() => (
  activeTab.value === TEST_TAB ? sectionErrors.value.tests : sectionErrors.value.qualifications
))

const switchTab = async (key) => {
  if (activeTab.value === key) return
  activeTab.value = key
  scrollTop.value = 1
  await nextTick()
  scrollTop.value = 0
}

const resetQualFilters = () => {
  qualKeyword.value = ''
  activeQualCategory.value = ALL_CATEGORY
}

const loadPageData = async () => {
  if (!authStore.isLoggedIn) {
    pageLoading.value = false
    return
  }
  initialLoaded = true
  pageLoading.value = true
  sectionErrors.value = { tests: '', qualifications: '' }

  try {
    const [testResult, qualificationResult] = await Promise.allSettled([
      configAPI.getConfig('testList'),
      configAPI.getConfig('qualificationList'),
    ])

    if (testResult.status === 'fulfilled') {
      const parsed = parseConfigValue(testResult.value?.value ?? testResult.value, [])
      testList.value = normalizeTestList(parsed)
    } else {
      console.error('load testList error', testResult.reason)
      testList.value = []
      sectionErrors.value.tests = '考级考试数据加载失败，请稍后重试'
    }

    if (qualificationResult.status === 'fulfilled') {
      const parsed = parseConfigValue(qualificationResult.value?.value ?? qualificationResult.value, {})
      const normalized = normalizeQualificationPayload(parsed)
      qualificationMeta.value = normalized.meta
      qualificationList.value = normalized.items
    } else {
      console.error('load qualificationList error', qualificationResult.reason)
      qualificationMeta.value = { title: '', year: '', updatedAt: '' }
      qualificationList.value = []
      sectionErrors.value.qualifications = '职业资格数据加载失败，请稍后重试'
    }
  } finally {
    pageLoading.value = false
  }
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

onMounted(async () => {
  await loadPageData()
})

Taro.useDidShow(() => {
  if (authStore.isLoggedIn && !initialLoaded) {
    loadPageData()
  }
})

Taro.useShareAppMessage(() => ({
  title: '考级考证时间表 - 江理一起来学',
  path: '/pages/qualification/index',
}))

Taro.useShareTimeline(() => ({
  title: '考级考证时间表 - 江理一起来学',
}))
</script>
