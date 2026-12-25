<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page text-fg" :class="[themeStore.rootClass]">
    <view class="p-4 space-y-4 pb-16">
      <view class="bg-surface rounded-2xl p-4 shadow-sm">
        <view class="flex items-center justify-between gap-2">
          <view>
            <view class="text-base font-semibold text-fg line-clamp-1">
            {{ projectInfo.name }}
          </view>
          </view>
          <view v-if="onlineCount !== null" class="flex items-center gap-1 text-xs text-fg-muted shrink-0">
            <text>{{ onlineCount }} 人一起在学</text>
          </view>
        </view>
        <view class="mt-3 text-sm text-fg-muted leading-relaxed whitespace-pre-line">
          {{ projectInfo.description || "暂无项目简介" }}
        </view>
      </view>

      <view class="bg-surface rounded-2xl p-4 shadow-sm space-y-4">
        <template v-if="!mode">
          <!-- 标题 -->
          <view class="flex items-center justify-between">
            <view>
              <view class="text-base font-semibold text-fg">复习设置</view>
              <view class="text-xs text-fg-subtle mt-1">选择来源与顺序后，点下方卡片开始</view>
            </view>
            <!-- 清空错题本按钮 -->
            <view
              v-if="useWrongBook && wrongBookIds.length > 0"
              class="px-3 py-1 text-xs rounded-full border border-danger text-danger active:scale-[0.98] transition-all duration-150"
              @tap="clearWrongBook"
            >
              清空错题本
            </view>
          </view>

          <!-- 题目来源 -->
          <view class="flex items-center justify-between gap-3">
            <text class="text-sm text-fg-muted shrink-0">题目来源</text>
            <view class="flex bg-page rounded-xl p-1 w-40">
              <view
                class="flex-1 text-center text-xs py-1.5 rounded-lg transition-all duration-150"
                :class="!useWrongBook ? 'bg-surface text-brand font-medium shadow-sm' : 'text-fg-muted'"
                @tap="setSource(false)"
              >
                全部题
              </view>
              <view
                class="flex-1 text-center text-xs py-1.5 rounded-lg transition-all duration-150"
                :class="useWrongBook ? 'bg-surface text-brand font-medium shadow-sm' : 'text-fg-muted'"
                @tap="setSource(true)"
              >
                错题本
              </view>
            </view>
          </view>

          <!-- 出题顺序 -->
          <view class="flex items-center justify-between gap-3">
            <text class="text-sm text-fg-muted shrink-0">出题顺序</text>
            <view class="flex bg-page rounded-xl p-1 w-40">
              <view
                class="flex-1 text-center text-xs py-1.5 rounded-lg transition-all duration-150"
                :class="!randomOrder ? 'bg-surface text-brand font-medium shadow-sm' : 'text-fg-muted'"
                @tap="setRandom(false)"
              >
                顺序
              </view>
              <view
                class="flex-1 text-center text-xs py-1.5 rounded-lg transition-all duration-150"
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
                直接展示答案，点正确选项进入下一题
              </view>
              <view class="flex items-center gap-1 mt-3 text-fg-muted font-medium text-sm">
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
              <view class="text-base font-semibold text-fg mt-3">考试模式</view>
              <view class="text-xs text-fg-muted mt-1 leading-relaxed">
                不展示答案，作答后才显示对错
              </view>
              <view class="flex items-center gap-1 mt-3 text-fg-muted font-medium text-sm">
                <text>开始考试</text>
                <text class="i-lucide-chevron-right w-4 h-4"></text>
              </view>
            </view>
          </view>

          <!-- 暂存记录 -->
          <view v-if="savedProgressList.length > 0" class="border-t border-line pt-3">
            <view class="text-xs text-fg-muted mb-1">暂存记录</view>
            <view class="divide-y divide-line">
              <view
                v-for="(progress, index) in savedProgressList"
                :key="index"
                class="flex items-center justify-between py-3 active:opacity-70 transition-opacity"
                @tap="resumeProgress(progress)"
              >
                <view class="flex-1 min-w-0">
                  <view class="flex items-center gap-1.5">
                    <text class="i-lucide-history w-3.5 h-3.5 text-fg-subtle shrink-0"></text>
                    <text class="text-sm font-medium text-fg">{{ getProgressTypeLabel(progress.type) }}</text>
                  </view>
                  <view class="text-xs text-fg-muted mt-1 line-clamp-1">
                    {{ getProgressInfo(progress) }}
                  </view>
                </view>
                <view class="flex items-center gap-1 shrink-0 ml-2">
                  <view
                    class="px-3 py-1 text-xs rounded-full border border-brand text-brand active:scale-95 transition-transform"
                    @tap.stop="resumeProgress(progress)"
                  >
                    继续
                  </view>
                  <view
                    class="w-7 h-7 flex items-center justify-center rounded-full text-fg-subtle active:bg-danger-soft active:text-danger transition-colors"
                    @tap.stop="deleteProgress(progress.type, progress.isOldVersion)"
                  >
                    <text class="i-lucide-trash-2 w-4 h-4"></text>
                  </view>
                </view>
              </view>
            </view>
          </view>
        </template>
        <template v-else>
          <view class="flex items-center justify-between">
            <view>
              <view class="text-base font-medium text-fg">当前练习</view>
              <view class="text-xs text-fg-muted mt-1">
                {{ modeLabel }} · {{ orderLabel }}
              </view>
            </view>
            <view
              class="px-3 py-2 text-xs rounded-full border border-line text-fg-muted"
              @tap="handleBackToSelection"
            >
              返回
            </view>
          </view>
        </template>
      </view>

      <view
        v-if="mode && questionIds.length"
        class="bg-surface rounded-2xl p-4 shadow-sm"
      >
        <view class="flex items-center justify-between text-sm text-fg-muted">
          <text>题目进度</text>
          <text>{{ progressText }}</text>
        </view>
        <view class="w-full mt-3">
          <slider
            class="m-0"
            :min="1"
            :max="questionIds.length || 1"
            :value="(isSliding ? sliderIndex : currentIndex) + 1"
            block-size="16"
            track-size="8"
            :activeColor="sliderActiveColor"
            :backgroundColor="sliderBackgroundColor"
            @changing="handleSliderChanging"
            @change="handleSliderChange"
          />
        </view>
      </view>

      <view
        v-if="mode && !currentQuestion && (loadingList || loadingQuestion)"
        class="bg-surface rounded-2xl p-8 shadow-sm text-center text-fg-subtle"
      >
        正在加载题目...
      </view>

      <view
        v-if="mode && !loadingList && !loadingQuestion && !questionIds.length"
        class="bg-surface rounded-2xl p-8 shadow-sm text-center text-fg-subtle"
      >
        暂无题目，稍后再试
      </view>
      <view
        v-if="mode && !currentQuestion && !loadingQuestion && failedIndex !== null"
        class="bg-surface rounded-2xl p-8 shadow-sm text-center text-brand"
        @tap="loadQuestionDetail(failedIndex)"
      >
        题目加载失败，点击重试
      </view>

      <view
        v-if="sessionFinished"
        class="bg-surface rounded-2xl p-6 shadow-sm text-center"
      >
        <view class="text-lg font-semibold text-fg">本次复习已完成</view>
        <view class="text-sm text-fg-muted mt-2">
          可切换模式继续巩固知识
        </view>
        <view class="mt-4 flex gap-3">
          <view
            class="flex items-center justify-center flex-1 h-11 rounded-full border border-line text-fg"
            @tap="resetSession"
          >
            重新选择
          </view>
          <view
            class="flex items-center justify-center flex-1 h-11 rounded-full bg-brand text-white"
            @tap="startSession(mode)"
          >
            再刷一遍
          </view>
        </view>
      </view>

      <view
        id="question-container"
        v-if="currentQuestion"
        class="relative bg-surface rounded-2xl p-5 shadow-sm"
      >
        <view
          v-if="loadingQuestion"
          class="absolute inset-0 z-10 flex flex-col items-center justify-center bg-surface/70 text-fg-subtle text-sm"
        >
          正在加载下一题...
        </view>
        <view
          class="space-y-4"
          :class="loadingQuestion ? 'pointer-events-none opacity-60' : ''"
        >
          <view class="flex items-center justify-between">
            <view class="px-3 py-1 rounded-full text-xs bg-brand-soft text-brand">
              {{ questionTypeText }}
            </view>
            <view class="text-xs text-fg-subtle">
              第 {{ currentIndex + 1 }} / {{ questionIds.length }} 题
            </view>
          </view>
          <view>
            <text class="text-fg text-base" :user-select="true">
            {{ currentQuestion.title }}
          </text>
          </view>


          <view
            v-if="mode"
            class="flex justify-end items-center gap-2 pt-1"
          >
            <view
              v-if="mode === 'study'"
              class="px-3 py-1 rounded-full border text-xs"
              :class="showAnswer ? 'border-line text-brand bg-brand-soft' : 'border-line text-fg-muted bg-page'"
              @tap="showAnswer = !showAnswer"
            >
              {{ showAnswer ? "隐藏答案" : "显示答案" }}
            </view>
            <view
              class="px-3 py-1 rounded-full border text-xs"
              :class="inWrongBook ? 'border-success text-success bg-success-soft' : 'border-danger text-danger bg-danger-soft'"
              @tap="toggleWrongBook()"
            >
              {{ inWrongBook ? "移出错题本" : "加入错题本" }}
            </view>
          </view>

          <view
            v-if="currentQuestion.sub_questions && currentQuestion.sub_questions.length"
            class="space-y-4"
          >
          <!-- 父子题（多题展示） -->
            <view
              v-for="(sub, index) in currentQuestion.sub_questions"
              :key="sub.id"
            >
              <text class="text-fg text-base" :user-select="true">
                {{ sub.title }}
              </text>
              <view class="mt-3 space-y-2">
                <view
                  v-for="option in getOptions(sub)"
                  :key="option.key"
                  class="p-3 rounded-xl border flex items-center justify-between"
                  :class="getOptionClass(sub, option.key, sub.id)"
                  @tap="handleOptionTap(option.key, sub, sub.id)"
                >
                  <view class="flex items-center gap-2">
                    <text class="text-[30rpx]">{{ option.label }}</text>
                  </view>
                </view>
              </view>
              <!-- 分割线：在非最后一个子题后显示 -->
              <view
                v-if="index < currentQuestion.sub_questions.length - 1"
                class="mt-4 h-[1px] bg-line"
              ></view>
            </view>
          </view>

          <view
            v-else-if="currentQuestion.type === 2"
            class="space-y-3"
          >
            <textarea
              v-if="mode === 'practice'"
              class="box-border border-solid border-[1px] border-line rounded-lg h-20 resize-none w-full p-2"
              placeholder="请输入你的答案"
              :value="answerState.textAnswer"
              @input="onTextAnswerInput"
            />
          </view>

          <view
            v-else
            class="space-y-2"
          >
          <!-- 普通选择 -->
            <view
              v-for="option in getOptions(currentQuestion)"
              :key="option.key"
              class="p-3 rounded-2xl border flex items-center justify-between"
              :class="getOptionClass(currentQuestion, option.key)"
              @tap="handleOptionTap(option.key, currentQuestion)"
            >
              <view class="flex items-center gap-2">
                <text class="text-[30rpx]">{{ option.label }}</text>
              </view>
            </view>
          </view>

          <view
            v-if="currentQuestion.type === 2 && ((mode === 'study' && showAnswer) || (mode === 'practice' && hasSubmitted))"
          >
          <view class="text-brand mb-2 text-[30rpx]">参考答案</view>
          <text class="text-fg whitespace-pre-wrap leading-relaxed text-[30rpx]" :user-select="true">{{ getCorrectText(currentQuestion) }}</text>
          </view>

          <view class="pt-2">
            <view
              v-if="mode === 'practice'"
              class="flex gap-3"
            >
              <view
                class="flex-1 flex items-center justify-center h-11 rounded-full text-sm font-medium border"
                :class="isFirstQuestion ? 'border-line text-fg-subtle bg-surface-muted' : 'border-line text-fg bg-surface'"
                @tap="!isFirstQuestion && goPrevQuestion()"
              >
                上一题
              </view>
              <view
                class="flex-1 flex items-center justify-center h-11 rounded-full text-sm font-medium"
                :class="hasSubmitted ? 'bg-success text-white' : canSubmit ? 'bg-brand text-white' : 'bg-line text-fg-subtle'"
                :disabled="!canSubmit && !hasSubmitted"
                @tap="hasSubmitted ? goNextQuestion() : handleSubmit()"
              >
                {{ hasSubmitted ? "下一题" : "提交答案" }}
              </view>
            </view>
            <view
              v-else
              class="flex gap-3"
            >
              <view
                class="flex-1 flex items-center justify-center h-11 rounded-full text-sm font-medium border"
                :class="isFirstQuestion ? 'border-line text-fg-subtle bg-surface-muted' : 'border-line text-fg bg-surface'"
                @tap="!isFirstQuestion && goPrevQuestion()"
              >
                上一题
              </view>
              <view
                class="flex-1 flex items-center justify-center h-11 rounded-full bg-success text-white text-sm font-medium"
                @tap="goNextQuestion"
              >
                下一题
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../../composables/useThemePage'
import { reactive, ref, computed, onMounted, onBeforeUnmount, nextTick } from "vue";
import Taro from "@tarojs/taro";
import { showNativeModal } from "../../../utils/modal";
import { questionsAPI, statAPI } from "../../../api";

