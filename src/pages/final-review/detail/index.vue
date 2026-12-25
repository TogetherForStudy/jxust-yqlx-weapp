<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page text-fg" :class="[themeStore.rootClass]">
    <view class="p-4 space-y-4 pb-16">
      <!-- 项目信息卡片 -->
      <view class="bg-surface rounded-2xl p-4 shadow-sm">
        <view class="flex items-start justify-between gap-2">
          <view class="flex-1 min-w-0">
            <view class="text-base font-semibold text-fg leading-snug">
              {{ projectInfo.name }}
            </view>
          </view>
          <view
            v-if="onlineCount !== null"
            class="flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-muted text-xs text-fg-muted shrink-0 whitespace-nowrap"
          >
            <view class="w-1.5 h-1.5 rounded-full bg-success"></view>
            <text>{{ onlineCount }} 人在学</text>
          </view>
        </view>
        <view
          v-if="projectInfo.description"
          class="mt-2.5 text-sm text-fg-muted leading-relaxed whitespace-pre-line"
        >
          {{ projectInfo.description }}
        </view>
      </view>

      <!-- 继续复习：每条记录同等大小，圆环进度紧贴标题前 -->
      <view
        v-if="savedProgressList.length > 0"
        class="bg-surface rounded-2xl p-4 shadow-sm"
      >
        <view class="flex items-center gap-1.5 pb-1">
          <text class="i-lucide-history w-4 h-4 text-brand"></text>
          <text class="text-sm font-semibold text-fg">继续复习</text>
        </view>
        <view class="divide-y divide-line">
          <view
            v-for="(progress, index) in savedProgressList"
            :key="`${progress.type}-${progress.isOldVersion ? 'old' : 'new'}-${index}`"
            class="py-3 first:pt-2.5 last:pb-0.5 active:opacity-80 transition-opacity"
            @tap="openResumeSession(progress)"
          >
            <view class="flex items-center justify-between gap-3">
              <view class="flex-1 min-w-0">
                <view class="flex items-center gap-2 min-w-0">
                  <ProgressRing :percent="getProgressPercent(progress)" size="sm" />
                  <text class="text-sm font-medium text-fg truncate">
                    {{ getProgressTypeLabel(progress.type) }}
                  </text>
                  <text class="text-xs text-fg-subtle shrink-0">
                    {{ getProgressPercent(progress) }}%
                  </text>
                </view>
                <view class="text-xs text-fg-muted mt-1 truncate">
                  {{ getProgressInfoText(progress) }}
                </view>
              </view>
              <view class="flex items-center gap-1.5 shrink-0">
                <view
                  class="px-3.5 py-1.5 text-xs font-medium rounded-full bg-brand-soft text-brand whitespace-nowrap active:scale-95 transition-transform"
                  @tap.stop="openResumeSession(progress)"
                >
                  继续
                </view>
                <view
                  class="w-8 h-8 flex items-center justify-center rounded-full text-fg-subtle active:bg-danger-soft active:text-danger transition-colors"
                  @tap.stop="deleteProgress(progress.type, progress.isOldVersion)"
                >
                  <text class="i-lucide-trash-2 w-4 h-4"></text>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 考试成绩查询入口卡片（完成过考试或模拟抽测后自动展示） -->
      <view
        v-if="scoreSummary.count > 0"
        class="bg-surface rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3 active:scale-[0.99] transition-transform"
        @tap="showScoreModal = true"
      >
        <view class="flex items-center gap-3 flex-1 min-w-0">
          <view class="w-9 h-9 rounded-xl bg-warning-soft flex items-center justify-center shrink-0">
            <text class="i-lucide-trophy w-5 h-5 text-warning"></text>
          </view>
          <view class="flex-1 min-w-0">
            <view class="flex items-center gap-2">
              <text class="text-sm font-semibold text-fg">历史考试成绩</text>
              <text class="text-xs text-fg-subtle">共 {{ scoreSummary.count }} 次</text>
            </view>
            <view class="text-xs text-fg-muted mt-0.5 truncate">
              最近 {{ scoreSummary.latest?.accuracy ?? 0 }}% · 最高 {{ scoreSummary.bestAccuracy }}% · 平均 {{ scoreSummary.avgAccuracy }}%
            </view>
          </view>
        </view>
        <view class="flex items-center gap-0.5 text-xs text-brand shrink-0 whitespace-nowrap">
          <text>查看</text>
          <text class="i-lucide-chevron-right w-4 h-4"></text>
        </view>
      </view>

      <!-- 复习设置卡片 -->
      <view class="bg-surface rounded-2xl p-4 shadow-sm space-y-4">
        <view class="flex items-center justify-between gap-2">
          <view class="min-w-0">
            <view class="text-base font-semibold text-fg">复习设置</view>
            <view class="text-xs text-fg-subtle mt-0.5">选好范围与顺序后，点下方卡片开始</view>
          </view>
          <view class="flex items-center gap-2 shrink-0">
            <view
              class="px-2.5 py-1 text-xs rounded-full border border-line text-fg-muted flex items-center gap-1 whitespace-nowrap active:bg-surface-muted"
              @tap="showSettingsModal = true"
            >
              <text class="i-lucide-sliders-horizontal w-3.5 h-3.5"></text>
              <text>偏好</text>
            </view>
          </view>
        </view>

        <!-- 题目来源 -->
        <view class="flex items-center justify-between gap-3">
          <text class="text-sm text-fg-muted shrink-0 whitespace-nowrap">题目来源</text>
          <view class="flex bg-page rounded-xl p-1 w-52 shrink-0">
            <view
              class="flex-1 text-center text-xs py-1.5 px-2 rounded-lg whitespace-nowrap transition-all duration-150"
              :class="!useWrongBook ? 'bg-surface text-brand font-medium shadow-sm' : 'text-fg-muted'"
              @tap="setSource(false)"
            >
              全部题
            </view>
            <view
              class="flex-1 text-center text-xs py-1.5 px-2 rounded-lg whitespace-nowrap transition-all duration-150"
              :class="useWrongBook ? 'bg-surface text-brand font-medium shadow-sm' : 'text-fg-muted'"
              @tap="setSource(true)"
            >
              错题本({{ wrongBookIds.length }})
            </view>
          </view>
        </view>

        <!-- 刷题范围（全部 / 50题分组 / 随机抽测，大题库自动显示） -->
        <view
          v-if="!useWrongBook && scopeOptions.length > 1"
          class="space-y-2.5"
        >
          <view class="flex items-center justify-between gap-3">
            <text class="text-sm text-fg-muted shrink-0 whitespace-nowrap">刷题范围</text>
            <view class="flex bg-page rounded-xl p-1 w-52 shrink-0">
              <view
                v-for="opt in scopeOptions"
                :key="opt.key"
                class="flex-1 text-center text-xs py-1.5 px-1.5 rounded-lg whitespace-nowrap transition-all duration-150"
                :class="scopeType === opt.key ? 'bg-surface text-brand font-medium shadow-sm' : 'text-fg-muted'"
                @tap="setScopeType(opt.key)"
              >
                {{ opt.label }}
              </view>
            </view>
          </view>

          <!-- 50 题分组选择面板 -->
          <view v-if="scopeType === 'group' && questionGroups.length" class="p-3 rounded-xl bg-page">
            <view class="flex items-center justify-between text-xs text-fg-muted">
              <text>选择分组（每 {{ GROUP_SIZE }} 题一组）</text>
              <text class="text-brand font-medium">{{ selectedGroup?.title }}</text>
            </view>
            <scroll-view
              v-if="questionGroups.length > 12"
              :scroll-y="true"
              class="mt-3"
              style="height: 152px;"
            >
              <view class="grid grid-cols-4 gap-2">
                <view
                  v-for="group in questionGroups"
                  :key="group.index"
                  class="py-2 px-1 rounded-lg text-center text-xs whitespace-nowrap transition-colors"
                  :class="selectedGroupIndex === group.index ? 'bg-brand text-white font-medium' : 'bg-surface text-fg-muted'"
                  @tap="selectedGroupIndex = group.index"
                >
                  {{ group.label }}
                </view>
              </view>
            </scroll-view>
            <view v-else class="grid grid-cols-4 gap-2 mt-3">
              <view
                v-for="group in questionGroups"
                :key="group.index"
                class="py-2 px-1 rounded-lg text-center text-xs whitespace-nowrap transition-colors"
                :class="selectedGroupIndex === group.index ? 'bg-brand text-white font-medium' : 'bg-surface text-fg-muted'"
                @tap="selectedGroupIndex = group.index"
              >
                {{ group.label }}
              </view>
            </view>
          </view>

          <!-- 随机抽测题量选择面板 -->
          <view v-if="scopeType === 'mock' && availableMockCounts.length" class="p-3 rounded-xl bg-page">
            <view class="text-xs text-fg-muted">随机抽取题量（不覆盖全量进度）</view>
            <view class="flex items-center gap-2 mt-3">
              <view
                v-for="cnt in availableMockCounts"
                :key="cnt"
                class="flex-1 py-2 rounded-lg text-center text-xs whitespace-nowrap transition-colors"
                :class="selectedMockCount === cnt ? 'bg-brand text-white font-medium' : 'bg-surface text-fg-muted'"
                @tap="selectedMockCount = cnt"
              >
                {{ cnt }} 题
              </view>
            </view>
          </view>
        </view>

        <!-- 出题顺序（随机抽测本身已乱序，无需重复选择） -->
        <view v-if="useWrongBook || scopeType !== 'mock'" class="flex items-center justify-between gap-3">
          <text class="text-sm text-fg-muted shrink-0 whitespace-nowrap">出题顺序</text>
          <view class="flex bg-page rounded-xl p-1 w-52 shrink-0">
            <view
              class="flex-1 text-center text-xs py-1.5 px-2 rounded-lg whitespace-nowrap transition-all duration-150"
              :class="!randomOrder ? 'bg-surface text-brand font-medium shadow-sm' : 'text-fg-muted'"
              @tap="setRandom(false)"
            >
              顺序
            </view>
            <view
              class="flex-1 text-center text-xs py-1.5 px-2 rounded-lg whitespace-nowrap transition-all duration-150"
              :class="randomOrder ? 'bg-surface text-brand font-medium shadow-sm' : 'text-fg-muted'"
              @tap="setRandom(true)"
            >
              乱序
            </view>
          </view>
        </view>

        <!-- 模式选择 -->
        <view class="flex items-center gap-1.5 pt-1">
          <text class="text-sm text-fg-muted shrink-0">选择模式开始</text>
          <view class="flex-1 h-px bg-line"></view>
        </view>
        <view class="grid grid-cols-2 gap-3">
          <view
            class="relative rounded-2xl border border-line bg-surface px-4 py-4 shadow-sm active:scale-[0.97] active:shadow transition-all duration-150"
            hover-class="opacity-90"
            @tap="startSession('study')"
          >
            <view class="flex items-center justify-between">
              <view class="w-9 h-9 rounded-xl bg-success-soft flex items-center justify-center">
                <text class="i-lucide-book-open w-5 h-5 text-success"></text>
              </view>
              <text class="i-lucide-arrow-right w-4 h-4 text-fg-subtle"></text>
            </view>
            <view class="text-base font-semibold text-fg mt-3">学习模式</view>
            <view class="text-xs text-fg-muted mt-1 leading-relaxed">
              直接看答案或开启默背，快速过题
            </view>
            <view class="flex items-center gap-1 mt-3 text-success font-medium text-sm">
              <text>开始学习</text>
              <text class="i-lucide-chevron-right w-4 h-4"></text>
            </view>
          </view>
          <view
            class="relative rounded-2xl border border-line bg-surface px-4 py-4 shadow-sm active:scale-[0.97] active:shadow transition-all duration-150"
            hover-class="opacity-90"
            @tap="startSession('practice')"
          >
            <view class="flex items-center justify-between">
              <view class="w-9 h-9 rounded-xl bg-brand-soft flex items-center justify-center">
                <text class="i-lucide-pencil-line w-5 h-5 text-brand"></text>
              </view>
              <text class="i-lucide-arrow-right w-4 h-4 text-fg-subtle"></text>
            </view>
            <view class="text-base font-semibold text-fg mt-3">
              {{ !useWrongBook && scopeType === 'mock' ? '模拟抽测' : '考试模式' }}
            </view>
            <view class="text-xs text-fg-muted mt-1 leading-relaxed">
              自测判题，错题自动收入错题本
            </view>
            <view class="flex items-center gap-1 mt-3 text-brand font-medium text-sm">
              <text>{{ !useWrongBook && scopeType === 'mock' ? '开始抽测' : '开始考试' }}</text>
              <text class="i-lucide-chevron-right w-4 h-4"></text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 刷题偏好设置抽屉 -->
    <AppModal
      v-if="showSettingsModal"
      title="刷题偏好"
      subtitle="修改后自动保存，对所有期末题库生效"
      icon="i-lucide-sliders-horizontal"
      sheet
      @close="showSettingsModal = false"
    >
      <view class="p-4 space-y-4">
        <view
          class="flex items-center justify-between gap-4 py-1"
          @tap="toggleSetting('instantJudge')"
        >
          <view class="flex-1 min-w-0">
            <view class="text-sm font-medium text-fg">单选/判断点击即判</view>
            <view class="text-xs text-fg-muted mt-0.5">点选项立刻出对错，无需再点提交按钮</view>
          </view>
          <view
            class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center"
            :class="settings.instantJudge ? 'bg-brand justify-end' : 'bg-line justify-start'"
          >
            <view class="w-5 h-5 rounded-full bg-white shadow-xs"></view>
          </view>
        </view>

        <view
          class="flex items-center justify-between gap-4 py-1"
          @tap="toggleSetting('autoNextOnCorrect')"
        >
          <view class="flex-1 min-w-0">
            <view class="text-sm font-medium text-fg">答对自动下一题</view>
            <view class="text-xs text-fg-muted mt-0.5">考试模式做对自动翻页，做错停留看正确答案</view>
          </view>
          <view
            class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center"
            :class="settings.autoNextOnCorrect ? 'bg-brand justify-end' : 'bg-line justify-start'"
          >
            <view class="w-5 h-5 rounded-full bg-white shadow-xs"></view>
          </view>
        </view>

        <view
          class="flex items-center justify-between gap-4 py-1"
          @tap="toggleSetting('tapCorrectToNext')"
        >
          <view class="flex-1 min-w-0">
            <view class="text-sm font-medium text-fg">判题后点正确项下一题</view>
            <view class="text-xs text-fg-muted mt-0.5">判题后点击正确答案选项可直接进入下一题</view>
          </view>
          <view
            class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center"
            :class="settings.tapCorrectToNext ? 'bg-brand justify-end' : 'bg-line justify-start'"
          >
            <view class="w-5 h-5 rounded-full bg-white shadow-xs"></view>
          </view>
        </view>

        <view
          class="flex items-center justify-between gap-4 py-1"
          @tap="toggleSetting('autoRemoveWrong')"
        >
          <view class="flex-1 min-w-0">
            <view class="text-sm font-medium text-fg">错题答对自动移出</view>
            <view class="text-xs text-fg-muted mt-0.5">在错题本中答对或标记已掌握后自动移出</view>
          </view>
          <view
            class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center"
            :class="settings.autoRemoveWrong ? 'bg-brand justify-end' : 'bg-line justify-start'"
          >
            <view class="w-5 h-5 rounded-full bg-white shadow-xs"></view>
          </view>
        </view>

        <view
          class="flex items-center justify-between gap-4 py-1"
          @tap="toggleSetting('studyMaskMode')"
        >
          <view class="flex-1 min-w-0">
            <view class="text-sm font-medium text-fg">学习模式默认默背</view>
            <view class="text-xs text-fg-muted mt-0.5">切到下一题时自动隐藏答案，点击后再揭晓</view>
          </view>
          <view
            class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center"
            :class="settings.studyMaskMode ? 'bg-brand justify-end' : 'bg-line justify-start'"
          >
            <view class="w-5 h-5 rounded-full bg-white shadow-xs"></view>
          </view>
        </view>

        <view
          class="flex items-center justify-between gap-4 py-1"
          @tap="toggleSetting('subSingleMode')"
        >
          <view class="flex-1 min-w-0">
            <view class="text-sm font-medium text-fg">复合题逐题展示</view>
            <view class="text-xs text-fg-muted mt-0.5">开启后阅读/听力等组题逐小题做，关闭则展开全部</view>
          </view>
          <view
            class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center"
            :class="settings.subSingleMode ? 'bg-brand justify-end' : 'bg-line justify-start'"
          >
            <view class="w-5 h-5 rounded-full bg-white shadow-xs"></view>
          </view>
        </view>

        <!-- 本项目错题本管理 -->
        <view class="pt-3 border-t border-line flex items-center justify-between gap-4">
          <view class="flex-1 min-w-0">
            <view class="text-sm font-medium text-fg">清空本项目错题本</view>
            <view class="text-xs text-fg-muted mt-0.5">
              {{ wrongBookIds.length > 0 ? `当前共有 ${wrongBookIds.length} 道错题` : '当前错题本为空' }}
            </view>
          </view>
          <view
            class="px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all"
            :class="wrongBookIds.length > 0 ? 'border border-danger text-danger bg-danger-soft active:scale-95' : 'border border-line text-fg-subtle bg-surface-muted'"
            @tap="clearWrongBook"
          >
            清空错题
          </view>
        </view>
      </view>
    </AppModal>

    <!-- 历史考试成绩抽屉 -->
    <ScoreHistoryModal
      v-if="showScoreModal"
      :project-id="projectId"
      :project-name="projectInfo.name"
      :scores="projectScores"
      @close="showScoreModal = false"
      @updated="handleScoresUpdated"
    />

    <!-- 已有进度时的友好选择弹窗 -->
    <AppModal
      v-if="conflictModal.visible"
      title="已有进行中的进度"
      icon="i-lucide-history"
      @close="closeConflictModal"
    >
      <view class="p-4 space-y-2.5">
        <view class="text-sm text-fg leading-relaxed">
          检测到「{{ getProgressTypeLabel(conflictModal.progress?.type) }}」有未完成的进度：
        </view>
        <view class="p-3 rounded-xl bg-page text-xs text-fg-muted">
          {{ conflictModal.progress ? getProgressInfoText(conflictModal.progress) : '' }}
        </view>
        <view
          v-if="conflictModal.wrongBookChanged"
          class="text-xs text-warning bg-warning-soft rounded-xl p-2.5"
        >
          错题本题目数量或内容已有更新，建议选择「重新开始」以包含最新错题。
        </view>
      </view>
      <template #footer>
        <view
          class="flex-1 h-10 rounded-full border border-line text-fg text-sm font-medium flex items-center justify-center active:bg-surface-muted"
          @tap="confirmRestartFromConflict"
        >
          重新开始
        </view>
        <view
          class="flex-1 h-10 rounded-full bg-brand text-white text-sm font-medium flex items-center justify-center active:opacity-90"
          @tap="confirmResumeFromConflict"
        >
          继续上次
        </view>
      </template>
    </AppModal>
  </view>
