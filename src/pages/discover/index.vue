<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page text-fg px-4 py-4 space-y-4" :class="[themeStore.rootClass]">
    <view v-for="section in sections" :key="section.title">
      <view class="flex justify-between items-center mb-2">
        <text class="text-fg font-medium">{{ section.title }}</text>
        <view
          v-if="section.showOnline && systemOnlineCount !== null"
          class="flex items-center gap-1.5"
        >
          <view class="w-1.5 h-1.5 rounded-full bg-success"></view>
          <text class="text-xs text-fg-muted">
            {{ systemOnlineCount }} 人与你一起来学
          </text>
        </view>
      </view>
      <view class="grid grid-cols-4 bg-surface rounded-2xl shadow-sm px-1.5 py-2">
        <view
          v-for="item in section.items"
          :key="item.label"
          class="flex flex-col items-center py-2.5 rounded-xl active:bg-page active:scale-95 transition-transform duration-150"
          @tap="handleItemTap(item)"
        >
          <view
            class="w-11 h-11 rounded-[28rpx] flex items-center justify-center mb-1.5"
            :class="item.toneClass"
          >
            <text class="w-5.5 h-5.5" :class="item.icon"></text>
          </view>
          <text class="text-fg text-[26rpx] font-medium leading-tight text-center">
            {{ item.label }}
          </text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { ref, onMounted, onBeforeUnmount } from "vue";
import { useAuthStore } from "../../stores/auth";
import Taro from "@tarojs/taro";
import { statAPI } from "../../api";
import {
  PAGE_LINK_FIELD,
  loadPageLinks,
  openPageLink,
} from "../../utils";

const themeStore = useThemePage();
const authStore = useAuthStore();

const systemOnlineCount = ref(null);
const systemOnlineCountTimer = ref(null);
let lastOnlineFetchAt = 0;

// 统一淡彩圆角方底色板：复用全局语义色，补齐紫/青两档，确保浅深色模式下对比度一致
const ICON_TONES = {
  brand: "bg-brand-soft text-brand",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  violet: "bg-violet-500/10 text-violet-600 dark:bg-violet-400/15 dark:text-violet-400",
  teal: "bg-teal-500/10 text-teal-600 dark:bg-teal-400/15 dark:text-teal-400",
};

const fetchSystemOnline = async () => {
  // 未登录时不请求
  if (!authStore.isLoggedIn) {
    return;
  }
  try {
    const res = await statAPI.getSystemOnline();
    lastOnlineFetchAt = Date.now();
    if (typeof res === "object" && res !== null) {
      systemOnlineCount.value = res.online_count ?? res.onlineCount ?? null;
    } else if (typeof res === "number") {
      systemOnlineCount.value = res;
    }
  } catch (error) {
    console.error("fetchSystemOnline error", error);
  }
};

const startOnlinePolling = () => {
  if (!authStore.isLoggedIn || systemOnlineCountTimer.value) return;
  systemOnlineCountTimer.value = setInterval(() => {
    fetchSystemOnline();
  }, 60000);
};

const stopOnlinePolling = () => {
  if (systemOnlineCountTimer.value) {
    clearInterval(systemOnlineCountTimer.value);
    systemOnlineCountTimer.value = null;
  }
};

onMounted(() => {
  loadPageLinks();
});

Taro.useDidShow(() => {
  if (!authStore.isLoggedIn) {
    systemOnlineCount.value = null;
    stopOnlinePolling();
    return;
  }
  if (Date.now() - lastOnlineFetchAt >= 30000) {
    fetchSystemOnline();
  }
  startOnlinePolling();
});

Taro.useDidHide(stopOnlinePolling);

onBeforeUnmount(stopOnlinePolling);

// 导航方法
const goToTeacherReviews = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/teacher-reviews/index" });
};

const goToFinalReview = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/final-review/index" });
};

const goToNotice = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/notifications/index" });
};

const goToDatabase = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/materials/index" });
};

const goToGraduationPaper = () => {
  openPageLink(PAGE_LINK_FIELD.discover.graduationPaper);
};

const goToBaoYan = () => {
  openPageLink(PAGE_LINK_FIELD.discover.baoyan);
};

const goToAbout = () => {
  openPageLink(PAGE_LINK_FIELD.discover.aboutUs);
};

const goToMajorTransfer = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/major-transfer/index" });
};

const goToCompetition = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/competition/index" });
};

const goToQualification = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/qualification/index" });
};

const goToExchange = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/exchange/index" });
};