const themeStore = useThemePage()

defineOptions({
  name: "FinalReviewDetail",
});

// 进度条颜色跟随主题（slider 原生组件需要十六进制颜色值）
const sliderActiveColor = computed(() => themeStore.tokens.themeBrand);
const sliderBackgroundColor = computed(() => themeStore.tokens.themeLine);

const router = Taro.useRouter();
const decodeParam = (value = "") => {
  try {
    // 先将 + 替换为空格，因为 decodeURIComponent 不会处理 +
    return decodeURIComponent(value.replace(/\+/g, " "));
  } catch (error) {
    return value;
  }
};

const projectId = Number(router.params?.id || 0);
const STORAGE_KEY_OLD = `finalReviewProgress:${projectId}`; // 旧版存储键（向前兼容）
const STORAGE_KEY_STUDY = `finalReviewProgress:${projectId}:study`;
const STORAGE_KEY_PRACTICE = `finalReviewProgress:${projectId}:practice`;
const STORAGE_KEY_WRONGBOOK = `finalReviewProgress:${projectId}:wrongbook`;
const WRONG_BOOK_KEY = `finalReviewWrongBook:${projectId}`;
const progressUpdateTrigger = ref(0); // 用于触发 computed 更新
const projectInfo = ref({
  id: projectId,
  name: decodeParam(router.params?.name) || "期末刷题项目",
  description: decodeParam(router.params?.desc || ""),
  version: router.params?.version || null, // 从路由参数获取版本号
});