</template>

<script setup>
import { useThemePage } from '../../../composables/useThemePage'
import { useAuthStore } from '../../../stores/auth'
import { reactive, ref, computed, onMounted, onBeforeUnmount } from "vue";
import Taro from "@tarojs/taro";
import { statAPI } from "../../../api";
import AppModal from "../../../components/AppModal.vue";
import ProgressRing from "../components/ProgressRing.vue";
import ScoreHistoryModal from "../components/ScoreHistoryModal.vue";
import {
  DEFAULT_SETTINGS,
  GROUP_SIZE,
  MOCK_COUNT_OPTIONS,
  buildQuestionGroups,
  resolveProgressSlot,
  loadReviewSettings,
  saveReviewSettings,
  loadWrongBookIds,
  saveWrongBookIds,
  loadProjectProgressList,
  clearProjectProgress,
  getProgressStorageKey,
  checkWrongBookChanged,
  getProgressTypeLabel,
  getProgressInfoText,
  getProgressPercent,
  loadProjectScores,
  decodeRouteParam,
  buildQueryString,
} from "../storage";

const themeStore = useThemePage();
const authStore = useAuthStore();

defineOptions({
  name: "FinalReviewDetail",
});

const router = Taro.useRouter();
const projectId = Number(router.params?.id || 0);
const autoResumeType = decodeRouteParam(router.params?.autoResume || "");
let autoResumeHandled = false;

