<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page flex flex-col justify-between text-fg" :class="[themeStore.rootClass]">
    <!-- 主要内容区域 -->
    <view>
      <!-- 用户信息头部 -->
      <view class="px-4 pt-4" :class="authStore.isLoggedIn ? 'pb-5' : 'pb-1'">
        <view class="flex items-center gap-3">
          <view class="w-12 h-12 rounded-full bg-surface-muted flex items-center justify-center shrink-0">
            <text class="i-lucide-user text-fg-subtle w-6 h-6"></text>
          </view>
          <view v-if="!authStore.isLoggedIn" class="min-w-0">
            <text class="text-fg text-xl font-semibold block truncate">未登录</text>
            <text class="text-fg-subtle text-sm">登录后查看更多</text>
          </view>
          <view v-else class="min-w-0">
            <text class="text-fg text-xl font-semibold block truncate">
              {{ userInfo?.nickname || "江理一起来学" }}
            </text>
          </view>
        </view>
      </view>

    <!-- 个人信息卡片 -->
    <view v-if="authStore.isLoggedIn" class="px-4">
      <view class="bg-surface rounded-xl p-4 shadow-sm mb-4">
        <view class="space-y-3">
          <view class="flex justify-between items-center">
              <text class="text-fg-muted">账号</text>
            <text class="text-fg" :user-select="true">{{ userInfo?.id || "无" }}</text>
          </view>
          <view class="flex justify-between items-center" @tap="showLoginDaysProgress">
            <text class="text-fg-muted">等级</text>
            <view class="flex items-center gap-1">
              <view class="px-2 py-0.5 rounded-full flex items-center gap-1" :class="roleBadge.class">
                <text class="w-3.5 h-3.5" :class="roleBadge.icon"></text>
                <text class="text-xs">{{ roleBadge.text }}</text>
              </view>
              <text class="i-lucide-chevron-right text-fg-subtle"></text>
            </view>
          </view>
          <view class="flex justify-between items-center">
            <text class="text-fg-muted">班级</text>
            <text class="text-fg" :user-select="true">{{ userInfo?.class_id || "无" }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 功能菜单 -->
    <view class="px-4" :class="authStore.isLoggedIn ? '' : 'mt-4'">
      <!-- 我的积分 -->
      <view v-if="authStore.isLoggedIn" class="bg-surface rounded-xl shadow-sm mb-4 overflow-hidden">
        <view
          class="px-4 py-3 text-base flex items-center justify-between active:bg-page"
          @tap="goToMyPoints"
        >
          <view class="flex items-center space-x-3">
            <text class="i-lucide-coins"></text>
            <text class="text-fg">我的积分</text>
          </view>
          <view class="flex items-center space-x-2">
            <text v-if="!pointsLoaded && pointsLoadFailed" class="i-lucide-triangle-alert text-fg-subtle"></text>
            <text v-else-if="!pointsLoaded" class="i-lucide-loader-circle text-fg-subtle animate-spin"></text>
            <text v-else class="text-fg-muted">{{ userPoints }}</text>
            <text class="i-lucide-chevron-right text-fg-subtle"></text>
          </view>
        </view>
      </view>

      <!-- 我的功能 -->
      <view class="bg-surface rounded-xl shadow-sm mb-4 overflow-hidden">
        <view
          v-if="showMcpEntry"
          class="px-4 py-3 border-b border-line text-base flex items-center justify-between active:bg-page"
          @tap="goToMcp"
        >
          <view class="flex items-center space-x-3">
            <text class="i-lucide-bot"></text>
            <text class="text-fg">MCP</text>
          </view>
          <text class="i-lucide-chevron-right text-fg-subtle"></text>
        </view>

        <view
          class="relative px-4 py-3 border-b border-line text-base flex items-center justify-between active:bg-page"
          hover-class="bg-page"
        >
          <view class="flex items-center space-x-3">
            <text class="i-lucide-user"></text>
            <text class="text-fg">客服反馈</text>
          </view>
          <text class="i-lucide-chevron-right text-fg-subtle"></text>
          <button
            class="absolute inset-0 w-full h-full opacity-0 p-0 m-0 border-none after:border-none z-10"
            open-type="contact"
            hover-class="none"
          />
        </view>

        <view
          class="px-4 py-3 text-base flex items-center justify-between active:bg-page"
          @tap="goToTermsOfService"
        >
          <view class="flex items-center space-x-3">
            <text class="i-lucide-file-text"></text>
            <text class="text-fg">使用条款</text>
          </view>
          <text class="i-lucide-chevron-right text-fg-subtle"></text>
        </view>
      </view>

      <!-- 退出登录 -->
      <view
        v-if="authStore.isLoggedIn"
        @tap="handleLogout"
        class="w-full mx-auto text-center bg-surface-muted text-base text-danger border border-line rounded-md p-2"
      >
        退出登录
      </view>

      <view
        v-else
        @tap="goToLogin"
        class="w-full mx-auto text-center bg-surface-muted text-base text-brand border border-line rounded-md p-2"
      >
        登录
      </view>
    </view>
    </view>
    <!-- 主要内容区域结束 -->

    <!-- 底部开源项目信息 -->
    <view class="p-4 mt-4">
      <view class="flex flex-col gap-1 justify-center items-center">
        <text class="text-xs text-fg-subtle"> 江理一起来学开源项目 </text>
        <text class="text-xs text-fg-subtle">
          TogetherForStudy/jxust-yqlx-weapp
        </text>
        <text class="text-xs text-fg-subtle">
          TogetherForStudy/jxust-yqlx-server
        </text>
      </view>
    </view>

    <!-- 用户等级弹窗 -->
    <view v-if="loginDaysModal" class="fixed inset-0 bg-overlay flex items-center justify-center z-50 px-6" :catch-move="true" @tap.self="loginDaysModal = false">
      <view class="bg-surface rounded-2xl w-full max-w-sm shadow-xl overflow-hidden relative">
        <scroll-view :scroll-y="true" class="shrink" style="max-height: 72vh;">
          <!-- 活跃等级进度 -->
          <view class="px-6 pt-7 pb-1">
            <view class="bg-page rounded-xl p-4">
              <view class="flex items-center justify-between mb-1">
                <text class="text-sm font-medium text-fg">{{ progressHint.title }}</text>
                <text class="text-sm font-semibold" :class="progressHint.isDone ? 'text-success' : 'text-brand'">
                  {{ Math.min(loginDaysData.loginDays, 25) }}/25
                </text>
              </view>
              <text class="text-xs text-fg-subtle block mb-3">{{ progressHint.subtitle }}</text>
              <view class="w-full bg-line rounded-full h-2 overflow-hidden">
                <view
                  class="h-2 rounded-full transition-all duration-300"
                  :class="progressHint.isDone ? 'bg-success' : 'bg-brand'"
                  :style="{ width: Math.min(100, (loginDaysData.loginDays / 25) * 100) + '%' }"
                />
              </view>
              <view class="flex items-center justify-between mt-2">
                <text class="text-xs text-fg-subtle">过去 {{ loginDaysData.pastDays }} 天</text>
                <text class="text-xs text-fg-subtle">满 25 天升级活跃用户</text>
              </view>
            </view>
          </view>

          <!-- 等级体系说明 -->
          <view class="px-6 pt-4 pb-6">
            <text class="text-xs text-fg-subtle">等级体系</text>
            <view class="mt-2 rounded-xl overflow-hidden border border-line">
              <view
                v-for="(level, index) in levelList"
                :key="level.key"
                class="px-3 py-2.5"
                :class="[index !== levelList.length - 1 ? 'border-b border-line' : '', level.isCurrent ? 'bg-brand-soft' : 'bg-surface']"
              >
                <view class="flex items-center gap-2">
                  <text class="w-4 h-4 shrink-0" :class="[level.icon, level.isCurrent ? level.iconClass : 'text-fg-subtle']"></text>
                  <text class="text-sm flex-1" :class="level.isCurrent ? 'text-fg font-medium' : 'text-fg-muted'">{{ level.text }}</text>
                  <text v-if="level.isCurrent" class="text-xs px-1.5 py-0.5 rounded-full bg-brand text-white">当前</text>
                </view>
                <view class="mt-1.5 flex flex-col gap-1">
                  <view class="flex items-start gap-1">
                    <text class="text-xs text-fg-subtle shrink-0">权益</text>
                    <view class="flex-1 flex flex-col gap-0.5">
                      <text v-for="(item, i) in level.benefit" :key="i" class="text-xs text-fg-muted">· {{ item }}</text>
                      <text v-if="!level.benefit.length" class="text-xs text-fg-subtle">暂无</text>
                    </view>
                  </view>
                  <view class="flex items-start gap-1">
                    <text class="text-xs text-fg-subtle shrink-0">获取</text>
                    <text class="text-xs text-fg-subtle flex-1">{{ level.requirement }}</text>
                  </view>
                </view>
              </view>
            </view>
          </view>
        </scroll-view>

        <!-- 关闭 -->
        <view class="absolute top-3 right-3 w-7 h-7 rounded-full bg-surface-muted flex items-center justify-center" @tap="loginDaysModal = false">
          <text class="i-lucide-x w-4 h-4 text-fg-muted"></text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { ref, computed } from "vue";
import { useAuthStore } from "../../stores/auth";
import Taro from "@tarojs/taro";
import { courseTableAPI, pointsAPI, userAPI } from "../../api/index";
import { FEATURE_KEYS } from "../../utils/constants";
import { DEFAULT_USER_LEVELS, loadUserLevels } from "../../utils/userLevels";

const themeStore = useThemePage()

const authStore = useAuthStore();
const userPoints = ref(0);
const pointsLoaded = ref(false);
const pointsLoadFailed = ref(false);
const loginDaysModal = ref(false);
const loginDaysData = ref({ loginDays: 0, pastDays: 100 });
const loginDaysLoaded = ref(false);
const activeTargetDays = 25;
// 等级体系文案来自系统配置 userLevels，加载失败时回落到内置默认值
const userLevels = ref(DEFAULT_USER_LEVELS);

// 计算属性
const userInfo = computed(() => authStore.userInfo);

// MCP 处于内测：仅在功能开关已加载且命中白名单时展示入口
const showMcpEntry = computed(() => {
  return authStore.isLoggedIn && authStore.featuresLoaded && authStore.hasFeature(FEATURE_KEYS.BETA_MCP);
});

// 角色标签映射：优先级 admin > operator > user_verified > user_active > user_basic
// 只放标签样式，等级体系文案（名称/权益/获取方式）来自系统配置 userLevels
const roleTagMap = {
  admin: { text: '管理员', class: 'bg-danger-soft text-danger', iconClass: 'text-danger', icon: 'i-lucide-shield-check' },
  operator: { text: '运营', class: 'bg-warning-soft text-warning', iconClass: 'text-warning', icon: 'i-lucide-settings-2' },
  user_verified: { text: '认证用户', class: 'bg-success-soft text-success', iconClass: 'text-success', icon: 'i-lucide-badge-check' },
  user_active: { text: '活跃用户', class: 'bg-brand-soft text-brand', iconClass: 'text-brand', icon: 'i-lucide-flame' },
  user_basic: { text: '基本用户', class: 'bg-surface-muted text-fg-muted', iconClass: 'text-fg-muted', icon: 'i-lucide-user' }
};

const roleTagPriority = ['admin', 'operator', 'user_verified', 'user_active', 'user_basic'];

// 当前角色对应的徽章信息（图标、配色、描述）
const currentRoleKey = computed(() => {
  const roleTags = userInfo.value?.role_tags || [];
  for (const tag of roleTagPriority) {
    if (roleTags.includes(tag)) return tag;
  }
  return 'user_basic';
});

const roleBadge = computed(() => roleTagMap[currentRoleKey.value]);

// 登录进度激励文案
const progressHint = computed(() => {
  const days = loginDaysData.value.loginDays;
  const past = loginDaysData.value.pastDays;
  const isDone = days >= activeTargetDays;
  return {
    title: isDone ? '活跃登录已达成' : '活跃登录进度',
    subtitle: isDone
      ? `过去 ${past} 天内已登录满 ${activeTargetDays} 天`
      : `过去 ${past} 天内再登录 ${activeTargetDays - days} 天即可成为活跃用户`,
    isDone
  };
});

// 等级体系列表（面向普通用户，不列运营与管理员）
const levelList = computed(() => {
  return userLevels.value.map(level => {
    const style = roleTagMap[level.key] || {};
    return {
      key: level.key,
      text: level.text,
      benefit: level.benefit,
      requirement: level.requirement,
      icon: style.icon || 'i-lucide-user',
      iconClass: style.iconClass || 'text-fg-muted',
      isCurrent: level.key === currentRoleKey.value
    };
  });
});

// 方法
const goToLogin = () => {
  Taro.navigateTo({ url: "/pages/login/index" });
};

const goToMyPoints = () => {
  Taro.navigateTo({ url: "/pages/points/index" });
};

const handleLogout = () => {
  Taro.showModal({
    title: "提示",
    content: "确定要退出登录吗？",
    success: (res) => {
      if (res.confirm) {
        authStore.logout();
      }
    },
  });
};

const goToTermsOfService = () => {
  Taro.navigateTo({ url: "/pages/terms-of-service/index" });
};

const goToMcp = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/mcp/index" });
};

