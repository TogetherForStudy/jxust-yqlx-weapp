<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <!-- 搜索框 -->
    <view class="bg-surface p-4 z-10 shadow-sm">
      <view class="flex items-center bg-surface-muted rounded-lg px-3 py-2 h-10">
        <text class="i-lucide-search text-fg-subtle w-4 h-4 mr-2"></text>
        <input
          v-model="searchKeywords"
          class="flex-1 bg-transparent text-sm outline-none h-full"
          placeholder="搜索资料..."
          confirm-type="search"
          @focus="handleSearchFocus"
          @blur="handleSearchBlur"
          @confirm="handleSearch"
        />
        <!-- 搜索/返回按钮 -->
        <view
          v-if="searchKeywords === '' && searchFocused"
          class="text-brand text-sm"
          @tap="exitSearchMode"
        >
          关闭
        </view>
        <view
          v-else-if="searchKeywords !== ''"
          class="text-brand text-sm"
          @tap="handleSearch"
        >
          搜索
        </view>
      </view>
    </view>

    <!-- 搜索页面（历史搜索 + 热搜 + 热榜一起显示） -->
    <scroll-view
      v-if="searchFocused"
      :scroll-y="true"
      class="flex-1 bg-page"
    >

      <!-- 历史搜索 -->
      <view class="bg-surface p-4 mb-2">
        <view class="flex items-center justify-between mb-3">
          <text class="text-fg font-medium">搜索记录</text>
          <text
            v-if="searchHistory.length"
            class="text-xs text-fg-subtle active:text-fg-muted"
            @tap="clearSearchHistory"
          >
            清空
          </text>
        </view>

        <view v-if="searchHistory.length" class="flex flex-wrap gap-2">
          <view
            v-for="(keyword, index) in searchHistory"
            :key="index"
            class="flex items-center text-sm px-3 py-1.5 bg-surface-muted text-fg rounded-full active:bg-line"
            @tap="quickSearch(keyword)"
          >
            <text class="i-lucide-clock w-3 h-3 mr-1.5 text-fg-subtle"></text>
            <text>{{ keyword }}</text>
          </view>
        </view>

        <view v-else class="text-center">
          <text class="text-fg-subtle text-sm">暂无搜索历史</text>
        </view>
      </view>


      <!-- 资料热榜（带Tab切换） -->
      <view class="bg-surface mb-2">
        <!-- Tab切换 -->
        <view class="flex">
          <view
            :class="
              hotRankType === 0
                ? 'text-brand border-b-2 border-brand'
                : 'text-fg-muted'
            "
            class="flex-1 text-center py-3 font-medium text-sm"
            @tap="switchHotRankType(0)"
          >
            总榜
          </view>
          <view
            :class="
              hotRankType === 7
                ? 'text-brand border-b-2 border-brand'
                : 'text-fg-muted'
            "
            class="flex-1 text-center py-3 font-medium text-sm"
            @tap="switchHotRankType(7)"
          >
            近七天
          </view>
        </view>

        <!-- 榜单列表 -->
        <view v-if="hotRankMaterials.length">
          <view
            v-for="(item, index) in hotRankMaterials"
            :key="item.md5"
            class="px-4 py-3 border-b border-line active:bg-page"
            @tap="enterMaterial(item)"
          >
            <view class="flex items-start">
              <view
                :class="[
                  'w-6 h-6 flex items-center justify-center text-xs font-bold mr-3 shrink-0',
                  index < 3 ? 'bg-danger text-white rounded' : 'text-fg-subtle',
                ]"
              >
                {{ index + 1 }}
              </view>
              <view class="flex-1 min-w-0">
                <text class="text-fg font-medium text-sm break-all">{{
                  item.file_name
                }}</text>
                <view class="flex items-center mt-1 text-xs text-fg-subtle">
                  <text class="i-lucide-trending-up w-3 h-3 mr-1"></text>
                  <text>热度 {{ hotRankType === 0 ? item.total_hotness : item.period_hotness || 0 }}</text>
                  <text class="mx-2">·</text>
                  <text>{{ item.download_count || 0 }} 下载</text>
                </view>
                <view v-if="item.tags" class="flex flex-wrap gap-1 mt-1">
                  <text
                    v-for="tag in item.tags.split(',').slice(0, 3)"
                    :key="tag"
                    class="text-xs px-2 py-0.5 bg-surface-muted text-fg-muted rounded"
                  >
                    {{ tag.trim() }}
                  </text>
                </view>
              </view>
            </view>
          </view>
        </view>
        <view v-else class="text-center py-10">
          <text class="text-fg-subtle text-sm">暂无热榜数据</text>
        </view>
      </view>
    </scroll-view>

    <!-- 面包屑 -->
    <view v-if="!isSearchMode && !searchFocused" class="bg-surface px-4 py-3 flex items-center">
      <view class="flex-1 min-w-0 overflow-hidden">
        <scroll-view
          ref="breadcrumbScrollView"
          :scroll-x="true"
          :scroll-left="breadcrumbScrollLeft"
          :show-scrollbar="false"
          class="text-sm"
        >
          <view class="flex items-center space-x-2 whitespace-nowrap">
            <text class="text-brand shrink-0" @tap="navigateToRoot">
              江理一起来学
            </text>
            <template v-for="(item, index) in breadcrumb" :key="item.id">
              <text class="text-fg-subtle shrink-0">/</text>
              <text
                :class="
                  index === breadcrumb.length - 1
                    ? 'text-fg font-medium'
                    : 'text-brand'
                "
                class="shrink-0"
                @tap="navigateToBreadcrumb(index)"
              >
                {{ item.name }}
              </text>
            </template>
          </view>
        </scroll-view>
      </view>
      <view
        class="flex items-center ml-3 px-2 py-1 rounded-md text-xs shrink-0 active:bg-surface-muted"
        @tap="toggleSort"
      >
        <text class="i-lucide-arrow-up-down w-3.5 h-3.5 mr-1 text-fg-muted"></text>
        <text class="text-fg-muted">{{ sortBy === 'hotness' ? '热度' : '时间' }}</text>
      </view>
    </view>

    <!-- 搜索结果提示 -->
    <view
      v-if="isSearchMode && !searchFocused"
      class="bg-surface px-4 py-3"
    >
      <text class="text-sm text-fg-muted">
        搜索 "{{ currentSearchKeywords }}" 的结果 (共 {{ searchTotal }} 条)
      </text>
      <text class="text-brand text-sm ml-4" @tap="clearSearch"
        >清除搜索</text
      >
    </view>

    <!-- 加载状态 -->
    <view v-if="loading && !searchFocused" class="flex justify-center items-center py-20">
      <text class="text-fg-subtle">加载中...</text>
    </view>

    <!-- 内容区域 -->
    <scroll-view
      v-else-if="!searchFocused"
      :scroll-y="true"
      class="flex-1 h-[1px]"
      @scrolltolower="loadMore"
      :threshold="100"
    >
      <!-- 分类列表 -->
      <view
        v-for="category in categories"
        :key="category.id"
        class="bg-surface p-4 active:bg-page"
        @tap="enterCategory(category)"
      >
        <view class="flex items-center justify-between gap-3">
          <view class="flex items-center gap-3 flex-1 min-w-0">
            <view
              class="w-6 h-6 bg-gradient-to-br from-orange-300 to-orange-400 rounded flex items-center justify-center shrink-0"
            >
              <text class="i-lucide-folder text-white w-4 h-4"></text>
            </view>
            <view class="flex-1 min-w-0">
              <text class="text-fg font-medium line-clamp-2 break-all">{{ category.name }}</text>
            </view>
          </view>
          <text class="i-lucide-chevron-right text-fg-subtle w-5 h-5 shrink-0"></text>
        </view>
      </view>

      <!-- 文件列表 -->
      <view
        v-for="material in materials"
        :key="material.md5"
        class="bg-surface p-4 active:bg-page"
        @tap="enterMaterial(material)"
      >
        <view class="flex items-start space-x-3">
          <view
            class="w-6 h-6 bg-gradient-to-br from-green-400 to-green-600 rounded flex items-center justify-center shrink-0"
          >
            <text class="i-lucide-file-text text-white w-4 h-4"></text>
          </view>
          <view class="flex-1 min-w-0">
            <view class="flex items-start justify-between">
              <text class="text-fg font-medium break-all">
                {{ material.file_name }}
              </text>
            </view>
            <view v-if="material.tags" class="flex flex-wrap gap-1 mt-2">
              <text
                v-for="tag in material.tags.split(',')"
                :key="tag"
                class="text-xs px-2 py-0.5 bg-warning text-white rounded"
              >
                {{ tag.trim() }}
              </text>
            </view>
            <view
              class="flex items-center space-x-3 mt-2 text-xs text-fg-subtle"
            >
              <text>{{ formatFileSize(material.file_size) }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view
        v-if="!categories.length && !materials.length"
        class="text-center py-20"
      >
        <text
          class="i-lucide-inbox text-fg-subtle w-16 h-16 block mx-auto mb-2"
        ></text>
        <text class="text-fg-subtle text-sm">暂无内容</text>
      </view>

      <!-- 加载更多 -->
      <view
        v-if="loadingMore"
        class="text-center py-4"
      >
        <text class="text-fg-muted text-sm">加载更多...</text>
      </view>

      <!-- 没有更多数据 -->
      <view
        v-else-if="!hasMore && materials.length > 0"
        class="text-center py-4"
      >
        <text class="text-fg-subtle text-sm">没有更多数据了</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { ref, onMounted, onUnmounted, nextTick } from "vue";
import Taro from "@tarojs/taro";
import { materialAPI } from "../../api";
import { useAuthStore } from "../../stores/auth";

const themeStore = useThemePage()
const authStore = useAuthStore();

// 路由参数处理
const instance = Taro.getCurrentInstance();
const routerParams = instance.router?.params || {};

const categoryIdParam = routerParams.categoryId ? Number(routerParams.categoryId) : 1;
const categoryNameParam = routerParams.name ? decodeURIComponent(routerParams.name) : "";

let parsedBreadcrumb = [];
if (routerParams.breadcrumb) {
  try {
    parsedBreadcrumb = JSON.parse(decodeURIComponent(routerParams.breadcrumb));
  } catch (e) {
    console.error("解析面包屑参数失败:", e);
  }
}

// 搜索相关
const searchKeywords = ref("");
const currentSearchKeywords = ref("");
const isSearchMode = ref(false);
const searchFocused = ref(false);
const searchHistory = ref([]);
const hotWords = ref([]);

// 本地存储的 key
const SEARCH_HISTORY_KEY = 'material_search_history';

// TOP热门资料
const topMaterials = ref([]);
const hotRankMaterials = ref([]);
const hotRankType = ref(0); // 0=总榜, 7=近七天
const scrollTop = ref(0);
let scrollInterval = null;

// 排序
const sortBy = ref("hotness"); // hotness | time

// 面包屑导航与当前分类
const currentCategoryId = ref(categoryIdParam || 1);
const breadcrumb = ref(
  parsedBreadcrumb.length > 0
    ? parsedBreadcrumb
    : (categoryIdParam && categoryIdParam !== 1
        ? [{ id: categoryIdParam, name: categoryNameParam || "分类" }]
        : [])
);
// 记录本页面挂载时在页面栈对应的面包屑层级深度
const initialBreadcrumbLength = ref(breadcrumb.value.length);
const breadcrumbScrollView = ref(null);
const breadcrumbScrollLeft = ref(0);

// 数据
const categories = ref([]);
const materials = ref([]);
const loading = ref(false);
const loadingMore = ref(false); // 加载更多的状态

// 分页
const currentPage = ref(1);
const pageSize = ref(20);
const searchTotal = ref(0);
const hasMore = ref(false);

// 初始化
onMounted(() => {
  if (!authStore.requireAuth()) return;

  if (categoryNameParam) {
    Taro.setNavigationBarTitle({ title: categoryNameParam });
  } else {
    Taro.setNavigationBarTitle({ title: "资料库" });
  }

  if (breadcrumb.value.length > 0) {
    scrollBreadcrumbToRight();
  }

  loadSearchHistory();
  loadHotWords();
  loadTopMaterials();
  loadData();
  startScroll();
});

onUnmounted(() => {
  stopScroll();
});

// 加载热词
const loadHotWords = async () => {
  try {
    const res = await materialAPI.getHotWords({ limit: 20 });
    hotWords.value = res || [];
  } catch (error) {
    console.error('加载热词失败:', error);
  }
};

// 加载TOP热门资料
const loadTopMaterials = async () => {
  try {
    const res = await materialAPI.getTopMaterials({ limit: 10 });
    topMaterials.value = res || [];
  } catch (error) {
    console.error('加载热门资料失败:', error);
  }
};

// 加载热榜资料
const loadHotRankMaterials = async (type = 0) => {
  try {
    const res = await materialAPI.getTopMaterials({ limit: 50, type });
    hotRankMaterials.value = res || [];
  } catch (error) {
    console.error('加载热榜资料失败:', error);
  }
};

// 切换热榜类型
const switchHotRankType = (type) => {
  hotRankType.value = type;
  loadHotRankMaterials(type);
};

// 开始滚动动画
const startScroll = () => {
  if (scrollInterval) return;
  scrollInterval = setInterval(() => {
    scrollTop.value -= 32; // 每次滚动一个项目的高度（32px = h-8）
    // 当滚动到第一组的末尾时，重置为0实现无缝循环
    if (Math.abs(scrollTop.value) >= topMaterials.value.length * 32) {
      scrollTop.value = 0;
    }
  }, 3000); // 每3秒滚动一次
};

// 停止滚动
const stopScroll = () => {
  if (scrollInterval) {
    clearInterval(scrollInterval);
    scrollInterval = null;
  }
};

// 加载搜索历史
const loadSearchHistory = () => {
  try {
    const history = Taro.getStorageSync(SEARCH_HISTORY_KEY);
    if (history && Array.isArray(history)) {
      searchHistory.value = history;
    }
  } catch (e) {
    console.error('加载搜索历史失败:', e);
  }
};

// 保存搜索历史
const saveSearchHistory = (keyword) => {
  try {
    // 去重并限制数量（最多保存10条）
    const newHistory = [
      keyword,
      ...searchHistory.value.filter(item => item !== keyword)
    ].slice(0, 10);

    searchHistory.value = newHistory;
    Taro.setStorageSync(SEARCH_HISTORY_KEY, newHistory);
  } catch (e) {
    console.error('保存搜索历史失败:', e);
  }
};

// 清空搜索历史
const clearSearchHistory = () => {
  Taro.showModal({
    title: '提示',
    content: '确定要清空搜索历史吗？',
    success: (res) => {
      if (res.confirm) {
        searchHistory.value = [];
        try {
          Taro.removeStorageSync(SEARCH_HISTORY_KEY);
        } catch (e) {
          console.error('清空搜索历史失败:', e);
        }
      }
    }
  });
};

// 搜索框获得焦点 - 进入搜索发现页面
const handleSearchFocus = () => {
  searchFocused.value = true;
  // 加载搜索页面数据
  if (!hotRankMaterials.value.length) {
    loadHotRankMaterials(hotRankType.value);
  }
};

// 搜索框失去焦点 - 不做任何处理，让用户通过"返回资料"按钮主动退出
const handleSearchBlur = () => {
  // 不自动关闭搜索页面，避免点击热榜等内容时因失焦导致界面消失
};

// 退出搜索模式 - 返回资料界面
const exitSearchMode = () => {
  searchFocused.value = false;
  // 如果搜索框没有内容，清空输入
  if (!searchKeywords.value.trim()) {
    searchKeywords.value = "";
  }
};

// 切换排序
const toggleSort = () => {
  sortBy.value = sortBy.value === 'hotness' ? 'time' : 'hotness';
  currentPage.value = 1;
  loadData();
};

// 加载数据
const loadData = async () => {
  // 首次加载用 loading，加载更多用 loadingMore
  if (currentPage.value > 1) {
    loadingMore.value = true;
  } else {
    loading.value = true;
  }
  try {
  // 加载分类
      const categoryRes = await materialAPI.getCategories({
        parent_id: currentCategoryId.value,
      });
  if (currentPage.value > 1) {
    categories.value = [...categories.value, ...categoryRes || []];
  } else {
      categories.value = categoryRes || [];
    }
    // 加载资料
    const materialRes = await materialAPI.getMaterials({
      category_id: currentCategoryId.value,
      page: currentPage.value,
      page_size: pageSize.value,
      sort_by: sortBy.value,
    });
    if (currentPage.value > 1) {
      materials.value = [...materials.value, ...materialRes.data || []];
    } else {
      materials.value = materialRes.data || [];
    }
    hasMore.value = materialRes.total > currentPage.value * pageSize.value;
  } catch (error) {
    console.error('加载资料数据失败:', error);
  } finally {
    loading.value = false;
    loadingMore.value = false;
  }
};

// 搜索
const handleSearch = async () => {
  if (!searchKeywords.value.trim()) {
    Taro.showToast({
      title: "请输入搜索关键词",
      icon: "none",
    });
    return;
  }

  searchFocused.value = false;

  // 判断是否是新的搜索（关键词变化）
  const isNewSearch = currentSearchKeywords.value !== searchKeywords.value;

  if (isNewSearch) {
    // 新的搜索，保存到历史记录
    saveSearchHistory(searchKeywords.value);

    // 重置页码
    isSearchMode.value = true;
    currentSearchKeywords.value = searchKeywords.value;
    currentPage.value = 1;
    categories.value = [];
    loading.value = true;
  } else {
    // 同一个搜索的加载更多
    loadingMore.value = true;
  }

  try {
    const res = await materialAPI.searchMaterials({
      keywords: searchKeywords.value,
      page: currentPage.value,
      page_size: pageSize.value,
    });
    if (currentPage.value > 1) {
      materials.value = [...materials.value, ...res.materials || []];
    } else {
      materials.value = res.materials || [];
    }
    searchTotal.value = res.total || 0;
    hasMore.value = res.total > currentPage.value * pageSize.value;
  } catch (error) {
    console.error('搜索资料失败:', error);
  } finally {
    loading.value = false;
    loadingMore.value = false;
  }
};

// 快速搜索
const quickSearch = (keywords) => {
  searchKeywords.value = keywords;
  searchFocused.value = false;
  handleSearch();
};

// 清除搜索
const clearSearch = () => {
  isSearchMode.value = false;
  searchFocused.value = false;
  searchKeywords.value = "";
  currentSearchKeywords.value = "";
  currentPage.value = 1;
  loadData();
};

// 滚动面包屑到最右侧
const scrollBreadcrumbToRight = async () => {
  await nextTick();
  // 设置一个很大的值来滚动到最右侧
  breadcrumbScrollLeft.value = 99999;
};

// 进入分类
const enterCategory = (category) => {
  const nextBreadcrumb = [
    ...breadcrumb.value,
    {
      id: category.id,
      name: category.name,
    },
  ];

  const pages = Taro.getCurrentPages() || [];
  // 微信小程序页面栈最大限制为 10 层，预留 2 层给可能进一步打开的资料详情页等
  const MAX_STACK_PAGES = 8;

  if (pages.length < MAX_STACK_PAGES) {
    const url = `/pages/materials/index?categoryId=${category.id}&name=${encodeURIComponent(
      category.name
    )}&breadcrumb=${encodeURIComponent(JSON.stringify(nextBreadcrumb))}`;
    Taro.navigateTo({ url });
  } else {
    // 接近页面栈上限时，平滑降级为在当前页面切换
    breadcrumb.value = nextBreadcrumb;
    currentCategoryId.value = category.id;
    currentPage.value = 1;
    loadData();
    scrollBreadcrumbToRight();
    Taro.setNavigationBarTitle({ title: category.name });
  }
};

// 返回根目录
const navigateToRoot = () => {
  const pages = Taro.getCurrentPages() || [];
  const currentIdx = pages.length - 1;
  let rootMaterialsIdx = -1;

  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const route = p.route || p.__route__ || "";
    if (route.includes("pages/materials/index")) {
      rootMaterialsIdx = i;
      break;
    }
  }

  if (rootMaterialsIdx !== -1 && rootMaterialsIdx < currentIdx) {
    const delta = currentIdx - rootMaterialsIdx;
    Taro.navigateBack({ delta });
  } else {
    // 若当前已经是页面栈底部的根页面或单页面直达
    breadcrumb.value = [];
    currentCategoryId.value = 1;
    currentPage.value = 1;
    breadcrumbScrollLeft.value = 0;
    loadData();
    Taro.setNavigationBarTitle({ title: "资料库" });
  }
};