const progressUpdateTrigger = ref(0);
const projectInfo = ref({
  id: projectId,
  name: decodeRouteParam(router.params?.name) || "期末刷题项目",
  description: decodeRouteParam(router.params?.desc || ""),
  version: router.params?.version ?? null,
  total: Number(router.params?.total || 0),
});

const settings = reactive({ ...DEFAULT_SETTINGS });
const showSettingsModal = ref(false);
const showScoreModal = ref(false);
const randomOrder = ref(false);
const useWrongBook = ref(false);
const scopeType = ref("all"); // 'all' | 'group' | 'mock'
const selectedGroupIndex = ref(0);
const selectedMockCount = ref(30);
const wrongBookIds = ref([]);
const projectScores = ref([]);
const onlineCount = ref(null);
const onlineCountTimer = ref(null);
let lastOnlineFetchAt = 0;

const scoreSummary = computed(() => {
  const list = projectScores.value || [];
  if (!list.length) {
    return { count: 0, bestAccuracy: 0, avgAccuracy: 0, latest: null };
  }
  let best = 0;
  let sum = 0;
  for (const item of list) {
    const acc = Number(item.accuracy || 0);
    if (acc > best) best = acc;
    sum += acc;
  }
  return {
    count: list.length,
    bestAccuracy: best,
    avgAccuracy: Math.round(sum / list.length),
    latest: list[0],
  };
});