const mode = ref(null); // 'study' | 'practice'
const randomOrder = ref(false);
const useWrongBook = ref(false); // false: 全部题, true: 错题本
const loadingList = ref(false);
const loadingQuestion = ref(false);
const failedIndex = ref(null);
const questionIds = ref([]);
const currentIndex = ref(-1);
const sliderIndex = ref(0);
const isSliding = ref(false);
const currentQuestion = ref(null);
const sessionFinished = ref(false);
const hasSubmitted = ref(false);
const resultStatus = ref(null); // 'correct' | 'incorrect' | 'partial' | 'text'
const wrongBookIds = ref([]);
const showAnswer = ref(true); // 学习模式下控制答案显示/隐藏
const onlineCount = ref(null); // 在线人数
const onlineCountTimer = ref(null); // 在线人数轮询定时器ID
let lastOnlineFetchAt = 0;
let saveProgressTimer = null;
let autoNextTimer = null;
let sessionId = 0;
let questionRequestId = 0;
const QUESTION_CACHE_LIMIT = 40;
const questionCache = new Map();
const questionInflight = new Map();
const sessionVersion = ref(null); // 当前会话使用的version（新建会话时使用URL的version，恢复进度时使用记录中的version）

const answerState = reactive({
  optionKey: "",
  textAnswer: "",
  subAnswers: {},
});
const subJudgeState = reactive({});

const progressText = computed(() => {
  if (!questionIds.value.length) {
    return "0/0";
  }
  const baseIndex = isSliding.value
    ? sliderIndex.value
    : Math.max(currentIndex.value, 0);
  const display = Math.min(baseIndex + 1, questionIds.value.length);
  return `${display}/${questionIds.value.length}`;
});

const isFirstQuestion = computed(() => currentIndex.value <= 0);
const inWrongBook = computed(
  () =>
    !!currentQuestion.value &&
    wrongBookIds.value.includes(currentQuestion.value.id)
);

const progressPercent = computed(() => {
  if (!questionIds.value.length) return 0;
  if (sessionFinished.value) return 100;
  const current = Math.max(currentIndex.value, 0);
  const completed = current + (currentQuestion.value ? 1 : 0);
  return Math.min(100, (completed / questionIds.value.length) * 100);
});

const displayQuestionIndex = computed(() => {
  if (!questionIds.value.length) return 0;
  if (isSliding.value) {
    return sliderIndex.value + 1;
  }
  return currentIndex.value + 1;
});

const questionTypeText = computed(() => {
  const question = currentQuestion.value;
  if (!question) return "题目";
  if (isMultiChoice(question)) return "多选题";
  return getQuestionTypeText(question.type);
});
const modeLabel = computed(() => {
  if (mode.value === "study") return "学习模式";
  if (mode.value === "practice") return "考试模式";
  return "待选择";
});
const orderLabel = computed(() => (randomOrder.value ? "乱序答题" : "顺序答题"));

const savedProgressList = computed(() => {
  // 触发更新
  progressUpdateTrigger.value;

  const list = [];
  try {
    // 学习模式进度
    const studyProgress = Taro.getStorageSync(STORAGE_KEY_STUDY);
    if (studyProgress && Number(studyProgress.projectId) === projectId && studyProgress.questionIds?.length) {
      list.push({ ...studyProgress, type: 'study' });
    }

    // 考试模式进度
    const practiceProgress = Taro.getStorageSync(STORAGE_KEY_PRACTICE);
    if (practiceProgress && Number(practiceProgress.projectId) === projectId && practiceProgress.questionIds?.length) {
      list.push({ ...practiceProgress, type: 'practice' });
    }

    // 错题本进度
    const wrongbookProgress = Taro.getStorageSync(STORAGE_KEY_WRONGBOOK);
    if (wrongbookProgress && Number(wrongbookProgress.projectId) === projectId && wrongbookProgress.questionIds?.length) {
      list.push({ ...wrongbookProgress, type: 'wrongbook' });
    }

    // 向前兼容：检查旧版存储
    const oldProgress = Taro.getStorageSync(STORAGE_KEY_OLD);
    if (oldProgress && Number(oldProgress.projectId) === projectId && oldProgress.questionIds?.length && oldProgress.mode) {
      // 根据旧版存储的内容判断类型
      let oldType = 'practice'; // 默认为考试模式
      if (oldProgress.useWrongBook) {
        oldType = 'wrongbook';
      } else if (oldProgress.mode === 'study') {
        oldType = 'study';
      } else if (oldProgress.mode === 'practice') {
        oldType = 'practice';
      }

      // 添加到列表，标记为旧版记录
      list.push({
        ...oldProgress,
        type: oldType,
        isOldVersion: true // 标记为旧版记录
      });
    }
  } catch (error) {
    console.error("load saved progress list failed", error);
  }

  // 按时间戳倒序排列
  return list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
});

const getProgressTypeLabel = (type) => {
  switch (type) {
    case 'study':
      return '学习模式';
    case 'practice':
      return '考试模式';
    case 'wrongbook':
      return '错题本';
    default:
      return '未知';
  }
};

const getProgressInfo = (progress) => {
  const orderText = progress.randomOrder ? "乱序" : "顺序";
  const current = Math.min((progress.currentIndex ?? 0) + 1, progress.questionIds?.length || 0);
  const total = progress.questionIds?.length || 0;

  // 根据类型显示不同的信息
  if (progress.type === 'wrongbook') {
    // 错题本类型：显示模式信息（如果有）
    const modeText = progress.mode === 'study' ? '学习模式' : progress.mode === 'practice' ? '考试模式' : '';
    if (modeText) {
      return `${orderText} · ${modeText} · 进度 ${current}/${total}`;
    }
    return `${orderText} · 进度 ${current}/${total}`;
  } else {
    // 学习模式和考试模式：显示题目来源
    const sourceText = progress.useWrongBook ? "错题本" : "全部题";
    return `${orderText} · ${sourceText} · 进度 ${current}/${total}`;
  }
};

const canSubmit = computed(() => {
  if (mode.value !== "practice" || !currentQuestion.value || hasSubmitted.value) return false;
  if (currentQuestion.value.sub_questions?.length) {
    const total = currentQuestion.value.sub_questions.length;
    const answered = Object.keys(answerState.subAnswers).filter((key) => answerState.subAnswers[key]).length;
    return answered === total;
  }
  if (currentQuestion.value.type === 2) {
    return !!answerState.textAnswer.trim();
  }
  return !!answerState.optionKey;
});