// 加载等级体系文案（后台配置优先，失败用默认文案）
const fetchUserLevels = async () => {
  const levels = await loadUserLevels();
  userLevels.value = levels;
};

// 拉取登录活跃天数：卡片胶囊和弹窗共用，避免每次点击都请求
const fetchLoginDays = async () => {
  if (!authStore.isLoggedIn) {
    loginDaysData.value = { loginDays: 0, pastDays: 100 };
    loginDaysLoaded.value = false;
    return;
  }
  try {
    const res = await userAPI.getLoginDays()
    loginDaysData.value = {
      loginDays: res.login_days || 0,
      pastDays: res.past_days || 100
    }
    loginDaysLoaded.value = true;
  } catch (error) {
    console.error("获取活跃天数失败:", error);
  }
};

// 显示登录活跃度进度
const showLoginDaysProgress = async () => {
  if (!loginDaysLoaded.value) {
    await fetchLoginDays();
  }
  loginDaysModal.value = true;
};


// 获取用户积分
const fetchUserPoints = async () => {
  if (!authStore.isLoggedIn) {
    userPoints.value = 0;
    pointsLoaded.value = false;
    pointsLoadFailed.value = false;
    return;
  }
  try {
    const res = await pointsAPI.getPoints();
    userPoints.value = res.points || 0;
    pointsLoaded.value = true;
    pointsLoadFailed.value = false;
  } catch (error) {
    console.error("获取积分失败:", error);
    if (!pointsLoaded.value) {
      pointsLoadFailed.value = true;
    }
  }
};

// 每次页面显示时刷新积分（tab 页面切换不会触发 onMounted，需用 useDidShow）
Taro.useDidShow(() => {
  fetchUserPoints();
  fetchLoginDays();
  fetchUserLevels();
  authStore.fetchFeatures();
});

Taro.useShareAppMessage((res) => {
    if (res.from === 'button') {
    }
    return {
      title: '江理一起来学小程序',
      path: '/pages/home/index',
    }
  })

Taro.useShareTimeline((res) => {
    if (res.from === 'button') {
    }
    return {
      title: '江理一起来学小程序',
      path: '/pages/home/index',
    }
  })
</script>

<style scoped>

</style>