const goToHero = () => {
  Taro.navigateTo({ url: "/pages/hero/index" });
};

const goToFailRate = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/failrate/index" });
};

const goToAchievePrint = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/achieveprint/index" });
};

const goToCalendar = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/calendar/index" });
};

const goToAddress = () => {
  Taro.navigateTo({ url: "/pages/address/index" });
};

const goToMap = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/map/index" });
};

const goToEmptyClassroom = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/empty-classroom/index" });
};

const goToAuditCourse = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/audit-course/index" });
};

const goToFindTeacher = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/find-teacher/index" });
};

const goToJw = () => {
  if (!authStore.requireAuth()) return;
  openPageLink(PAGE_LINK_FIELD.discover.jwxt, "教务指南暂未配置");
};

const goToGpaCalculator = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/gpa-calculator/index" });
};

const goToGraduation = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/graduation/index" });
};

const sections = [
  {
    title: "江理一起来学",
    showOnline: true,
    items: [
      { label: "信息海洋", icon: "i-lucide-bell", toneClass: ICON_TONES.brand, action: goToNotice },
      { label: "资料库", icon: "i-lucide-folder-open", toneClass: ICON_TONES.success, action: goToDatabase },
      { label: "英雄榜", icon: "i-lucide-crown", toneClass: ICON_TONES.warning, action: goToHero },
      { label: "了解我们", icon: "i-lucide-info", toneClass: ICON_TONES.violet, action: goToAbout },
    ],
  },
  {
    title: "学业",
    items: [
      { label: "期末刷题", icon: "i-lucide-list-checks", toneClass: ICON_TONES.violet, action: goToFinalReview },
      { label: "选课助手", icon: "i-lucide-book-open-check", toneClass: ICON_TONES.brand, action: goToTeacherReviews },
      { label: "挂科率", icon: "i-lucide-triangle-alert", toneClass: ICON_TONES.danger, action: goToFailRate },
      { label: "毕业论文", icon: "i-lucide-scroll-text", toneClass: ICON_TONES.success, action: goToGraduationPaper },
      { label: "教务指南", icon: "i-lucide-book-marked", toneClass: ICON_TONES.teal, action: goToJw },
      { label: "绩点计算", icon: "i-lucide-calculator", toneClass: ICON_TONES.warning, action: goToGpaCalculator },
      { label: "毕业条件", icon: "i-lucide-clipboard-check", toneClass: ICON_TONES.success, action: goToGraduation },
      { label: "保研", icon: "i-lucide-graduation-cap", toneClass: ICON_TONES.brand, action: goToBaoYan },
    ],
  },
  {
    title: "校园",
    items: [
      { label: "成绩打印", icon: "i-lucide-printer", toneClass: ICON_TONES.brand, action: goToAchievePrint },
      { label: "校历", icon: "i-lucide-calendar-days", toneClass: ICON_TONES.success, action: goToCalendar },
      { label: "快递地址", icon: "i-lucide-package", toneClass: ICON_TONES.warning, action: goToAddress },
      { label: "地图", icon: "i-lucide-map", toneClass: ICON_TONES.teal, action: goToMap },
      { label: "空教室", icon: "i-lucide-door-open", toneClass: ICON_TONES.teal, action: goToEmptyClassroom },
      { label: "旁听", icon: "i-lucide-presentation", toneClass: ICON_TONES.warning, action: goToAuditCourse },
      { label: "寻师", icon: "i-lucide-user-search", toneClass: ICON_TONES.violet, action: goToFindTeacher },
    ],
  },
  {
    title: "发展",
    items: [
      { label: "交换生", icon: "i-lucide-globe", toneClass: ICON_TONES.teal, action: goToExchange },
      { label: "转专业", icon: "i-lucide-arrow-left-right", toneClass: ICON_TONES.brand, action: goToMajorTransfer },
      { label: "竞赛", icon: "i-lucide-trophy", toneClass: ICON_TONES.warning, action: goToCompetition },
      { label: "考级考证", icon: "i-lucide-badge-check", toneClass: ICON_TONES.violet, action: goToQualification },
    ],
  },
];

const handleItemTap = (item) => {
  item.action?.();
};

Taro.useShareAppMessage(() => {
  return {
    title: '江理一起来学发现',
    path: '/pages/discover/index',
  };
});

Taro.useShareTimeline(() => {
  return {
    title: '江理一起来学发现',
    path: '/pages/discover/index',
  };
});
</script>

<style scoped></style>