const setRandom = (value) => {
  randomOrder.value = value;
};

// 检查错题本数据是否有更新
const checkWrongBookUpdate = () => {
  try {
    const savedProgress = Taro.getStorageSync(STORAGE_KEY_WRONGBOOK);
    if (!savedProgress || Number(savedProgress.projectId) !== projectId) {
      return false; // 没有保存的进度，不算更新
    }

    // 比较当前错题本ID列表和保存的进度中的错题本ID列表
    const savedQuestionIds = savedProgress.questionIds || [];
    const currentWrongBookIds = wrongBookIds.value || [];

    // 排序后比较，避免顺序不同导致的误判
    const savedSorted = [...savedQuestionIds].sort((a, b) => a - b);
    const currentSorted = [...currentWrongBookIds].sort((a, b) => a - b);

    // 如果长度不同或内容不同，说明有更新
    if (savedSorted.length !== currentSorted.length) {
      return true;
    }

    for (let i = 0; i < savedSorted.length; i++) {
      if (savedSorted[i] !== currentSorted[i]) {
        return true;
      }
    }

    return false;
  } catch (error) {
    console.error("check wrong book update failed", error);
    return false;
  }
};

const setSource = (value) => {
  useWrongBook.value = value;
};

const startSession = async (selectedMode) => {
  if (!projectId) {
    Taro.showToast({ title: "缺少项目ID", icon: "error" });
    return;
  }
  if (useWrongBook.value && !wrongBookIds.value.length) {
    Taro.showToast({ title: "错题本为空，请先做题", icon: "none" });
    return;
  }
  if (loadingList.value) return;
  const session = sessionId;

  // 检查是否有已存在的对应记录
  let storageKey;
  if (useWrongBook.value) {
    storageKey = STORAGE_KEY_WRONGBOOK;
  } else if (selectedMode === 'study') {
    storageKey = STORAGE_KEY_STUDY;
  } else {
    storageKey = STORAGE_KEY_PRACTICE;
  }

  try {
    const existingProgress = Taro.getStorageSync(storageKey);
    if (existingProgress && Number(existingProgress.projectId) === projectId && existingProgress.questionIds?.length) {
      // 如果是错题本，先提示是否覆盖
      if (useWrongBook.value) {
        const res = await showNativeModal({
          title: "覆盖已存在的记录",
          content: "检测到已存在的错题本记录，是否覆盖并重新开始？",
          confirmText: "覆盖",
          cancelText: "取消",
          destructive: true,
        });

        if (session !== sessionId) return;
        if (!res.confirm) {
          // 用户选择不覆盖，检测是否有变化
          const hasUpdate = checkWrongBookUpdate();
          if (hasUpdate) {
            // 有变化，提示用户
            await showNativeModal({
              title: "错题本数据已更新",
              content: "错题本内容有变化，建议重新开始",
              confirmText: "知道了",
              showCancel: false,
            });
          }
          // 用户取消，不开始
          return;
        }

        // 用户确认覆盖，清除记录
        clearProgress('wrongbook');
      } else {
        // 非错题本，提示是否覆盖
        const progressType = selectedMode === 'study' ? '学习模式' : '考试模式';
        const res = await showNativeModal({
          title: "覆盖已存在的记录",
          content: `检测到已存在的${progressType}记录，是否覆盖并重新开始？`,
          confirmText: "覆盖",
          cancelText: "取消",
          destructive: true,
        });

        if (session !== sessionId) return;
        if (!res.confirm) {
          // 用户取消，不开始
          return;
        }

        // 用户确认覆盖，清除对应记录
        clearProgress(selectedMode === 'study' ? 'study' : 'practice');
      }
    }
  } catch (error) {
    console.error("check existing progress failed", error);
  }

  // 不清除进度，保留所有类型的暂存记录
  // 用户可以通过返回选择界面来暂存当前进度
  if (session !== sessionId) return;
  mode.value = selectedMode;
  // 新建会话时，使用URL中的最新version
  sessionVersion.value = projectInfo.value.version;
  await loadQuestionIds();
};

const resetAnswers = () => {
  hasSubmitted.value = false;
  resultStatus.value = null;
  answerState.optionKey = "";
  answerState.textAnswer = "";
  answerState.subAnswers = {};
  Object.keys(subJudgeState).forEach((key) => delete subJudgeState[key]);
  showAnswer.value = true;
};

const cancelQuestionLoad = () => {
  questionRequestId++;
  clearTimeout(autoNextTimer);
  loadingQuestion.value = false;
  isSliding.value = false;
};

const endSession = () => {
  sessionId++;
  cancelQuestionLoad();
  clearTimeout(saveProgressTimer);
  saveProgressTimer = null;
  loadingList.value = false;
  failedIndex.value = null;
  questionCache.clear();
  questionInflight.clear();
};

const resetSessionState = () => {
  endSession();
  questionIds.value = [];
  currentIndex.value = -1;
  sliderIndex.value = 0;
  currentQuestion.value = null;
  resetAnswers();
  sessionFinished.value = false;
};

const loadQuestionIds = async () => {
  resetSessionState();
  const session = sessionId;
  loadingList.value = true;
  try {
    let list = [];

    if (useWrongBook.value) {
      list = [...wrongBookIds.value];
      // 按需打乱顺序
      if (randomOrder.value) {
        list = list
          .map((id) => ({ id, sort: Math.random() }))
          .sort((a, b) => a.sort - b.sort)
          .map((item) => item.id);
      }
    } else {
      const res = await questionsAPI.getQuestionIds({
        project_id: projectId,
        random: randomOrder.value,
      });
      list = extractQuestionIds(res);
    }

    if (session !== sessionId) return;
    questionIds.value = list;
    if (list.length) {
      await loadQuestionDetail(0);
    } else {
      sessionFinished.value = false;
    }
  } catch (error) {
    console.error("loadQuestionIds error", error);
  } finally {
    if (session === sessionId) loadingList.value = false;
  }
};

const extractQuestionIds = (res) => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.question_ids)) return res.question_ids;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.list)) return res.list;
  return [];
};

const fetchQuestionCached = async (questionId, prefetch = false) => {
  if (questionCache.has(questionId)) {
    const cached = questionCache.get(questionId);
    questionCache.delete(questionId);
    questionCache.set(questionId, cached);
    return cached;
  }
  const pending = questionInflight.get(questionId);
  if (pending) return pending.task;
  const session = sessionId;
  const task = questionsAPI
    .getQuestionDetail(questionId, { silent: prefetch })
    .then((res) => {
      const normalized = normalizeQuestion(res);
      if (session !== sessionId || !normalized) return null;
      questionCache.set(questionId, normalized);
      if (questionCache.size > QUESTION_CACHE_LIMIT) {
        questionCache.delete(questionCache.keys().next().value);
      }
      return normalized;
    })
    .finally(() => {
      if (session === sessionId) questionInflight.delete(questionId);
    });
  questionInflight.set(questionId, { task, prefetch });
  return task;
};

const prefetchQuestion = (index) => {
  if (index < 0 || index >= questionIds.value.length) return;
  const nextId = questionIds.value[index];
  if (!nextId || questionCache.has(nextId) || questionInflight.has(nextId)) return;
  fetchQuestionCached(nextId, true).catch(() => {});
};

