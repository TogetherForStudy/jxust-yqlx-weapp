<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="pullDownTextStyle"
  />
  <view class="min-h-screen bg-page text-fg" :class="[themeStore.rootClass]">
    <!-- 顶部搜索 + 分类筛选 -->
    <view class="bg-surface px-4 pt-3 pb-3 border-b border-line space-y-3">
      <!-- 搜索框 -->
      <view class="flex items-center gap-2 px-3 h-9 rounded-xl bg-page">
        <text class="i-lucide-search w-4 h-4 text-fg-subtle shrink-0"></text>
        <input
          class="flex-1 text-sm text-fg bg-transparent"
          placeholder="搜索课程、题型或关键词"
          :value="searchKeyword"
          confirm-type="search"
          @input="onSearchInput"
        />
        <view
          v-if="searchKeyword"
          class="w-6 h-6 flex items-center justify-center rounded-full text-fg-subtle active:bg-surface-muted shrink-0"
          @tap="clearSearch"
        >
          <text class="i-lucide-x w-3.5 h-3.5"></text>
        </view>
      </view>

      <!-- 分类筛选标签 -->
      <view v-if="categories.length > 0" class="flex flex-wrap items-center gap-2">
        <view
          :class="[
            'px-3.5 py-1 rounded-full text-xs transition-colors whitespace-nowrap',
            selectedCategory === 'all'
              ? 'bg-brand text-white font-medium'
              : 'bg-surface-muted text-fg'
          ]"
          @tap="selectCategory('all')"
        >
          全部
        </view>
        <view
          v-for="category in categories"
          :key="category"
          :class="[
            'px-3.5 py-1 rounded-full text-xs transition-colors whitespace-nowrap',
            selectedCategory === category
              ? 'bg-brand text-white font-medium'
              : 'bg-surface-muted text-fg'
          ]"
          @tap="selectCategory(category)"
        >
          {{ category }}
        </view>
      </view>
    </view>

    <view class="p-4 space-y-4" style="padding-bottom: calc(20px + env(safe-area-inset-bottom));">
      <!-- 下拉刷新轻量指示条 -->
      <view
        v-if="refreshing"
        class="flex items-center justify-center gap-1.5 py-1 text-xs text-fg-muted"
      >
        <text class="i-lucide-refresh-cw w-3.5 h-3.5 text-brand animate-spin"></text>
        <text>正在刷新题库...</text>
      </view>

      <!-- 继续上次复习快捷卡（搜索时隐藏，聚焦搜索结果） -->
      <view
        v-if="!loading && !hasSearchKeyword && recentSession"
        class="bg-surface rounded-2xl p-4 shadow-sm active:scale-[0.98] transition-transform duration-150"
        @tap="openRecentSession"
      >
        <view class="flex items-center justify-between gap-2">
          <view class="flex items-center gap-1.5">
            <text class="i-lucide-history w-4 h-4 text-brand"></text>
            <text class="text-xs font-medium text-brand">继续上次复习</text>
          </view>
          <text class="text-xs text-fg-subtle whitespace-nowrap">
            {{ recentSession.modeLabel }} · {{ recentSession.current }}/{{ recentSession.total }}
          </text>
        </view>
        <view class="mt-2 flex items-center justify-between gap-3">
          <view class="flex items-center gap-2 flex-1 min-w-0">
            <ProgressRing :percent="recentSession.percent" size="md" />
            <text class="text-base font-semibold text-fg flex-1 min-w-0 truncate">
              {{ recentSession.project.name || recentSession.project.title }}
            </text>
          </view>
          <view class="px-3.5 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium whitespace-nowrap shrink-0">
            继续刷题
          </view>
        </view>
      </view>

      <view v-if="loading" class="space-y-3">
        <view
          v-for="skeleton in 3"
          :key="`skeleton-${skeleton}`"
          class="bg-surface rounded-2xl p-4 shadow-sm animate-pulse"
        >
          <view class="h-4 bg-line rounded w-1/2 mb-3"></view>
          <view class="h-3 bg-surface-muted rounded w-full mb-2"></view>
          <view class="h-3 bg-surface-muted rounded w-5/6"></view>
        </view>
      </view>

      <view v-else-if="loadError" class="bg-surface rounded-2xl p-8 shadow-sm text-center space-y-3">
        <view class="text-sm text-fg-muted">题库列表加载失败，请检查网络后重试</view>
        <view
          class="inline-flex items-center justify-center px-5 py-2 rounded-full bg-brand text-white text-sm font-medium active:opacity-90"
          @tap="retryLoad"
        >
          重新加载
        </view>
      </view>

      <view v-else-if="filteredProjects.length === 0" class="text-center text-fg-subtle pt-12 space-y-3">
        <view class="text-sm">
          {{ hasActiveFilter ? '没有找到匹配的题库' : '暂无可用项目，稍后再试' }}
        </view>
        <view
          v-if="hasActiveFilter"
          class="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium"
          @tap="resetFilters"
        >
          查看全部题库
        </view>
      </view>

      <view v-else class="space-y-3">
        <view
          v-for="project in filteredProjects"
          :key="project.id"
          class="bg-surface rounded-2xl p-4 shadow-sm active:scale-[0.98] transition-transform duration-150"
          @tap="openProject(project)"
        >
          <view class="flex justify-between gap-4">
            <view class="flex-1 min-w-0">
              <view class="flex items-start gap-2">
                <ProgressRing
                  v-if="getProjectLocalState(project.id).latestProgress"
                  :percent="getProjectLocalState(project.id).percent"
                  size="md"
                  class="mt-1"
                />
                <text class="text-base font-semibold text-fg leading-snug flex-1 min-w-0">
                  {{ project.name || project.title }}
                </text>
              </view>
              <view
                v-if="project.user_count != null && project.usage_count != null"
                class="mt-1 text-xs text-fg-muted"
              >
                {{ project.user_count }} 人已刷 {{ project.usage_count }} 题
              </view>
              <!-- 个人复习进度、最佳成绩 & 错题数徽标 -->
              <view
                v-if="getProjectLocalState(project.id).hasAny"
                class="mt-2 flex flex-wrap items-center gap-1.5"
              >
                <view
                  v-if="getProjectLocalState(project.id).latestProgress"
                  class="px-2 py-0.5 rounded-full text-xs bg-brand-soft text-brand whitespace-nowrap"
                >
                  {{ getProjectLocalState(project.id).progressLabel }}
                </view>
                <view
                  v-if="getProjectLocalState(project.id).scoreCount > 0"
                  class="px-2 py-0.5 rounded-full text-xs bg-success-soft text-success whitespace-nowrap"
                >
                  最高 {{ getProjectLocalState(project.id).bestAccuracy }}%
                </view>
                <view
                  v-if="getProjectLocalState(project.id).wrongCount > 0"
                  class="px-2 py-0.5 rounded-full text-xs bg-warning-soft text-warning whitespace-nowrap"
                >
                  错题 {{ getProjectLocalState(project.id).wrongCount }}
                </view>
              </view>
            </view>
            <view class="text-right shrink-0">
              <view class="text-xs text-fg-subtle">题量</view>
              <text class="text-lg font-semibold text-brand">
                {{ project.question_count || project.total || '--' }}
              </text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { ref, onMounted, computed } from "vue";