const handleScoresUpdated = (nextScores) => {
  projectScores.value = Array.isArray(nextScores) ? nextScores : [];
};

const conflictModal = reactive({
  visible: false,
  selectedMode: null,
  progress: null,
  wrongBookChanged: false,
});

const questionGroups = computed(() => buildQuestionGroups(projectInfo.value.total, GROUP_SIZE));
const selectedGroup = computed(
  () => questionGroups.value[selectedGroupIndex.value] || questionGroups.value[0] || null
);

const availableMockCounts = computed(() => {
  const total = projectInfo.value.total;
  if (total <= 20) return [];
  return MOCK_COUNT_OPTIONS.filter((cnt) => cnt < total);
});

const scopeOptions = computed(() => {
  const opts = [{ key: "all", label: "全部" }];
  if (questionGroups.value.length > 1) {
    opts.push({ key: "group", label: "分组" });
  }
  if (availableMockCounts.value.length > 0) {
    opts.push({ key: "mock", label: "抽测" });
  }
  return opts;
});

const effectiveScopeType = computed(() => (useWrongBook.value ? "all" : scopeType.value));

const syncLocalData = () => {
  Object.assign(settings, loadReviewSettings());
  wrongBookIds.value = loadWrongBookIds(projectId);
  projectScores.value = loadProjectScores(projectId);
  progressUpdateTrigger.value++;
};