const loadQuestionDetail = async (index, shouldScroll = false) => {
  if (index < 0 || index >= questionIds.value.length) return;
  clearTimeout(autoNextTimer);
  const requestId = ++questionRequestId;
  const questionId = questionIds.value[index];
  const joiningPrefetch = questionInflight.get(questionId)?.prefetch;
  failedIndex.value = null;
  loadingQuestion.value = !questionCache.has(questionId);
  try {
    const normalized = await fetchQuestionCached(questionId);
    if (requestId !== questionRequestId) return;
    if (!normalized) throw new Error('题目数据为空');
    resetAnswers();
    currentIndex.value = index;
    sliderIndex.value = index;
    isSliding.value = false;
    currentQuestion.value = normalized;
    loadingQuestion.value = false;
    scheduleSaveProgress();
    // 后台静默预取下一题
    prefetchQuestion(index + 1);

    // 只有通过按钮切换时才自动滚动到题目
    if (shouldScroll) {
      await nextTick();
      if (requestId === questionRequestId) scrollToQuestion();
    }
    return true;
  } catch (error) {
    if (requestId !== questionRequestId) return;
    // 用户已经切到预取中的题目时，静默请求失败后按正常方式重试一次。
    if (joiningPrefetch) return loadQuestionDetail(index, shouldScroll);
    failedIndex.value = index;
    console.error("loadQuestionDetail error", error);
  } finally {
    if (requestId === questionRequestId) {
      loadingQuestion.value = false;
      isSliding.value = false;
      sliderIndex.value = Math.max(currentIndex.value, 0);
    }
  }
};

/**
 * 检查题目是否在可视区域内，如果不在则自动滚动到题目位置
 */
const scrollToQuestion = () => {
  const requestId = questionRequestId;
  try {
    // 获取系统信息
    const windowInfo = Taro.getWindowInfo();
    const windowHeight = windowInfo.windowHeight || 667; // 默认值作为备用

    // 创建选择器查询
    const query = Taro.createSelectorQuery();

    // 查询题目容器的位置信息
    query.select('#question-container').boundingClientRect();

    // 查询页面滚动位置
    query.selectViewport().scrollOffset();

    query.exec((res) => {
      if (requestId !== questionRequestId || !res || res.length < 2) {
        return;
      }

      const questionRect = res[0];
      const scrollInfo = res[1];

      // 如果没有获取到题目容器信息，则不进行滚动
      if (!questionRect) {
        return;
      }

      const { top, height } = questionRect;
      const { scrollTop } = scrollInfo;

      // 检查题目是否完全在可视区域内
      const isTopVisible = top >= 0;
      const isBottomVisible = (top + height) <= windowHeight;
      const isFullyVisible = isTopVisible && isBottomVisible;

      // 如果题目没有完全显示，则滚动到题目位置
      if (!isFullyVisible) {
        // 计算需要滚动到的位置，留出一些顶部空间（20px）
        const targetScrollTop = scrollTop + top - 20;

        Taro.pageScrollTo({
          scrollTop: Math.max(0, targetScrollTop),
          duration: 300, // 平滑滚动300ms
        }).catch((err) => {
          console.warn("滚动到题目位置失败", err);
        });
      }
    });
  } catch (error) {
    console.warn("scrollToQuestion error", error);
  }
};

const normalizeQuestion = (raw) => {
  if (!raw) return null;
  const question = {
    ...raw,
    options: raw.options || (raw.type === 3 ? ["正确", "错误"] : []),
  };
  if (Array.isArray(raw.sub_questions)) {
    question.sub_questions = raw.sub_questions.map((sub) => ({
      ...sub,
      options: sub.options || (sub.type === 3 ? ["正确", "错误"] : []),
    }));
  }
  return question;
};

const getOptions = (question) => {
  if (!question || !Array.isArray(question.options)) return [];
  return question.options.map((label, index) => ({
    key: String.fromCharCode(65 + index),
    label,
  }));
};

const getQuestionTypeText = (type) => {
  switch (Number(type)) {
    case 1:
      return "单选题";
    case 2:
      return "填空/简答题";
    case 3:
      return "判断题";
    case 4:
      return "多选题";
    default:
      return "题目";
  }
};

const getJudgeKey = (question) => {
  const answer = String(question?.answer || "").trim().toUpperCase();
  if (["正确", "对", "TRUE", "T", "A"].includes(answer)) return "A";
  if (["错误", "错", "FALSE", "F", "B"].includes(answer)) return "B";
  return "";
};

const getCorrectKeys = (question) => {
  if (!question) return [];
  if (Number(question.type) === 3) {
    const key = getJudgeKey(question);
    return key ? [key] : [];
  }

  const options = getOptions(question);
  const raw = String(question.answer ?? "").trim();
  if (!options.length || !raw) return [];

  // 管理端允许答案填选项原文、单个字母或多个字母（如 A / AC / A,C）
  const textMatches = options
    .filter((option) => option.label === raw)
    .map((option) => option.key);
  if (textMatches.length) return textMatches;

  const compact = raw.toUpperCase().replace(/[\s,，、;；/]+/g, "");
  if (!/^[A-Z]+$/.test(compact)) return [];

  const optionKeys = new Set(options.map((option) => option.key));
  return [...new Set([...compact].filter((key) => optionKeys.has(key)))];
};

const getCorrectKey = (question) => getCorrectKeys(question)[0] || "";

const getSelectedKeys = (value) =>
  [...new Set(String(value || "").split("").filter(Boolean))];

const isMultiChoice = (question) => {
  if (!question) return false;
  const type = Number(question.type);
  return type === 4 || (type === 1 && getCorrectKeys(question).length > 1);
};

const isAnswerExact = (question, value) => {
  const correctKeys = getCorrectKeys(question).sort();
  const selectedKeys = getSelectedKeys(value).sort();
  return (
    correctKeys.length > 0 &&
    correctKeys.length === selectedKeys.length &&
    correctKeys.every((key, index) => key === selectedKeys[index])
  );
};

const getCorrectText = (question) => {
  if (!question) return "";
  if (question.type === 2) return question.answer || "";
  const keys = getCorrectKeys(question);
  const matched = getOptions(question).filter((item) => keys.includes(item.key));
  if (matched.length > 1) {
    return matched.map((item) => `${item.key}. ${item.label}`).join("；");
  }
  return matched[0]?.label || question.answer || "";
};

