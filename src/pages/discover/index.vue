<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="discover-page min-h-screen bg-page text-fg px-4 py-4 space-y-4" :class="[themeStore.rootClass]">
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
      <view class="grid grid-cols-4 bg-surface rounded-2xl px-1.5 py-[14rpx]" :class="section.iconClass">
        <view
          v-for="item in section.items"
          :key="item.label"
          class="discover-entry flex flex-col items-center justify-center rounded-xl active:bg-page active:scale-95 transition-transform duration-150"
          @tap="handleItemTap(item)"
        >
          <view class="highlight-icon discover-icon" :style="item.icon" aria-hidden="true"></view>
          <text class="text-fg text-sm font-medium leading-tight text-center">
            {{ item.label }}
          </text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { discoverIcons } from "./icons";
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
  Taro.navigateTo({ url: "/pages/gpa-calculator/index" });
};

const goToGraduation = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/graduation/index" });
};

const sections = [
  {
    title: "江理一起来学",
    iconClass: "discover-core",
    showOnline: true,
    items: [
      { label: "信息海洋", icon: discoverIcons.bell, action: goToNotice },
      { label: "资料库", icon: discoverIcons.folder, action: goToDatabase },
      { label: "英雄榜", icon: discoverIcons.crown, action: goToHero },
      { label: "了解我们", icon: discoverIcons.about, action: goToAbout },
    ],
  },
  {
    title: "学业",
    iconClass: "discover-study",
    items: [
      { label: "期末刷题", icon: discoverIcons.practice, action: goToFinalReview },
      { label: "选课助手", icon: discoverIcons.courses, action: goToTeacherReviews },
      { label: "挂科率", icon: discoverIcons.chart, action: goToFailRate },
      { label: "毕业论文", icon: discoverIcons.thesis, action: goToGraduationPaper },
      { label: "教务指南", icon: discoverIcons.guide, action: goToJw },
      { label: "绩点计算", icon: discoverIcons.calculator, action: goToGpaCalculator },
      { label: "毕业条件", icon: discoverIcons.requirements, action: goToGraduation },
      { label: "保研", icon: discoverIcons.graduation, action: goToBaoYan },
    ],
  },
  {
    title: "校园",
    iconClass: "discover-campus",
    items: [
      { label: "成绩打印", icon: discoverIcons.printer, action: goToAchievePrint },
      { label: "校历", icon: discoverIcons.calendar, action: goToCalendar },
      { label: "快递地址", icon: discoverIcons.parcel, action: goToAddress },
      { label: "地图", icon: discoverIcons.map, action: goToMap },
      { label: "空教室", icon: discoverIcons.classroom, action: goToEmptyClassroom },
      { label: "旁听", icon: discoverIcons.lecture, action: goToAuditCourse },
      { label: "寻师", icon: discoverIcons.teacher, action: goToFindTeacher },
    ],
  },
  {
    title: "发展",
    iconClass: "discover-growth",
    items: [
      { label: "交换生", icon: discoverIcons.exchange, action: goToExchange },
      { label: "转专业", icon: discoverIcons.transfer, action: goToMajorTransfer },
      { label: "竞赛", icon: discoverIcons.trophy, action: goToCompetition },
      { label: "考级考证", icon: discoverIcons.certificate, action: goToQualification },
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

<style>
.discover-page.theme-light {
  --discover-core: #9edaff;
  --discover-campus: #ffad87;
  --discover-growth: #78e6ba;
}

.discover-page.theme-dark {
  --discover-core: rgba(96, 193, 255, 0.3);
  --discover-campus: rgba(255, 139, 86, 0.39);
  --discover-growth: rgba(43, 226, 159, 0.35);
}

.discover-core { --highlight-mark: var(--discover-core); }
.discover-study { --highlight-mark: var(--highlight-study); }
.discover-campus { --highlight-mark: var(--discover-campus); }
.discover-growth { --highlight-mark: var(--discover-growth); }

.discover-entry {
  min-height: 80PX;
  gap: 8PX;
}

.discover-icon {
  width: 32PX;
  height: 32PX;
}
</style>