// 面包屑导航
const navigateToBreadcrumb = (index) => {
  if (index === breadcrumb.value.length - 1) return;

  // 如果点击的目标层级属于页面栈中的祖先页面
  if (initialBreadcrumbLength.value > 0 && index < initialBreadcrumbLength.value - 1) {
    const delta = (initialBreadcrumbLength.value - 1) - index;
    const pages = Taro.getCurrentPages() || [];
    if (delta > 0 && delta < pages.length) {
      Taro.navigateBack({ delta });
      return;
    }
  }

  // 否则属于当前页面内降级产生的层级，直接在当前页面切换
  const targetCategory = breadcrumb.value[index];
  breadcrumb.value = breadcrumb.value.slice(0, index + 1);
  currentCategoryId.value = targetCategory.id;
  currentPage.value = 1;
  loadData();
  scrollBreadcrumbToRight();
  Taro.setNavigationBarTitle({ title: targetCategory.name });
};

// 进入资料详情
const enterMaterial = (material) => {
  Taro.navigateTo({
    url: `/pages/materials/detail/index?md5=${material.md5}`,
  });
};

// 加载更多
const loadMore = () => {
  // 防止重复触发：如果正在加载或没有更多数据，则不执行
  if (!hasMore.value || loading.value || loadingMore.value) {
    return;
  }

  currentPage.value++;
  if (isSearchMode.value) {
    handleSearch();
  } else {
    loadData();
  }
};

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + " KB";
  if (bytes < 1024 * 1024 * 1024)
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
};