const handleOptionTap = (optionKey, question, subId = null) => {
  if (!question || loadingQuestion.value) return;
  clearTimeout(autoNextTimer);
  const isPractice = mode.value === "practice";
  const hasSubQuestions = !!question.sub_questions?.length;
  const isEssay = Number(question.type) === 2;

  if (subId) {
    const judge = subJudgeState[subId];
    if (judge?.submitted) {
      return;
    }
  }

  if (isPractice && hasSubmitted.value) {
    if (!subId && !hasSubQuestions && !isEssay) {
      const correctKey = getCorrectKey(question);
      if (optionKey === correctKey) {
        goNextQuestion();
      }
    }
    return;
  }

  const previousSelection = subId
    ? answerState.subAnswers[subId]
    : answerState.optionKey;

  if (isMultiChoice(question)) {
    const selectedKeys = new Set(getSelectedKeys(previousSelection));
    if (selectedKeys.has(optionKey)) {
      selectedKeys.delete(optionKey);
    } else {
      selectedKeys.add(optionKey);
    }
    const nextSelection = [...selectedKeys].sort().join("");

    if (subId) {
      answerState.subAnswers = {
        ...answerState.subAnswers,
        [subId]: nextSelection,
      };
      if (isPractice) {
        subJudgeState[subId] = { submitted: false, result: null };
      }
    } else {
      answerState.optionKey = nextSelection;
    }
    return;
  }

  if (subId) {
    answerState.subAnswers = {
      ...answerState.subAnswers,
      [subId]: optionKey,
    };

    if (isPractice && !hasSubmitted.value) {
      if (previousSelection === optionKey) {
        const correctKey = getCorrectKey(question);
        subJudgeState[subId] = {
          submitted: true,
          result: optionKey === correctKey ? "correct" : "incorrect",
        };
        checkSubQuestionCompletion();
      } else {
        subJudgeState[subId] = {
          submitted: false,
          result: null,
        };
      }
    }
    return;
  }

  answerState.optionKey = optionKey;

  const isSameSelection = previousSelection === optionKey;

  if (
    mode.value === "practice" &&
    !subId &&
    !question.sub_questions?.length &&
    Number(question.type) !== 2 &&
    !hasSubmitted.value &&
    isSameSelection &&
    canSubmit.value
  ) {
    handleSubmit();
    return;
  }

  if (mode.value === "study") {
    const correctKey = getCorrectKey(question);
    if (optionKey === correctKey) {
      autoNextTimer = setTimeout(goNextQuestion, 220);
    }
  }
};

const getOptionClass = (question, optionKey, subId = null) => {
  const status = getOptionStatus(question, optionKey, subId);
  const base = "border-line bg-surface text-fg";
  const selected = "border-brand bg-brand-soft text-brand";
  const correct = "border-success bg-success-soft text-success";
  const wrong = "border-danger bg-danger-soft text-danger";

  switch (status) {
    case "correct":
      return correct;
    case "wrong":
      return wrong;
    case "selected":
      return selected;
    default:
      return base;
  }
};

const getOptionStatus = (question, optionKey, subId = null) => {
  if (!question) return "base";
  const correctKeys = getCorrectKeys(question);
  const selectedKeys = getSelectedKeys(
    subId ? answerState.subAnswers[subId] : answerState.optionKey
  );

  if (subId) {
    const judge = subJudgeState[subId];
    if (judge?.submitted) {
      if (correctKeys.includes(optionKey)) {
        return "correct";
      }
      if (selectedKeys.includes(optionKey)) {
        return judge.result === "correct" ? "base" : "wrong";
      }
      return "base";
    }
  }

  if (mode.value === "study") {
    if (!showAnswer.value) {
      return selectedKeys.includes(optionKey) ? "selected" : "base";
    }
    return correctKeys.includes(optionKey) ? "correct" : "base";
  }

  if (!hasSubmitted.value) {
    return selectedKeys.includes(optionKey) ? "selected" : "base";
  }

  if (correctKeys.includes(optionKey)) {
    return "correct";
  }

  if (selectedKeys.includes(optionKey)) {
    return "wrong";
  }

  return "base";
};

const checkSubQuestionCompletion = () => {
  if (!currentQuestion.value?.sub_questions?.length) return;
  const total = currentQuestion.value.sub_questions.length;
  const judgedCount = Object.keys(subJudgeState).filter(
    (key) => subJudgeState[key]?.submitted
  ).length;
  if (judgedCount === total) {
    handleSubmit({ skipScroll: true });
  }
};

const handleSubmit = async ({ skipScroll = false } = {}) => {
  if (!canSubmit.value || !currentQuestion.value || loadingQuestion.value) return;
  const question = currentQuestion.value;

  if (question.sub_questions?.length) {
    const total = question.sub_questions.length;
    let correctCount = 0;
    question.sub_questions.forEach((sub) => {
      if (isAnswerExact(sub, answerState.subAnswers[sub.id])) {
        correctCount += 1;
      }
    });
    if (correctCount === total) {
      resultStatus.value = "correct";
    } else if (correctCount === 0) {
      resultStatus.value = "incorrect";
    } else {
      resultStatus.value = "partial";
    }
  } else if (question.type === 2) {
    resultStatus.value = "text";
  } else {
    const selectedKeys = getSelectedKeys(answerState.optionKey);
    const correctKeys = getCorrectKeys(question);
    const hitCount = selectedKeys.filter((key) =>
      correctKeys.includes(key)
    ).length;
    if (isAnswerExact(question, answerState.optionKey)) {
      resultStatus.value = "correct";
    } else if (hitCount > 0) {
      resultStatus.value = "partial";
    } else {
      resultStatus.value = "incorrect";
    }
  }

  hasSubmitted.value = true;

  // 考试模式下客观题做错自动加入错题本
  if (
    mode.value === "practice" &&
    question.type !== 2 &&
    (resultStatus.value === "incorrect" || resultStatus.value === "partial")
  ) {
    addToWrongBook(question.id, false);
  }

  // 手动提交后滚动到题目位置，确保答案解析完全可见
  if (!skipScroll) {
    const requestId = questionRequestId;
    await nextTick();
    if (requestId === questionRequestId) scrollToQuestion();
  }
};

const onTextAnswerInput = (event) => {
  answerState.textAnswer = event.detail?.value || "";
};

const goNextQuestion = async () => {
  if (!currentQuestion.value || !questionIds.value.length || loadingQuestion.value) return;
  if (mode.value === "practice" && !hasSubmitted.value) {
    Taro.showToast({ title: "请先提交答案", icon: "none" });
    return;
  }

  const currentQId = currentQuestion.value.id;
  const currentMode = mode.value;
  // 异步上报刷题记录，不阻塞切题
  void recordProgress(currentQId, currentMode);

  const nextIndex = currentIndex.value + 1;
  if (nextIndex >= questionIds.value.length) {
    endSession();
    sessionFinished.value = true;
    currentQuestion.value = null;
    // 完成时清除当前类型的进度，保留其他类型的暂存记录
    const currentType = useWrongBook.value ? 'wrongbook' : (mode.value === 'study' ? 'study' : 'practice');
    clearProgress(currentType);
    return;
  }
  await loadQuestionDetail(nextIndex, true);
};

const goPrevQuestion = async () => {
  if (!questionIds.value.length) return;
  const prevIndex = currentIndex.value - 1;
  if (prevIndex < 0) {
    Taro.showToast({ title: "已经是第一题", icon: "none" });
    return;
  }
  sessionFinished.value = false;
  await loadQuestionDetail(prevIndex, true);
};

const handleSliderChanging = (event) => {
  if (!questionIds.value.length) return;
  if (!isSliding.value || loadingQuestion.value) cancelQuestionLoad();
  const rawValue = Number(event.detail?.value || 1);
  const target = Math.min(
    Math.max(rawValue - 1, 0),
    questionIds.value.length - 1
  );
  sliderIndex.value = target;
  isSliding.value = true;
};