const toggleSetting = (key) => {
  settings[key] = !settings[key];
  saveReviewSettings(settings);
};

const setRandom = (value) => {
  randomOrder.value = value;
};

const setSource = (value) => {
  useWrongBook.value = value;
};

const setScopeType = (value) => {
  scopeType.value = value;
  if (value === "mock" && availableMockCounts.value.length) {
    if (!availableMockCounts.value.includes(selectedMockCount.value)) {
      selectedMockCount.value = availableMockCounts.value.includes(30)
        ? 30
        : availableMockCounts.value[0];
    }
  }
};

const savedProgressList = computed(() => {
  progressUpdateTrigger.value;
  return loadProjectProgressList(projectId);
});

const navigateToSession = (params) => {
  const query = buildQueryString({
    id: projectId,
    name: projectInfo.value.name,
    version: projectInfo.value.version,
    total: projectInfo.value.total || "",
    ...params,
  });
  Taro.navigateTo({
    url: `/pages/final-review/session/index?${query}`,
  });
};

const openResumeSession = (progress) => {
  if (!authStore.requireAuth()) return;
  if (!progress) {
    Taro.showToast({ title: "未找到保存的进度", icon: "none" });
    return;
  }
  navigateToSession({
    action: "resume",
    resumeType: progress.type,
    isOld: progress.isOldVersion ? "1" : "0",
  });
};