// 格式化日期
const formatDate = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;

  if (diff < 60000) return "刚刚";
  if (diff < 3600000) return Math.floor(diff / 60000) + "分钟前";
  if (diff < 86400000) return Math.floor(diff / 3600000) + "小时前";
  if (diff < 604800000) return Math.floor(diff / 86400000) + "天前";

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
};

Taro.useShareAppMessage(() => {
  const currentCategoryName =
    breadcrumb.value.length > 0
      ? breadcrumb.value[breadcrumb.value.length - 1].name
      : "";
  const title = currentCategoryName
    ? `${currentCategoryName} - 资料库`
    : "江理一起来学资料库";
  const path =
    currentCategoryId.value && currentCategoryId.value !== 1
      ? `/pages/materials/index?categoryId=${currentCategoryId.value}&name=${encodeURIComponent(
          currentCategoryName
        )}&breadcrumb=${encodeURIComponent(JSON.stringify(breadcrumb.value))}`
      : "/pages/materials/index";
  return {
    title,
    path,
  };
});

Taro.useShareTimeline(() => {
  const currentCategoryName =
    breadcrumb.value.length > 0
      ? breadcrumb.value[breadcrumb.value.length - 1].name
      : "";
  const title = currentCategoryName
    ? `${currentCategoryName} - 资料库`
    : "江理一起来学资料库";
  const query =
    currentCategoryId.value && currentCategoryId.value !== 1
      ? `categoryId=${currentCategoryId.value}&name=${encodeURIComponent(
          currentCategoryName
        )}&breadcrumb=${encodeURIComponent(JSON.stringify(breadcrumb.value))}`
      : "";
  return {
    title,
    query,
  };
});
</script>