const handleSliderChange = async (event) => {
  if (!questionIds.value.length) return;
  const rawValue = Number(event.detail?.value || 1);
  const target = Math.min(
    Math.max(rawValue - 1, 0),
    questionIds.value.length - 1
  );
  if (target === currentIndex.value && currentQuestion.value) {
    cancelQuestionLoad();
    sliderIndex.value = target;
    return;
  }
  sessionFinished.value = false;
  await loadQuestionDetail(target);
};

const recordProgress = async (questionId, targetMode) => {
  const qid = questionId ?? currentQuestion.value?.id;
  const m = targetMode ?? mode.value;
  if (!qid) return;
  try {
    const payload = {
      project_id: projectId,
      question_id: qid,
    };
    if (m === "study") {
      await questionsAPI.recordStudy(payload);
    } else if (m === "practice") {
      await questionsAPI.recordPractice(payload);
    }
  } catch (error) {
    console.error("record progress failed", error);
  }
};

const resetSession = () => {
  mode.value = null;
  sessionVersion.value = null;
  resetSessionState();
};

const fetchOnlineCount = async () => {
  if (!projectId) return;
  try {
    const res = await statAPI.getProjectOnline(projectId);
    lastOnlineFetchAt = Date.now();
    // 处理不同的响应格式
    if (typeof res === 'object' && res !== null) {
      onlineCount.value = res.online_count ?? res.onlineCount ?? null;
    } else if (typeof res === 'number') {
      onlineCount.value = res;
    }
  } catch (error) {
    console.error("fetchOnlineCount error", error);
    // 失败时不显示在线人数，不设置 onlineCount
  }
};

const startOnlineCountPolling = () => {
  if (onlineCountTimer.value) return;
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
  // 不再自动恢复进度，让用户主动选择接续进度
  loadWrongBook();
});

Taro.useDidShow(() => {
  if (Date.now() - lastOnlineFetchAt >= 30000) {
    fetchOnlineCount();
  }
  startOnlineCountPolling();
});

Taro.useDidHide(() => {
  stopOnlineCountPolling();
  clearTimeout(autoNextTimer);
  flushSaveProgress();
});

onBeforeUnmount(() => {
  stopOnlineCountPolling();
  flushSaveProgress();
  endSession();
});

const loadWrongBook = () => {
  try {
    const saved = Taro.getStorageSync(WRONG_BOOK_KEY);
    wrongBookIds.value = Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error("load wrong book failed", error);
    wrongBookIds.value = [];
  }
};

const saveWrongBook = () => {
  try {
    Taro.setStorageSync(WRONG_BOOK_KEY, wrongBookIds.value);
  } catch (error) {
    console.error("save wrong book failed", error);
  }
};

const addToWrongBook = (questionId, showToast = true) => {
  if (!questionId) return;
  if (wrongBookIds.value.includes(questionId)) {
    if (showToast) {
      Taro.showToast({ title: "已在错题本中", icon: "none" });
    }
    return;
  }
  wrongBookIds.value = [...wrongBookIds.value, questionId];
  saveWrongBook();
  if (showToast) {
    Taro.showToast({ title: "已加入错题本", icon: "none" });
  }
};

const removeFromWrongBook = (questionId, showToast = true) => {
  if (!questionId) return;
  if (!wrongBookIds.value.includes(questionId)) return;
  wrongBookIds.value = wrongBookIds.value.filter((id) => id !== questionId);
  saveWrongBook();
  if (showToast) {
    Taro.showToast({ title: "已从错题本移出", icon: "none" });
  }
};

const toggleWrongBook = () => {
  if (!currentQuestion.value) return;
  const id = currentQuestion.value.id;
  if (wrongBookIds.value.includes(id)) {
    removeFromWrongBook(id, true);
  } else {
    addToWrongBook(id, true);
  }
};

const clearWrongBook = async () => {
  if (!wrongBookIds.value.length) {
    Taro.showToast({ title: "错题本已经是空的", icon: "none" });
    return;
  }

  try {
    const res = await showNativeModal({
      title: "清空错题本",
      content: `确定要清空错题本吗？将删除 ${wrongBookIds.value.length} 道题目和错题本的学习与考试记录`,
      confirmText: "清空",
      cancelText: "取消",
      destructive: true,
    });

    if (res.confirm) {
      // 清空错题本数据
      wrongBookIds.value = [];
      saveWrongBook();

      // 同时清除错题本的暂存进度
      clearProgress('wrongbook');

      Taro.showToast({ title: "已清空错题本", icon: "success", duration: 1500 });
    }
  } catch (error) {
    console.error("clear wrong book failed", error);
  }
};

const scheduleSaveProgress = () => {
  if (saveProgressTimer) {
    clearTimeout(saveProgressTimer);
  }
  saveProgressTimer = setTimeout(() => {
    saveProgressTimer = null;
    saveProgress();
  }, 1500);
};

const flushSaveProgress = () => {
  if (saveProgressTimer) {
    clearTimeout(saveProgressTimer);
    saveProgressTimer = null;
    saveProgress();
  }
};

const saveProgress = () => {
  if (!mode.value || !currentQuestion.value || currentIndex.value < 0) return;
  try {
    const progressData = {
      projectId,
      mode: mode.value,
      randomOrder: randomOrder.value,
      useWrongBook: useWrongBook.value,
      questionIds: questionIds.value,
      currentIndex: currentIndex.value,
      timestamp: Date.now(),
      version: sessionVersion.value, // 使用当前会话的version（新建会话时是最新的，恢复进度时是记录中的）
    };

    // 根据类型和来源选择存储键
    let storageKey;
    if (useWrongBook.value) {
      // 错题本
      storageKey = STORAGE_KEY_WRONGBOOK;
    } else if (mode.value === 'study') {
      // 学习模式
      storageKey = STORAGE_KEY_STUDY;
    } else {
      // 考试模式
      storageKey = STORAGE_KEY_PRACTICE;
    }

    Taro.setStorageSync(storageKey, progressData);
    // 触发 computed 更新
    progressUpdateTrigger.value++;
  } catch (error) {
    console.error("save progress failed", error);
  }
};

const clearProgress = (type = null) => {
  if (saveProgressTimer) {
    clearTimeout(saveProgressTimer);
    saveProgressTimer = null;
  }
  try {
    if (type === 'study') {
      Taro.removeStorageSync(STORAGE_KEY_STUDY);
    } else if (type === 'practice') {
      Taro.removeStorageSync(STORAGE_KEY_PRACTICE);
    } else if (type === 'wrongbook') {
      Taro.removeStorageSync(STORAGE_KEY_WRONGBOOK);
    } else {
      // 清除所有（包括旧版）
      Taro.removeStorageSync(STORAGE_KEY_STUDY);
      Taro.removeStorageSync(STORAGE_KEY_PRACTICE);
      Taro.removeStorageSync(STORAGE_KEY_WRONGBOOK);
      Taro.removeStorageSync(STORAGE_KEY_OLD);
    }
    // 触发 computed 更新
    progressUpdateTrigger.value++;
  } catch (error) {
    console.error("clear progress failed", error);
  }
};