const openFreshSession = (selectedMode) => {
  if (!authStore.requireAuth()) return;
  if (useWrongBook.value && !wrongBookIds.value.length) {
    Taro.showToast({ title: "错题本为空，请先做题", icon: "none" });
    return;
  }
  const scope = effectiveScopeType.value;
  const params = {
    action: "start",
    mode: selectedMode,
    random: scope === "mock" ? "1" : randomOrder.value ? "1" : "0",
    wrongBook: useWrongBook.value ? "1" : "0",
    scope,
  };
  if (scope === "group") {
    params.groupIndex = String(selectedGroupIndex.value);
    params.groupSize = String(GROUP_SIZE);
  } else if (scope === "mock") {
    params.mockCount = String(selectedMockCount.value);
  }
  navigateToSession(params);
};

const closeConflictModal = () => {
  conflictModal.visible = false;
  conflictModal.selectedMode = null;
  conflictModal.progress = null;
  conflictModal.wrongBookChanged = false;
};

const confirmResumeFromConflict = () => {
  const progress = conflictModal.progress;
  closeConflictModal();
  if (progress) {
    openResumeSession(progress);
  }
};

const confirmRestartFromConflict = () => {
  const selectedMode = conflictModal.selectedMode;
  const progressType = conflictModal.progress?.type;
  closeConflictModal();
  if (progressType) {
    clearProjectProgress(projectId, progressType);
    progressUpdateTrigger.value++;
  }
  if (selectedMode) {
    openFreshSession(selectedMode);
  }
};