import Taro from "@tarojs/taro";
import { questionsAPI, configAPI } from "../../api";
import ProgressRing from "./components/ProgressRing.vue";
import {
  loadProjectProgressList,
  loadWrongBookIds,
  getProjectScoreSummary,
  getProgressPercent,
  getProgressShortLabel,
  buildQueryString,
} from "./storage";

const themeStore = useThemePage();
// 浅色背景配深色加载圆点、深色背景配浅色加载圆点，避免下拉刷新圆点隐身
const pullDownTextStyle = computed(() => (themeStore.isDark ? 'light' : 'dark'));

const loading = ref(true);
const refreshing = ref(false);
const loadError = ref(false);
const projects = ref([]);
const categories = ref([]);
const selectedCategory = ref('all');
const searchKeyword = ref('');
const localStateMap = ref({});

const hasSearchKeyword = computed(() => Boolean(searchKeyword.value.trim()));
const hasActiveFilter = computed(
  () => selectedCategory.value !== 'all' || hasSearchKeyword.value
);

const matchProjectCategory = (projectName) => {
  if (!projectName) return null;
  for (const category of categories.value) {
    if (projectName.startsWith(category)) {
      return category;
    }
  }
  return null;
};

const filteredProjects = computed(() => {
  let list = projects.value;
  if (selectedCategory.value !== 'all') {
    list = list.filter((project) => {
      const projectName = project.name || project.title || '';
      return matchProjectCategory(projectName) === selectedCategory.value;
    });
  }
  const kw = searchKeyword.value.trim().toLowerCase();
  if (kw) {
    list = list.filter((project) => {
      const name = String(project.name || project.title || '').toLowerCase();
      const desc = String(project.description || '').toLowerCase();
      return name.includes(kw) || desc.includes(kw);
    });
  }
  return list;
});

const onSearchInput = (event) => {
  searchKeyword.value = event.detail?.value || '';
};

const clearSearch = () => {
  searchKeyword.value = '';
};

const resetFilters = () => {
  selectedCategory.value = 'all';
  searchKeyword.value = '';
};

const readLocalProgressForProject = (projectId) => {
  const list = loadProjectProgressList(projectId);
  const latestProgress = list[0] || null;
  const wrongCount = loadWrongBookIds(projectId).length;
  const scoreSummary = getProjectScoreSummary(projectId);

  if (!latestProgress) {
    return {
      hasAny: wrongCount > 0 || scoreSummary.count > 0,
      latestProgress: null,
      wrongCount,
      scoreCount: scoreSummary.count,
      bestAccuracy: scoreSummary.bestAccuracy,
      percent: 0,
      progressLabel: '',
    };
  }

  const total = latestProgress.questionIds.length;
  const current = Math.min((latestProgress.currentIndex ?? 0) + 1, total);
  const percent = getProgressPercent(latestProgress);
  const shortLabel = getProgressShortLabel(latestProgress.type);

  return {
    hasAny: true,
    latestProgress,
    wrongCount,
    scoreCount: scoreSummary.count,
    bestAccuracy: scoreSummary.bestAccuracy,
    current,
    total,
    percent,
    modeLabel: shortLabel,
    progressLabel: `${shortLabel} ${current}/${total}`,
  };
};