const restoreProgress = async () => {
  try {
    // 兼容旧版存储
    const saved = Taro.getStorageSync(STORAGE_KEY_OLD);
    if (!saved || Number(saved.projectId) !== projectId) return;
    if (!saved.questionIds?.length || !saved.mode) return;
    mode.value = saved.mode;
    randomOrder.value = !!saved.randomOrder;
    useWrongBook.value = !!saved.useWrongBook;
    questionIds.value = saved.questionIds;
    sessionFinished.value = false;
    const resumeIndex = Math.min(
      saved.currentIndex ?? 0,
      saved.questionIds.length - 1
    );
    if (resumeIndex < 0) return;
    await loadQuestionDetail(resumeIndex);
  } catch (error) {
    console.error("restore progress failed", error);
  }
};

const handleBackToSelection = async () => {
  // 检查是否是错题本模式且错题本为空
  if (useWrongBook.value && wrongBookIds.value.length === 0) {
    // 错题本已清空，清除之前的错题本进度，不保存新进度
    clearProgress('wrongbook');
    resetSession();
    Taro.showToast({ title: "错题本已空，已清除进度", icon: "none", duration: 1500 });
    return;
  }

  // 暂存当前进度（立即落盘）
  if (mode.value && questionIds.value.length && currentIndex.value >= 0) {
    if (saveProgressTimer) {
      clearTimeout(saveProgressTimer);
      saveProgressTimer = null;
    }
    saveProgress();
    // 返回选择界面
    resetSession();
    // 等待 DOM 更新后触发 computed 更新
    await nextTick();
    progressUpdateTrigger.value++;
    Taro.showToast({ title: "进度已暂存", icon: "success", duration: 1000 });
  } else {
    // 返回选择界面
    resetSession();
  }
};

const resumeProgress = async (progress) => {
  const session = sessionId;
  if (!progress) {
    Taro.showToast({ title: "未找到保存的进度", icon: "none" });
    return;
  }

  try {
    if (!progress.questionIds?.length) {
      Taro.showToast({ title: "进度数据无效", icon: "none" });
      return;
    }

    // 如果是错题本类型，检测是否有变化
    if (progress.type === 'wrongbook' || progress.useWrongBook) {
      const hasUpdate = checkWrongBookUpdate();
      if (hasUpdate) {
        const res = await showNativeModal({
          title: "错题本数据已更新",
          content: "错题本内容有变化，是否仍要恢复之前的进度？",
          confirmText: "恢复进度",
          cancelText: "取消",
        });

        if (session !== sessionId || !res.confirm) {
          // 用户取消，不恢复
          return;
        }
      }
    }
    // 检查项目版本是否有更新
    if (progress.version && projectInfo.value.version && progress.version !== projectInfo.value.version) {
      const modeText = progress.type === 'study' ? '学习模式' : progress.type === 'practice' ? '考试模式' : '错题本';
      const res = await showNativeModal({
        title: "题库已更新",
        content: `题库内容已更新，暂存的${modeText}记录可能已过期。建议重新进入${progress.type === 'study' ? '学习' : '考试'}模式。`,
        confirmText: "重新开始",
        cancelText: "仍要恢复",
      });

      if (session !== sessionId) return;
      if (res.confirm) {
        // 用户选择重新开始，删除旧的暂存记录
        deleteProgress(progress.type, progress.isOldVersion);
        return;
      }
      // 用户选择仍要恢复，继续执行
    }

    // 如果是旧版记录，迁移到新格式
    if (progress.isOldVersion) {
      migrateOldProgress(progress);
    }

    resetSessionState();
    // 恢复记录中的version，如果记录中没有version则使用当前最新的version
    sessionVersion.value = progress.version !== undefined ? progress.version : projectInfo.value.version;

    // 恢复模式，如果缺失则根据类型推断
    if (!progress.mode) {
      // 根据类型推断模式
      if (progress.type === 'study') {
        mode.value = 'study';
      } else if (progress.type === 'practice') {
        mode.value = 'practice';
      } else if (progress.type === 'wrongbook') {
        // 错题本默认为考试模式
        mode.value = 'practice';
      } else {
        mode.value = 'practice'; // 默认考试模式
      }
    } else {
      mode.value = progress.mode;
    }

    randomOrder.value = !!progress.randomOrder;
    useWrongBook.value = !!progress.useWrongBook;
    questionIds.value = progress.questionIds;
    sessionFinished.value = false;
    const resumeIndex = Math.min(
      progress.currentIndex ?? 0,
      progress.questionIds.length - 1
    );
    if (resumeIndex < 0) {
      Taro.showToast({ title: "进度数据无效", icon: "none" });
      return;
    }
    if (!await loadQuestionDetail(resumeIndex)) return;
    Taro.showToast({ title: "已恢复进度", icon: "success", duration: 1000 });
  } catch (error) {
    console.error("resume progress failed", error);
    Taro.showToast({ title: "恢复进度失败", icon: "none" });
  }
};

// 迁移旧版进度到新格式
const migrateOldProgress = (oldProgress) => {
  try {
    const progressData = {
      projectId: oldProgress.projectId,
      mode: oldProgress.mode,
      randomOrder: oldProgress.randomOrder,
      useWrongBook: oldProgress.useWrongBook,
      questionIds: oldProgress.questionIds,
      currentIndex: oldProgress.currentIndex,
      timestamp: oldProgress.timestamp || Date.now(),
    };

    // 根据类型和来源选择存储键
    let storageKey;
    if (oldProgress.useWrongBook) {
      storageKey = STORAGE_KEY_WRONGBOOK;
    } else if (oldProgress.mode === 'study') {
      storageKey = STORAGE_KEY_STUDY;
    } else {
      storageKey = STORAGE_KEY_PRACTICE;
    }

    // 保存到新格式
    Taro.setStorageSync(storageKey, progressData);
    // 删除旧版存储
    Taro.removeStorageSync(STORAGE_KEY_OLD);
    // 触发更新
    progressUpdateTrigger.value++;
  } catch (error) {
    console.error("migrate old progress failed", error);
  }
};

const deleteProgress = (type, isOldVersion = false) => {
  if (!type && !isOldVersion) return;

  showNativeModal({
    title: "删除暂存记录",
    content: "确定要删除这条暂存记录吗？",
    destructive: true,
    success(res) {
      if (res.confirm) {
        if (isOldVersion) {
          // 删除旧版存储
          try {
            Taro.removeStorageSync(STORAGE_KEY_OLD);
            progressUpdateTrigger.value++;
            Taro.showToast({ title: "已删除", icon: "success", duration: 1000 });
          } catch (error) {
            console.error("delete old progress failed", error);
          }
        } else {
          clearProgress(type);
          Taro.showToast({ title: "已删除", icon: "success", duration: 1000 });
        }
      }
    },
  });
};


Taro.useShareAppMessage((res) => {
    if (res.from === 'button') {
    }
    return {
      title: "江理一起来学期末刷题",
      path: '/pages/final-review/index',
    }
  })

Taro.useShareTimeline((res) => {
    if (res.from === 'button') {
    }
    return {
      title: "江理一起来学期末刷题",
      path: '/pages/final-review/index',
    }
  })
</script>

<style scoped></style>