const startSession = (selectedMode) => {
  if (!projectId) {
    Taro.showToast({ title: "缺少项目ID", icon: "error" });
    return;
  }
  if (!authStore.requireAuth()) return;
  if (useWrongBook.value && !wrongBookIds.value.length) {
    Taro.showToast({ title: "错题本为空，请先做题", icon: "none" });
    return;
  }

  const progressType = resolveProgressSlot({
    useWrongBook: useWrongBook.value,
    scopeType: effectiveScopeType.value,
    mode: selectedMode,
  });
  const storageKey = getProgressStorageKey(projectId, progressType);

  try {
    const existingProgress = Taro.getStorageSync(storageKey);
    if (
      existingProgress &&
      Number(existingProgress.projectId) === projectId &&
      existingProgress.questionIds?.length
    ) {
      conflictModal.selectedMode = selectedMode;
      conflictModal.progress = { ...existingProgress, type: progressType };
      conflictModal.wrongBookChanged =
        progressType === "wrongbook" ? checkWrongBookChanged(projectId, wrongBookIds.value) : false;
      conflictModal.visible = true;
      return;
    }
  } catch (error) {
    console.error("check existing progress failed", error);
  }

  openFreshSession(selectedMode);
};

const clearWrongBook = async () => {
  if (!wrongBookIds.value.length) {
    Taro.showToast({ title: "错题本已经是空的", icon: "none" });
    return;
  }
  try {
    const res = await Taro.showModal({
      title: "清空错题本",
      content: `确定要清空错题本吗？将删除 ${wrongBookIds.value.length} 道题目和错题本的学习与考试记录`,
      confirmText: "清空",
      cancelText: "取消",
      confirmColor: "#ef4444",
    });
    if (res.confirm) {
      wrongBookIds.value = [];
      saveWrongBookIds(projectId, []);
      clearProjectProgress(projectId, "wrongbook");
      progressUpdateTrigger.value++;
      Taro.showToast({ title: "已清空错题本", icon: "success", duration: 1500 });
    }
  } catch (error) {
    console.error("clear wrong book failed", error);
  }
};