const refreshLocalStates = () => {
  const nextMap = {};
  for (const project of projects.value) {
    if (project?.id) {
      nextMap[project.id] = readLocalProgressForProject(project.id);
    }
  }
  localStateMap.value = nextMap;
};

const getProjectLocalState = (projectId) => {
  return (
    localStateMap.value[projectId] || {
      hasAny: false,
      latestProgress: null,
      wrongCount: 0,
      scoreCount: 0,
      bestAccuracy: 0,
      percent: 0,
      progressLabel: '',
    }
  );
};

const recentSession = computed(() => {
  let best = null;
  for (const project of projects.value) {
    const state = localStateMap.value[project.id];
    if (!state?.latestProgress) continue;
    const ts = Number(state.latestProgress.timestamp || 0);
    if (!best || ts > best.timestamp) {
      best = {
        project,
        type: state.latestProgress.type,
        modeLabel: state.modeLabel,
        current: state.current,
        total: state.total,
        percent: state.percent,
        timestamp: ts,
      };
    }
  }
  return best;
});

const normalizeProjects = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.data)) return raw.data;
  if (Array.isArray(raw.projects)) return raw.projects;
  if (Array.isArray(raw.items)) return raw.items;
  return [];
};

const fetchCategories = async () => {
  try {
    const res = await configAPI.getConfig('QMFX_PIX');
    let categoryData = null;

    if (Array.isArray(res)) {
      categoryData = res;
    } else if (typeof res === 'string') {
      categoryData = JSON.parse(res);
    } else if (res && typeof res === 'object') {
      categoryData = Object.prototype.hasOwnProperty.call(res, 'value') ? res.value : res;
      if (typeof categoryData === 'string') {
        categoryData = JSON.parse(categoryData);
      }
    }

    if (Array.isArray(categoryData)) {
      categories.value = categoryData;
    } else {
      console.warn('QMFX_PIX配置格式不正确，应为JSON数组');
      categories.value = [];
    }
  } catch (error) {
    console.error("Failed to load categories", error);
    categories.value = [];
  }
};

const fetchProjects = async ({ silent = false } = {}) => {
  if (!silent) {
    loading.value = true;
  }
  loadError.value = false;
  try {
    const res = await questionsAPI.getProjects();
    projects.value = normalizeProjects(res);
    refreshLocalStates();
    return true;
  } catch (error) {
    console.error("Failed to load projects", error);
    if (!silent) {
      projects.value = [];
      loadError.value = true;
    }
    return false;
  } finally {
    if (!silent) {
      loading.value = false;
    }
  }
};

const retryLoad = async () => {
  await Promise.all([fetchCategories(), fetchProjects()]);
};

const selectCategory = (category) => {
  selectedCategory.value = category;
};

const buildDetailUrl = (project, extra = {}) => {
  const query = buildQueryString({
    id: project.id,
    name: project.name || project.title || "期末刷题项目",
    desc: project.description || "",
    version: project.version ?? "0",
    total: project.question_count || project.total || "",
    ...extra,
  });
  return `/pages/final-review/detail/index?${query}`;
};

const openProject = (project) => {
  if (!project?.id) {
    Taro.showToast({ title: '项目数据异常', icon: 'none' });
    return;
  }
  Taro.navigateTo({
    url: buildDetailUrl(project),
  });
};

const openRecentSession = () => {
  if (!recentSession.value?.project) return;
  Taro.navigateTo({
    url: buildDetailUrl(recentSession.value.project, {
      autoResume: recentSession.value.type,
    }),
  });
};

onMounted(async () => {
  await Promise.all([fetchCategories(), fetchProjects()]);
});

Taro.useDidShow(() => {
  if (projects.value.length > 0) {
    refreshLocalStates();
  }
});

Taro.usePullDownRefresh(async () => {
  refreshing.value = true;
  Taro.showNavigationBarLoading().catch(() => {});
  try {
    const [, ok] = await Promise.all([fetchCategories(), fetchProjects({ silent: true })]);
    Taro.showToast({
      title: ok ? '题库已刷新' : '刷新失败，请稍后重试',
      icon: 'none',
      duration: 1000,
    });
  } finally {
    refreshing.value = false;
    Taro.hideNavigationBarLoading().catch(() => {});
    Taro.stopPullDownRefresh();
  }
});

Taro.useShareAppMessage(() => ({
  title: '江理一起来学期末刷题',
  path: '/pages/final-review/index',
}));

Taro.useShareTimeline(() => ({
  title: '江理一起来学期末刷题',
  path: '/pages/final-review/index',
}));
</script>

<style scoped></style>