const deleteProgress = (type, isOldVersion = false) => {
  if (!type && !isOldVersion) return;
  Taro.showModal({
    title: "删除暂存记录",
    content: "确定要删除这条暂存记录吗？",
    confirmColor: "#ef4444",
    success(res) {
      if (res.confirm) {
        clearProjectProgress(projectId, isOldVersion ? "old" : type);
        progressUpdateTrigger.value++;
        Taro.showToast({ title: "已删除", icon: "success", duration: 1000 });
      }
    },
  });
};

const fetchOnlineCount = async () => {
  if (!projectId || !authStore.isLoggedIn) return;
  try {
    const res = await statAPI.getProjectOnline(projectId);
    lastOnlineFetchAt = Date.now();
    if (typeof res === "object" && res !== null) {
      onlineCount.value = res.online_count ?? res.onlineCount ?? null;
    } else if (typeof res === "number") {
      onlineCount.value = res;
    }
  } catch (error) {
    console.error("fetchOnlineCount error", error);
  }
};

const startOnlineCountPolling = () => {
  if (!authStore.isLoggedIn || onlineCountTimer.value) return;
  onlineCountTimer.value = setInterval(() => {
    fetchOnlineCount();
  }, 60000);
};

const stopOnlineCountPolling = () => {
  if (onlineCountTimer.value) {
    clearInterval(onlineCountTimer.value);
    onlineCountTimer.value = null;
  }
};

onMounted(() => {
  syncLocalData();
  if (availableMockCounts.value.length && !availableMockCounts.value.includes(selectedMockCount.value)) {
    selectedMockCount.value = availableMockCounts.value[0];
  }
  if (projectInfo.value.name) {
    Taro.setNavigationBarTitle({ title: projectInfo.value.name }).catch(() => {});
  }
  if (autoResumeType && !autoResumeHandled) {
    autoResumeHandled = true;
    const target =
      savedProgressList.value.find((item) => item.type === autoResumeType) ||
      savedProgressList.value[0];
    if (target) {
      openResumeSession(target);
    }
  }
});

Taro.useDidShow(() => {
  syncLocalData();
  if (Date.now() - lastOnlineFetchAt >= 30000) {
    fetchOnlineCount();
  }
  startOnlineCountPolling();
});

Taro.useDidHide(() => {
  stopOnlineCountPolling();
});

onBeforeUnmount(() => {
  stopOnlineCountPolling();
});

const buildShareQuery = () =>
  buildQueryString({
    id: projectId,
    name: projectInfo.value.name || "期末刷题项目",
    version: projectInfo.value.version,
    total: projectInfo.value.total || "",
  });

const shareTitle = () =>
  projectInfo.value.name ? `期末刷题 · ${projectInfo.value.name}` : "江理一起来学期末刷题";

Taro.useShareAppMessage(() => ({
  title: shareTitle(),
  path: projectId ? `/pages/final-review/detail/index?${buildShareQuery()}` : "/pages/final-review/index",
}));

Taro.useShareTimeline(() => ({
  title: shareTitle(),
  query: projectId ? buildShareQuery() : "",
}));
</script>

<style scoped></style>
