<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page text-fg" :class="[themeStore.rootClass]">
    <!-- 紧凑吸顶状态栏 -->
    <view
      id="review-header"
      class="sticky top-0 z-20 bg-surface border-b border-line px-4 pt-2.5 shadow-xs"
      :class="{ 'pb-1.5': !hasSharedSubOptions }"
    >
      <view class="flex items-center justify-between gap-2">
        <view class="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
          <view class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-muted text-fg whitespace-nowrap truncate">
            {{ activeModeBadge }}
          </view>
        </view>
        <view class="flex items-center gap-1.5 shrink-0">
          <!-- 答题卡入口：拖动进度条时实时高亮预览目标题号 -->
          <view
            v-if="questionIds.length"
            class="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors active:opacity-80"
            :class="isSliding ? 'bg-brand text-white' : 'bg-brand-soft text-brand'"
            role="button"
            aria-label="打开答题卡"
            @tap="showAnswerSheet = true"
          >
            <text class="i-lucide-layout-grid w-3.5 h-3.5 shrink-0"></text>
            <text>{{ progressText }}</text>
          </view>
          <view
            class="flex items-center gap-1 px-2 py-1 rounded-full text-xs text-fg-muted active:bg-surface-muted shrink-0 whitespace-nowrap"
            role="button"
            aria-label="刷题偏好"
            @tap="showSettingsModal = true"
          >
            <text class="i-lucide-sliders-horizontal w-3.5 h-3.5"></text>
            <text>偏好</text>
          </view>
        </view>
      </view>

      <!-- 自定义可拖动细进度条（24px 舒适触摸热区，视觉轻盈精致） -->
      <view
        v-if="questionIds.length"
        id="review-progress-track"
        class="relative w-full h-6 mt-1 flex items-center"
        :catch-move="true"
        @touchstart="handleTrackTouchStart"
        @touchmove.stop.prevent="handleTrackTouchMove"
        @touchend="handleTrackTouchEnd"
        @touchcancel="handleTrackTouchEnd"
      >
        <!-- 背景轨道 -->
        <view
          class="relative w-full rounded-full bg-surface-muted transition-all duration-150"
          :class="isSliding ? 'h-1.5' : 'h-1'"
        >
          <!-- 进度填充 -->
          <view
            class="h-full rounded-full bg-brand"
            :style="{ width: `${trackProgressPercent}%` }"
          ></view>
        </view>
        <!-- 精致滑块圆点 -->
        <view
          class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full bg-surface border-2 border-brand shadow-xs pointer-events-none transition-transform duration-150"
          :class="isSliding ? 'w-4 h-4 scale-110' : 'w-3 h-3'"
          :style="{ left: `${trackThumbPercent}%` }"
        ></view>
      </view>
      <view
        v-if="hasSharedSubOptions"
        class="flex items-center justify-between gap-1 py-0.75 text-xs whitespace-nowrap"
      >
        <view class="flex items-center gap-1 h-10 text-brand font-medium active:opacity-60" role="button" @tap="openMatchingPanel('passages')">
          <text class="i-lucide-book-open w-3.5 h-3.5"></text>
          <text>{{ isWordBank ? '查看词库' : '查看原文' }}</text>
        </view>
        <view class="flex items-center gap-1 h-10 text-fg active:opacity-60" role="button" aria-label="小题导航" @tap="openMatchingPanel('questions')">
          <text class="tabular-nums">已答 {{ subAnsweredCount }}/{{ subTotalCount }}</text>
          <text class="i-lucide-chevron-down w-3.5 h-3.5 text-fg-muted"></text>
        </view>
        <view
          v-if="isMatchingSingleChoice"
          class="flex items-center gap-1.5 h-10 transition-opacity"
          :class="canFilterMatching ? 'active:opacity-75' : 'opacity-40 pointer-events-none'"
          role="switch"
          :aria-checked="filterMatching"
          :aria-disabled="!canFilterMatching"
          @tap="canFilterMatching && toggleMatchingFilter()"
        >
          <text>只看未答</text>
          <view class="flex items-center w-9 h-5 rounded-full p-0.5" :class="filterMatching ? 'bg-brand justify-end' : 'bg-line justify-start'">
            <view class="w-4 h-4 rounded-full bg-white shadow-xs"></view>
          </view>
        </view>
      </view>
    </view>

    <!-- 主内容区 -->
    <view class="p-4 space-y-4" :class="currentQuestion ? 'pb-36' : 'pb-16'">
      <!-- 加载/空/失败态 -->
      <view
        v-if="!currentQuestion && (loadingList || loadingQuestion)"
        class="bg-surface rounded-2xl p-8 shadow-sm text-center text-fg-subtle"
      >
        正在加载题目...
      </view>

      <view
        v-if="!loadingList && !loadingQuestion && !questionIds.length && !sessionFinished"
        class="bg-surface rounded-2xl p-8 shadow-sm text-center space-y-3"
      >
        <view class="text-sm text-fg-subtle">暂无题目，稍后再试</view>
        <view
          class="inline-flex items-center justify-center px-5 py-2 rounded-full border border-line text-fg text-sm"
          @tap="goBackToProject"
        >
          返回项目页
        </view>
      </view>

      <view
        v-if="!currentQuestion && !loadingQuestion && failedIndex !== null"
        class="bg-surface rounded-2xl p-8 shadow-sm text-center text-brand"
        @tap="loadQuestionDetail(failedIndex)"
      >
        题目加载失败，点击重试
      </view>

      <!-- 完成页：成绩复盘 + 重刷本次错题 + 下一组直达 -->
      <view
        v-if="sessionFinished"
        class="bg-surface rounded-2xl p-6 shadow-sm text-center space-y-4"
      >
        <view class="w-12 h-12 mx-auto rounded-2xl bg-success-soft flex items-center justify-center">
          <text class="i-lucide-circle-check w-7 h-7 text-success"></text>
        </view>
        <view>
          <view class="text-lg font-semibold text-fg">本次复习已完成</view>
          <view class="text-xs text-fg-muted mt-1">
            {{ finishSubtitle }}
          </view>
        </view>

        <!-- 考试模式本轮成绩复盘 -->
        <view
          v-if="mode === 'practice' && sessionStats.judged > 0"
          class="grid grid-cols-3 gap-2 py-3 px-2 rounded-xl bg-page"
        >
          <view>
            <view class="text-lg font-bold text-success">{{ sessionStats.correct }}</view>
            <view class="text-xs text-fg-muted mt-0.5">答对</view>
          </view>
          <view>
            <view class="text-lg font-bold text-danger">{{ sessionStats.wrong }}</view>
            <view class="text-xs text-fg-muted mt-0.5">答错/漏选</view>
          </view>
          <view>
            <view class="text-lg font-bold text-brand">{{ sessionAccuracyText }}</view>
            <view class="text-xs text-fg-muted mt-0.5">正确率</view>
          </view>
        </view>

        <view
          v-if="mode === 'practice' && sessionStats.judged > 0"
          class="flex items-center justify-center gap-3 text-xs text-fg-muted"
        >
          <view class="flex items-center gap-1">
            <text class="i-lucide-clock w-3.5 h-3.5 text-fg-subtle"></text>
            <text>用时 {{ formatDuration(lastFinishedDurationSec) }}</text>
          </view>
          <text v-if="lastScoreSaved" class="text-success">· 成绩已记录</text>
          <view
            v-if="projectScores.length > 0"
            class="text-brand font-medium active:opacity-70"
            @tap="openScoreHistory"
          >
            历史成绩({{ projectScores.length }})
          </view>
        </view>

        <view
          v-if="mode === 'practice' && sessionStats.unanswered > 0"
          class="inline-flex items-center justify-center gap-0.5 text-xs text-brand active:opacity-70"
          @tap="showAnswerSheet = true"
        >
          <text>{{ sessionStats.unanswered }} 题未作答 · 补做</text>
          <text class="i-lucide-chevron-right w-3.5 h-3.5"></text>
        </view>

        <view class="flex flex-col gap-2.5 pt-1">
          <!-- 重刷本次错题 -->
          <view
            v-if="mode === 'practice' && sessionWrongIds.length > 0"
            class="flex items-center justify-center gap-1.5 h-11 rounded-full bg-danger-soft text-danger font-medium text-sm active:scale-[0.98] transition-transform"
            @tap="startSessionWrongReview"
          >
            <text class="i-lucide-rotate-cw w-4 h-4"></text>
            <text>重刷本次错题 ({{ sessionWrongIds.length }} 题)</text>
          </view>

          <!-- 分组刷题：无缝进入下一组 -->
          <view
            v-if="nextGroupInfo"
            class="flex items-center justify-center gap-1.5 h-11 rounded-full bg-brand text-white font-medium text-sm active:scale-[0.98] transition-transform"
            @tap="startNextGroup"
          >
            <text>继续下一组 ({{ nextGroupInfo.label }})</text>
            <text class="i-lucide-chevron-right w-4 h-4"></text>
          </view>

          <!-- 去刷全项目错题本 -->
          <view
            v-if="wrongBookIds.length > 0 && !useWrongBook && sessionWrongIds.length === 0"
            class="flex items-center justify-center h-11 rounded-full bg-warning-soft text-warning font-medium text-sm active:scale-[0.98] transition-transform"
            @tap="startWrongBookFromFinish"
          >
            去刷错题本 ({{ wrongBookIds.length }} 题)
          </view>

          <view class="flex gap-3">
            <view
              class="flex items-center justify-center flex-1 h-11 rounded-full border border-line text-fg text-sm font-medium active:scale-[0.98] transition-transform"
              @tap="goBackToProject"
            >
              返回项目页
            </view>
            <view
              class="flex items-center justify-center flex-1 h-11 rounded-full text-sm font-medium active:scale-[0.98] transition-transform"
              :class="nextGroupInfo ? 'border border-brand text-brand bg-brand-soft' : 'bg-brand text-white'"
              @tap="restartCurrentMode"
            >
              {{ scopeType === 'mock' ? `再抽 ${mockCount} 题` : '再刷一遍' }}
            </view>
          </view>
        </view>
      </view>

      <!-- 题目主体卡片 -->
      <view
        id="question-container"
        v-if="currentQuestion"
        class="relative bg-surface rounded-2xl p-4 shadow-sm"
      >
        <view
          v-if="loadingQuestion"
          class="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-2xl bg-surface opacity-90 text-fg-subtle text-sm"
        >
          正在加载下一题...
        </view>
        <view
          class="space-y-4"
          :class="loadingQuestion ? 'pointer-events-none opacity-60' : ''"
        >
          <!-- 单行元信息栏 -->
          <view class="flex items-center justify-between gap-2 flex-nowrap">
            <view class="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
              <view class="px-2 py-0.5 rounded-full text-xs font-medium bg-brand-soft text-brand whitespace-nowrap shrink-0">
                {{ questionTypeText }}
              </view>
              <text
                v-if="questionHistoryBadge"
                class="text-xs text-fg-subtle whitespace-nowrap truncate"
              >
                {{ questionHistoryBadge }}
              </text>
            </view>

            <view class="flex items-center gap-1.5 shrink-0">
              <view
                v-if="mode === 'study'"
                class="px-2 py-1 rounded-full border text-xs flex items-center gap-1 whitespace-nowrap transition-colors"
                :class="settings.studyMaskMode ? 'border-brand text-brand bg-brand-soft' : 'border-line text-fg-muted bg-page'"
                @tap="toggleStudyMaskMode"
              >
                <text :class="settings.studyMaskMode ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="w-3.5 h-3.5 shrink-0"></text>
                <text>{{ settings.studyMaskMode ? "默背中" : "默背" }}</text>
              </view>
              <view
                class="px-2 py-1 rounded-full border text-xs flex items-center gap-1 whitespace-nowrap transition-colors"
                :class="inWrongBook ? 'border-warning text-warning bg-warning-soft' : 'border-line text-fg-muted bg-page'"
                @tap="toggleWrongBook"
              >
                <text :class="inWrongBook ? 'i-lucide-bookmark-check' : 'i-lucide-bookmark'" class="w-3.5 h-3.5 shrink-0"></text>
                <text>{{ inWrongBook ? "已加错题" : "加错题" }}</text>
              </view>
            </view>
          </view>

          <!-- 题干 -->
          <view>
            <text
              class="block text-fg text-base leading-relaxed whitespace-pre-wrap break-words"
              :user-select="true"
            >
              {{ currentQuestion.title }}
            </text>
          </view>

          <!-- 父子题（支持共用选项池折叠 + 小题导航条 + 逐题/展开切换） -->
          <view
            v-if="currentQuestion.sub_questions && currentQuestion.sub_questions.length"
            class="space-y-4"
          >
            <!-- 共用长选项池（如长篇阅读 10×10 段落匹配：顶部只渲染一次，可折叠） -->
            <view
              v-if="hasSharedSubOptions"
              class="rounded-xl border border-line bg-page overflow-hidden"
            >
              <view
                class="flex items-center justify-between px-3 py-2.5 active:bg-surface-muted"
                @tap="sharedPoolExpanded = !sharedPoolExpanded"
              >
                <view class="flex items-center gap-1.5">
                  <text class="i-lucide-layers w-4 h-4 text-brand"></text>
                  <text class="text-xs font-semibold text-fg">
                    {{ poolTitle }}（{{ sharedSubOptions.length }}）
                  </text>
                </view>
                <view class="flex items-center gap-1 text-xs text-brand">
                  <text>{{ sharedPoolExpanded ? '收起' : '展开查看' }}</text>
                  <text
                    :class="sharedPoolExpanded ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
                    class="w-3.5 h-3.5"
                  ></text>
                </view>
              </view>
              <scroll-view
                v-if="sharedPoolExpanded"
                :scroll-y="true"
                style="max-height: 40vh;"
                class="border-t border-line"
              >
                <PassageList :passages="passages" />
              </scroll-view>
            </view>

            <!-- 小题进度导航栏 -->
            <view
              v-if="!hasSharedSubOptions && currentQuestion.sub_questions.length > 1"
              class="pt-0.5"
            >
              <scroll-view :scroll-x="true" class="w-full whitespace-nowrap">
                <view class="inline-flex items-center gap-1.5 py-0.5">
                  <view
                    v-for="(sub, idx) in currentQuestion.sub_questions"
                    :key="`nav-${sub.id}`"
                    class="w-7 h-7 rounded-lg text-xs font-medium flex items-center justify-center shrink-0 transition-colors"
                    :class="getSubNavClass(sub, idx)"
                    @tap="handleSubNavTap(idx)"
                  >
                    {{ idx + 1 }}
                  </view>
                </view>
              </scroll-view>
            </view>

            <!-- 子题渲染区（根据偏好：逐题专注模式 or 全部展开模式） -->
            <view class="space-y-5">
              <view
                v-for="(item, position) in displayedSubQuestions"
                :id="`sub-q-${item.index}`"
                :key="item.sub.id"
                :class="fadingSubs.has(item.sub.id) ? 'matching-sub-leave' : ''"
              >
                <view class="flex items-start gap-1.5">
                  <text class="text-xs font-semibold text-brand mt-1 shrink-0">({{ item.index + 1 }})</text>
                  <text
                    class="flex-1 text-fg text-base leading-relaxed whitespace-pre-wrap break-words"
                    :user-select="true"
                  >
                    {{ formatSubQuestionTitle(item.sub.title) }}
                  </text>
                </view>

                <!-- 共用选项池模式：紧凑字母矩阵，不再重复平铺 100 段长文 -->
                <template v-if="hasSharedSubOptions">
                  <view class="mt-3 grid grid-cols-5 gap-2">
                    <view
                      v-for="option in sharedSubOptions"
                      :key="option.key"
                      class="h-10 rounded-xl border flex items-center justify-center gap-0.5 text-sm font-medium transition-colors"
                      :class="getOptionClass(item.sub, option.key, item.sub.id)"
                      @tap="handleOptionTap(option.key, item.sub, item.sub.id)"
                    >
                      <text>{{ option.key }}</text>
                      <text
                        v-if="getOptionBadge(item.sub, option.key, item.sub.id)?.icon"
                        :class="getOptionBadge(item.sub, option.key, item.sub.id).icon"
                        class="w-3.5 h-3.5"
                      ></text>
                      <text
                        v-else-if="isUsedElsewhere(item.sub, option.key)"
                        class="i-lucide-check w-3.5 h-3.5 text-fg-muted"
                      ></text>
                    </view>
                  </view>

                  <!-- 判题前按需展开已选段落，判题后直接核对原文。 -->
                  <view
                    v-if="item.selection && !showMatchingAnswers && !pendingHide.has(item.sub.id)"
                    class="flex items-center justify-between gap-2 mt-2 py-1 text-sm text-brand active:opacity-70"
                    role="button"
                    @tap="togglePreview(item.sub.id)"
                  >
                    <text>已选 {{ item.selection }} · {{ expandedPreviews.has(item.sub.id) ? '收起' : '查看对应' }}{{ isWordBank ? '词语' : '段落' }}</text>
                    <text class="w-4 h-4" :class="expandedPreviews.has(item.sub.id) ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"></text>
                  </view>
                  <view
                    v-if="item.preview"
                    class="mt-2 p-3 rounded-xl bg-page text-sm leading-relaxed space-y-1"
                  >
                    <view
                      v-if="item.preview.selectedLabel"
                      class="text-fg-muted break-words"
                    >
                      <text class="font-medium text-fg">已选：</text>
                      <text>{{ item.preview.selectedLabel }}</text>
                    </view>
                    <view
                      v-if="item.preview.correctLabel"
                      class="text-success break-words"
                    >
                      <text class="font-medium">答案：</text>
                      <text>{{ item.preview.correctLabel }}</text>
                    </view>
                  </view>
                </template>

                <!-- 常规子题选项（如 4 选 1 阅读理解/听力） -->
                <view v-else class="mt-2.5 space-y-2">
                  <view
                    v-for="option in getOptions(item.sub)"
                    :key="option.key"
                    class="p-3 rounded-xl border flex items-center justify-between gap-2 transition-colors"
                    :class="getOptionClass(item.sub, option.key, item.sub.id)"
                    @tap="handleOptionTap(option.key, item.sub, item.sub.id)"
                  >
                    <text class="text-sm leading-relaxed flex-1 break-words">{{ option.label }}</text>
                    <view v-if="getOptionBadge(item.sub, option.key, item.sub.id)" class="shrink-0 flex items-center gap-1">
                      <text
                        v-if="getOptionBadge(item.sub, option.key, item.sub.id).icon"
                        :class="getOptionBadge(item.sub, option.key, item.sub.id).icon"
                        class="w-4 h-4"
                      ></text>
                      <text
                        v-if="getOptionBadge(item.sub, option.key, item.sub.id).text"
                        class="text-xs font-medium whitespace-nowrap"
                      >
                        {{ getOptionBadge(item.sub, option.key, item.sub.id).text }}
                      </text>
                    </view>
                  </view>
                </view>

                <view
                  v-if="position < displayedSubQuestions.length - 1"
                  class="mt-5 h-[1px] bg-line"
                ></view>
              </view>
            </view>

            <!-- 逐题模式下的小题翻页条 -->
            <view
              v-if="singleSubMode && visibleSubQuestions.length > 1"
              class="pt-1 flex items-center justify-between gap-3"
            >
              <view
                class="px-3 py-1.5 rounded-full text-xs border flex items-center gap-1 whitespace-nowrap"
                :class="activePosition <= 0 ? 'border-line text-fg-subtle bg-surface-muted' : 'border-line text-fg bg-page active:bg-surface-muted'"
                @tap="moveSubQuestion(-1)"
              >
                <text class="i-lucide-chevron-left w-3.5 h-3.5"></text>
                <text>上一小题</text>
              </view>
              <text class="text-xs text-fg-subtle">
                小题 {{ displayedSubQuestions[0].index + 1 }} / {{ currentQuestion.sub_questions.length }}
              </text>
              <view
                class="px-3 py-1.5 rounded-full text-xs border flex items-center gap-1 whitespace-nowrap"
                :class="activePosition >= visibleSubQuestions.length - 1 ? 'border-line text-fg-subtle bg-surface-muted' : 'border-brand text-brand bg-brand-soft active:opacity-80'"
                @tap="moveSubQuestion(1)"
              >
                <text>下一小题</text>
                <text class="i-lucide-chevron-right w-3.5 h-3.5"></text>
              </view>
            </view>
          </view>

          <!-- 填空 / 简答 / 翻译题（type === 2） -->
          <template v-else-if="currentQuestion.type === 2">
            <textarea
              v-if="mode === 'practice' && !hasSubmitted"
              class="box-border border-solid border-[1px] border-line rounded-xl min-h-[160rpx] w-full p-3 text-sm leading-relaxed bg-page"
              placeholder="默写思路（选填）"
              :value="answerState.textAnswer"
              :auto-height="true"
              @input="onTextAnswerInput"
            />
            <view
              v-else-if="mode === 'practice' && hasSubmitted && answerState.textAnswer.trim()"
              class="p-3 rounded-xl bg-page border border-line"
            >
              <view class="text-xs text-fg-subtle mb-1">我的作答</view>
              <text class="text-sm text-fg leading-relaxed whitespace-pre-wrap" :user-select="true">
                {{ answerState.textAnswer }}
              </text>
            </view>
            <view
              v-if="mode === 'study' && !showAnswer"
              class="p-4 rounded-xl border border-dashed border-line bg-page text-center active:opacity-80"
              @tap="showAnswer = true"
            >
              <text class="text-sm text-fg-muted">查看参考答案</text>
            </view>
          </template>

          <!-- 普通选择题 / 判断题 / 多选题 -->
          <view
            v-else
            class="space-y-2.5"
          >
            <view
              v-for="option in getOptions(currentQuestion)"
              :key="option.key"
              class="p-3.5 rounded-xl border flex items-center justify-between gap-2 transition-colors"
              :class="getOptionClass(currentQuestion, option.key)"
              @tap="handleOptionTap(option.key, currentQuestion)"
            >
              <text class="text-sm leading-relaxed flex-1 break-words">{{ option.label }}</text>
              <view v-if="getOptionBadge(currentQuestion, option.key)" class="shrink-0 flex items-center gap-1">
                <text
                  v-if="getOptionBadge(currentQuestion, option.key).icon"
                  :class="getOptionBadge(currentQuestion, option.key).icon"
                  class="w-4 h-4"
                ></text>
                <text
                  v-if="getOptionBadge(currentQuestion, option.key).text"
                  class="text-xs font-medium whitespace-nowrap"
                >
                  {{ getOptionBadge(currentQuestion, option.key).text }}
                </text>
              </view>
            </view>
          </view>

          <!-- 考试模式判题反馈横幅（支持回看时一键重做本题） -->
          <view
            v-if="mode === 'practice' && hasSubmitted && resultBanner"
            class="rounded-xl px-3.5 py-3 flex items-center justify-between gap-3"
            :class="resultBanner.boxClass"
          >
            <view class="flex items-start gap-2 flex-1 min-w-0">
              <text :class="resultBanner.icon" class="w-4 h-4 mt-0.5 shrink-0"></text>
              <view class="flex-1 min-w-0">
                <view class="text-sm font-medium leading-snug">{{ resultBanner.title }}</view>
                <view v-if="resultBanner.detail" class="text-xs opacity-90 mt-0.5 leading-relaxed">
                  {{ resultBanner.detail }}
                </view>
              </view>
            </view>
            <view
              class="px-3 py-1.5 rounded-full bg-surface shadow-xs text-xs font-medium flex items-center gap-1 shrink-0 whitespace-nowrap active:scale-95 transition-transform"
              :class="resultBanner.redoClass"
              @tap="redoCurrentQuestion"
            >
              <text class="i-lucide-rotate-cw w-3 h-3"></text>
              <text>重做</text>
            </view>
          </view>

          <!-- 简答题参考答案区 -->
          <view
            v-if="currentQuestion.type === 2 && ((mode === 'study' && showAnswer) || (mode === 'practice' && hasSubmitted))"
            class="border-t border-line pt-4 space-y-2"
          >
            <template v-if="hasCorrectText">
              <view class="flex items-center justify-between gap-2">
                <view class="px-2 py-0.5 rounded-full text-xs font-medium bg-brand-soft text-brand whitespace-nowrap shrink-0">
                  参考答案
                </view>
                <view
                  v-if="mode === 'practice' && hasSubmitted"
                  class="px-2.5 py-1 rounded-full bg-surface shadow-xs text-xs text-fg-muted font-medium flex items-center gap-1 whitespace-nowrap active:scale-95 transition-transform"
                  @tap="redoCurrentQuestion"
                >
                  <text class="i-lucide-rotate-cw w-3 h-3"></text>
                  <text>重做</text>
                </view>
              </view>
              <text
                class="block text-fg text-base leading-relaxed whitespace-pre-wrap break-words"
                :user-select="true"
              >
                {{ currentCorrectText }}
              </text>
            </template>
            <view v-else class="text-xs text-fg-muted">
              本题解析内容已完整包含在题干中。
            </view>

            <!-- 考试模式主观题自评闭环 -->
            <view
              v-if="mode === 'practice' && hasSubmitted"
              class="pt-2.5 flex gap-2.5"
            >
              <view
                class="flex-1 h-9 rounded-full border text-xs font-medium flex items-center justify-center gap-1 whitespace-nowrap active:scale-[0.98] transition-transform"
                :class="currentEssayMastered === false ? 'border-danger bg-danger text-white' : 'border-danger text-danger bg-danger-soft'"
                @tap="handleEssaySelfEval(false)"
              >
                <text class="i-lucide-bookmark w-3.5 h-3.5"></text>
                <text>没记住 · 加错题</text>
              </view>
              <view
                class="flex-1 h-9 rounded-full border text-xs font-medium flex items-center justify-center gap-1 whitespace-nowrap active:scale-[0.98] transition-transform"
                :class="currentEssayMastered === true ? 'border-success bg-success text-white' : 'border-success text-success bg-success-soft'"
                @tap="handleEssaySelfEval(true)"
              >
                <text class="i-lucide-check w-3.5 h-3.5"></text>
                <text>{{ useWrongBook && settings.autoRemoveWrong ? '已掌握 · 移出错题' : '已掌握 · 下一题' }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 固定吸底操作栏 -->
    <view
      v-if="currentQuestion"
      class="fixed bottom-0 left-0 right-0 z-30 bg-surface border-t border-line px-4 pt-2.5"
      :style="{ paddingBottom: 'calc(10px + env(safe-area-inset-bottom))' }"
    >
      <view class="flex items-center gap-3">
        <view
          class="w-24 shrink-0 flex items-center justify-center gap-1 h-11 rounded-full text-sm font-medium border whitespace-nowrap transition-colors"
          :class="isFirstQuestion ? 'border-line text-fg-subtle bg-surface-muted' : 'border-line text-fg bg-surface active:bg-surface-muted'"
          @tap="!isFirstQuestion && goPrevQuestion()"
        >
          <text class="i-lucide-chevron-left w-4 h-4"></text>
          <text>上一题</text>
        </view>

        <view
          v-if="mode === 'practice'"
          class="flex-1 flex items-center justify-center gap-1 h-11 rounded-full text-sm font-medium whitespace-nowrap transition-all"
          :class="practicePrimaryBtn.btnClass"
          @tap="handlePracticePrimaryTap"
        >
          <text>{{ practicePrimaryBtn.label }}</text>
          <text v-if="hasSubmitted" class="i-lucide-chevron-right w-4 h-4"></text>
        </view>

        <view
          v-else
          class="flex-1 flex items-center justify-center gap-1 h-11 rounded-full text-sm font-medium whitespace-nowrap transition-all active:scale-[0.98]"
          :class="!showAnswer ? 'bg-brand text-white' : 'bg-success text-white'"
          @tap="handleStudyPrimaryTap"
        >
          <text>{{ !showAnswer ? '显示答案' : (isLastQuestion ? '完成复习' : '下一题') }}</text>
          <text v-if="showAnswer" class="i-lucide-chevron-right w-4 h-4"></text>
        </view>
      </view>
    </view>

    <AppModal v-if="matchingPanel === 'passages'" :title="poolTitle" sheet @close="matchingPanel = ''">
      <view class="grid grid-cols-5 gap-1.5 px-4 py-3 border-b border-line shrink-0">
        <view
          v-for="option in sharedSubOptions"
          :key="option.key"
          class="flex items-center justify-center h-9 rounded-lg text-sm font-medium active:bg-brand-soft"
          :class="usedBy[option.key] ? 'bg-surface-muted text-fg-muted' : 'bg-brand-soft text-brand'"
          @tap="jumpToPassage(option.key)"
        >{{ option.key }}</view>
      </view>
      <scroll-view
        class="matching-reader"
        style="height: 48vh;"
        :scroll-y="true"
        :scroll-top="readerStart"
        :scroll-into-view="passageAnchor"
        @scroll="rememberReaderPosition"
      >
        <PassageList :passages="passages" anchor-prefix="matching-passage-" />
      </scroll-view>
    </AppModal>

    <AppModal v-if="matchingPanel === 'questions'" title="小题导航" sheet @close="matchingPanel = ''">
      <scroll-view :scroll-y="true" style="max-height: 55vh;">
        <view class="grid grid-cols-5 gap-2 p-4">
          <view
            v-for="(sub, idx) in currentQuestion.sub_questions"
            :key="sub.id"
            class="flex items-center justify-center min-h-11 px-1 rounded-lg font-medium whitespace-nowrap active:opacity-70"
            :class="[getSubNavClass(sub, idx), (answerState.subAnswers[sub.id] || '').length > 1 ? 'text-xs' : 'text-sm']"
            @tap="handleSubNavTap(idx)"
          >{{ idx + 1 }}{{ answerState.subAnswers[sub.id] ? '·' + answerState.subAnswers[sub.id] : '' }}</view>
        </view>
      </scroll-view>
    </AppModal>

    <!-- 答题卡弹窗 -->
    <AnswerSheetModal
      v-if="showAnswerSheet"
      :question-ids="questionIds"
      :current-index="currentIndex"
      :mode="mode"
      :answer-map="sessionAnswerMap"
      :wrong-book-ids="wrongBookIds"
      :show-finish-action="!sessionFinished"
      @close="showAnswerSheet = false"
      @select="handleSelectFromSheet"
      @finish="handleFinishFromSheet"
    />

    <!-- 历史成绩抽屉 -->
    <ScoreHistoryModal
      v-if="showScoreModal"
      :project-id="projectId"
      :project-name="projectName"
      :scores="projectScores"
      @close="showScoreModal = false"
      @updated="handleScoresUpdated"
    />

    <!-- 刷题偏好抽屉 -->
    <AppModal
      v-if="showSettingsModal"
      title="刷题偏好"
      icon="i-lucide-sliders-horizontal"
      sheet
      @close="showSettingsModal = false"
    >
      <view class="p-4 space-y-4">
        <view
          class="flex items-center justify-between gap-4 py-1"
          @tap="toggleSetting('instantJudge')"
        >
          <view class="text-sm font-medium text-fg flex-1 min-w-0">单选/判断点击即判</view>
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
          <view class="text-sm font-medium text-fg flex-1 min-w-0">答对自动下一题</view>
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
          <view class="text-sm font-medium text-fg flex-1 min-w-0">判题后点正确项下一题</view>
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
          <view class="text-sm font-medium text-fg flex-1 min-w-0">错题答对自动移出</view>
          <view
            class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center"
            :class="settings.autoRemoveWrong ? 'bg-brand justify-end' : 'bg-line justify-start'"
          >
            <view class="w-5 h-5 rounded-full bg-white shadow-xs"></view>
          </view>
        </view>

        <view
          class="flex items-center justify-between gap-4 py-1"
          @tap="toggleStudyMaskMode"
        >
          <view class="text-sm font-medium text-fg flex-1 min-w-0">学习模式默认隐藏答案</view>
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
          <view class="text-sm font-medium text-fg flex-1 min-w-0">复合题逐题展示</view>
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
            <view class="text-sm font-medium text-fg">本项目错题本</view>
            <view class="text-xs text-fg-muted mt-0.5">
              {{ wrongBookIds.length > 0 ? `${wrongBookIds.length} 道错题` : '暂无错题' }}
            </view>
          </view>
          <view
            class="px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all"
            :class="wrongBookIds.length > 0 ? 'border border-danger text-danger bg-danger-soft active:scale-95' : 'border border-line text-fg-subtle bg-surface-muted'"
            @tap="clearWrongBook"
          >
            清空
          </view>
        </view>
      </view>
    </AppModal>
  </view>
</template>

<script setup>
import { useThemePage } from '../../../composables/useThemePage'
import { useAuthStore } from '../../../stores/auth'
import { reactive, ref, computed, onMounted, onBeforeUnmount, nextTick } from "vue";
import Taro from "@tarojs/taro";
import { questionsAPI } from "../../../api";
import { safeNavigateBack } from "../../../utils";
import { isTelemetryEnabledByUser, trackEvent } from "../../../utils/telemetry";
import { practiceOutcome, reviewSegment } from "../reviewTelemetry";
import AppModal from "../../../components/AppModal.vue";
import PassageList from "../components/PassageList.vue";
import AnswerSheetModal from "../components/AnswerSheetModal.vue";
import ScoreHistoryModal from "../components/ScoreHistoryModal.vue";
import {
  DEFAULT_SETTINGS,
  GROUP_SIZE,
  buildQuestionGroups,
  resolveProgressSlot,
  loadReviewSettings,
  saveReviewSettings,
  loadWrongBookIds,
  saveWrongBookIds,
  loadProjectProgressList,
  clearProjectProgress,
  getProgressStorageKey,
  getProgressTypeLabel,
  serializeAnswerSnapshot,
  deserializeAnswerSnapshot,
  firstUnansweredIndex,
  loadProjectScores,
  saveProjectScore,
  formatDuration,
  decodeRouteParam,
  buildQueryString,
} from "../storage";

const themeStore = useThemePage();
const authStore = useAuthStore();

defineOptions({
  name: "FinalReviewSession",
});

const router = Taro.useRouter();
const projectId = Number(router.params?.id || 0);
const projectName = decodeRouteParam(router.params?.name) || "期末刷题项目";
const projectVersion = router.params?.version ?? null;
const fullProjectTotal = ref(Number(router.params?.total || 0));
const routeAction = decodeRouteParam(router.params?.action || "start");
const routeMode = decodeRouteParam(router.params?.mode || "practice");
const routeRandom = router.params?.random === "1" || router.params?.random === "true";
const routeWrongBook = router.params?.wrongBook === "1" || router.params?.wrongBook === "true";
const routeScope = decodeRouteParam(router.params?.scope || "all");
const routeGroupIndex = Number(router.params?.groupIndex || 0);
const routeGroupSize = Number(router.params?.groupSize || GROUP_SIZE);
const routeMockCount = Number(router.params?.mockCount || 30);
const routeResumeType = decodeRouteParam(router.params?.resumeType || "");
const routeIsOld = router.params?.isOld === "1";

const settings = reactive({ ...DEFAULT_SETTINGS });
const showSettingsModal = ref(false);
const showAnswerSheet = ref(false);
const showScoreModal = ref(false);
const projectScores = ref([]);
const lastScoreSaved = ref(false);
const lastFinishedDurationSec = ref(0);
let sessionAttemptId = "";
let telemetryCheckpoint = null;
let accumulatedElapsedSec = 0;
let activeTimerStartAt = 0;

const reportReviewSessionSummary = (completed) => {
  if (!projectId) return;
  if (!isTelemetryEnabledByUser()) {
    telemetryCheckpoint = { disabled: true };
    return;
  }
  const segment = reviewSegment(
    questionIds.value, sessionAnswerMap, mode.value, getTotalElapsedSec(), completed, telemetryCheckpoint
  );
  if (!segment) return;
  const queued = trackEvent("review_session_summary", {
    project_id: projectId,
    scope: useWrongBook.value ? "wrongbook" : scopeType.value,
    ...segment.props,
    settings: {
      instantJudge: Boolean(settings.instantJudge),
      autoNextOnCorrect: Boolean(settings.autoNextOnCorrect),
      tapCorrectToNext: Boolean(settings.tapCorrectToNext),
      autoRemoveWrong: Boolean(settings.autoRemoveWrong),
      studyMaskMode: Boolean(settings.studyMaskMode),
      subSingleMode: Boolean(settings.subSingleMode),
    },
  }, segment.checkpoint.sample);
  telemetryCheckpoint = queued ? segment.checkpoint : { disabled: true };
};

const createAttemptId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

const startDurationClock = () => {
  if (!activeTimerStartAt) {
    activeTimerStartAt = Date.now();
  }
};

const pauseDurationClock = () => {
  if (activeTimerStartAt) {
    accumulatedElapsedSec += Math.max(0, Math.floor((Date.now() - activeTimerStartAt) / 1000));
    activeTimerStartAt = 0;
  }
};

const getTotalElapsedSec = () => {
  const running = activeTimerStartAt
    ? Math.max(0, Math.floor((Date.now() - activeTimerStartAt) / 1000))
    : 0;
  return accumulatedElapsedSec + running;
};

const handleScoresUpdated = (nextScores) => {
  projectScores.value = Array.isArray(nextScores) ? nextScores : [];
};

const openScoreHistory = () => {
  projectScores.value = loadProjectScores(projectId);
  showScoreModal.value = true;
};

const buildScoreRecordLabel = () => {
  if (scopeType.value === "sessionWrong") return "本轮错题复盘";
  if (useWrongBook.value) return "错题本考试";
  if (scopeType.value === "group") {
    return `分组考试 · ${scopeLabel.value || `第${groupIndex.value + 1}组`}`;
  }
  if (scopeType.value === "mock") {
    return `随机抽测 · ${questionIds.value.length || mockCount.value}题`;
  }
  return randomOrder.value ? "全量考试 · 乱序" : "全量考试 · 顺序";
};

const recordExamScoreIfNeeded = () => {
  lastScoreSaved.value = false;
  if (mode.value !== "practice") return;
  const stats = sessionStats.value;
  if (!stats.judged || !projectId) return;

  pauseDurationClock();
  const durationSec = getTotalElapsedSec();
  lastFinishedDurationSec.value = durationSec;

  if (!sessionAttemptId) {
    sessionAttemptId = createAttemptId();
  }
  const accuracy = Math.round((stats.correct / stats.judged) * 100);
  const recordScopeType = useWrongBook.value ? "wrongbook" : scopeType.value;

  const updated = saveProjectScore(projectId, {
    id: sessionAttemptId,
    projectId,
    projectName,
    scopeType: recordScopeType,
    scopeLabel: buildScoreRecordLabel(),
    total: stats.total,
    judged: stats.judged,
    correct: stats.correct,
    wrong: stats.wrong,
    accuracy,
    durationSec,
    timestamp: Date.now(),
  });
  projectScores.value = updated;
  lastScoreSaved.value = true;
};

const syncSettingsFromStorage = () => {
  Object.assign(settings, loadReviewSettings());
};

const toggleSetting = (key) => {
  settings[key] = !settings[key];
  saveReviewSettings(settings);
};

const toggleStudyMaskMode = () => {
  settings.studyMaskMode = !settings.studyMaskMode;
  saveReviewSettings(settings);
  if (mode.value === "study") {
    showAnswer.value = !settings.studyMaskMode;
    Taro.showToast({
      title: settings.studyMaskMode ? "已开启默背，翻题隐藏答案" : "已关闭默背，直接看答案",
      icon: "none",
      duration: 1200,
    });
  }
};

const mode = ref(routeMode === "study" ? "study" : "practice");
const randomOrder = ref(routeRandom);
const useWrongBook = ref(routeWrongBook);
const scopeType = ref(routeScope || "all"); // 'all' | 'group' | 'mock' | 'sessionWrong'
const groupIndex = ref(routeGroupIndex);
const groupSize = ref(routeGroupSize || GROUP_SIZE);
const mockCount = ref(routeMockCount || 30);
const scopeLabel = ref("");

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
const resultStatus = ref(null);
const lastAutoWrongAction = ref(null);
const currentEssayMastered = ref(null);
const wrongBookIds = ref([]);
const showAnswer = ref(true);
const sessionVersion = ref(projectVersion);

// 父子题交互态：共用选项池折叠 & 当前激活小题索引
const sharedPoolExpanded = ref(false);
const activeSubIndex = ref(0);
const matchingPanel = ref("");
const passageAnchor = ref("");
const readerStart = ref(0);
let readerPosition = 0;
const expandedPreviews = reactive(new Set());
const pendingHide = reactive(new Map());
const fadingSubs = reactive(new Set());
const revealedSubId = ref(null);

// 本轮所有已作答/已浏览题目状态记忆（回看上一题不丢失，同时驱动答题卡与复盘统计）
const sessionAnswerMap = reactive({});

let saveProgressTimer = null;
let migratingOldProgress = false;
let autoNextTimer = null;
let sessionId = 0;
let questionRequestId = 0;
const QUESTION_CACHE_LIMIT = 80;
const questionCache = new Map();
const questionInflight = new Map();
const reportedQuestionIds = new Set();

const answerState = reactive({
  optionKey: "",
  textAnswer: "",
  subAnswers: {},
});

const progressText = computed(() => {
  if (!questionIds.value.length) return "0/0";
  const baseIndex = isSliding.value
    ? sliderIndex.value
    : Math.max(currentIndex.value, 0);
  const display = Math.min(baseIndex + 1, questionIds.value.length);
  return `${display}/${questionIds.value.length}`;
});

// 自定义进度条填充百分比 & 圆点位置（首尾微内缩避免圆点裁切）
const trackProgressPercent = computed(() => {
  const total = questionIds.value.length;
  if (!total) return 0;
  if (total === 1) return 100;
  const idx = isSliding.value ? sliderIndex.value : Math.max(currentIndex.value, 0);
  return Math.max(0, Math.min(100, (idx / (total - 1)) * 100));
});

const trackThumbPercent = computed(() => {
  const pct = trackProgressPercent.value;
  return Math.max(2, Math.min(98, pct));
});

const isFirstQuestion = computed(() => currentIndex.value <= 0);
const isLastQuestion = computed(
  () => questionIds.value.length > 0 && currentIndex.value >= questionIds.value.length - 1
);

const inWrongBook = computed(
  () =>
    !!currentQuestion.value &&
    wrongBookIds.value.includes(currentQuestion.value.id)
);

const questionTypeText = computed(() => {
  const question = currentQuestion.value;
  if (!question) return "题目";
  if (question.sub_questions?.length) {
    return `复合题·${question.sub_questions.length}题`;
  }
  if (isMultiChoice(question)) return "多选题";
  return getQuestionTypeText(question.type);
});

const questionHistoryBadge = computed(() => {
  const q = currentQuestion.value;
  if (!q) return "";
  const practiceCount = Number(q.practice_count || 0);
  const studyCount = Number(q.study_count || 0);
  if (mode.value === "practice" && practiceCount > 0) {
    return `已练${practiceCount}次`;
  }
  if (mode.value === "study" && studyCount > 0) {
    return `已学${studyCount}次`;
  }
  const total = practiceCount + studyCount;
  return total > 0 ? `刷过${total}次` : "";
});

const modeLabel = computed(() => (mode.value === "study" ? "学习模式" : "考试模式"));

const activeModeBadge = computed(() => {
  if (scopeType.value === "sessionWrong") {
    return "本轮错题复盘";
  }
  const m = mode.value === "study" ? "学习" : "考试";
  if (useWrongBook.value) {
    return `错题 · ${m} · ${randomOrder.value ? "乱序" : "顺序"}`;
  }
  if (scopeType.value === "group") {
    return `${m} · ${scopeLabel.value || `第${groupIndex.value + 1}组`}`;
  }
  if (scopeType.value === "mock") {
    return `抽测 · ${questionIds.value.length || mockCount.value}题`;
  }
  return `${m} · ${randomOrder.value ? "乱序" : "顺序"}`;
});

const finishSubtitle = computed(() => {
  const total = questionIds.value.length;
  if (scopeType.value === "sessionWrong") return `本轮错题复盘 · 共 ${total} 题`;
  if (scopeType.value === "group" && scopeLabel.value) {
    return `${modeLabel.value} · ${scopeLabel.value} · 共 ${total} 题`;
  }
  if (scopeType.value === "mock") return `随机抽测 · 共 ${total} 题`;
  return `${modeLabel.value} · 共 ${total} 题`;
});

// 从 sessionAnswerMap 实时派生本轮统计，回看重做或恢复进度永远精确
const sessionStats = computed(() => {
  const total = questionIds.value.length;
  let judged = 0;
  let correct = 0;
  let wrong = 0;
  let answered = 0;
  for (const qid of questionIds.value) {
    const entry = sessionAnswerMap[qid];
    if (!entry) continue;
    if (entry.hasSubmitted) {
      answered += 1;
      const outcome = practiceOutcome(entry);
      if (outcome === true) {
        judged += 1;
        correct += 1;
      } else if (outcome === false) {
        judged += 1;
        wrong += 1;
      }
    }
  }
  return {
    total,
    answered,
    unanswered: Math.max(0, total - answered),
    judged,
    correct,
    wrong,
  };
});

const sessionWrongIds = computed(() => {
  const wrongList = [];
  for (const qid of questionIds.value) {
    const entry = sessionAnswerMap[qid];
    if (!entry || !entry.hasSubmitted) continue;
    if (
      entry.resultStatus === "incorrect" ||
      entry.resultStatus === "partial" ||
      entry.essayMastered === false
    ) {
      wrongList.push(qid);
    }
  }
  return wrongList;
});

const sessionAccuracyText = computed(() => {
  if (!sessionStats.value.judged) return "--";
  return `${Math.round((sessionStats.value.correct / sessionStats.value.judged) * 100)}%`;
});

// 分组模式下计算下一组信息
const nextGroupInfo = computed(() => {
  if (useWrongBook.value || scopeType.value !== "group") return null;
  const groups = buildQuestionGroups(fullProjectTotal.value, groupSize.value);
  return groups[groupIndex.value + 1] || null;
});

// 父子题共用长选项池自动检测（例如长篇阅读 10 道子题共用完全一致的 A-J 10 个长选项）
const hasSharedSubOptions = computed(() => {
  const subs = currentQuestion.value?.sub_questions;
  if (!Array.isArray(subs) || subs.length < 2) return false;
  const firstOpts = subs[0]?.options;
  if (!Array.isArray(firstOpts) || firstOpts.length < 6) return false;
  const sig = JSON.stringify(firstOpts);
  return subs.every((sub) => Array.isArray(sub.options) && JSON.stringify(sub.options) === sig);
});

const sharedSubOptions = computed(() => {
  if (!hasSharedSubOptions.value) return [];
  return getOptions(currentQuestion.value.sub_questions[0]);
});

const showMatchingAnswers = computed(() => mode.value === "study" ? showAnswer.value : hasSubmitted.value);

// 记录每个字母被哪些小题使用，允许多个小题选择同一段。
const usedBy = computed(() => {
  const usage = {};
  if (!hasSharedSubOptions.value) return usage;
  currentQuestion.value.sub_questions.forEach((sub, index) => {
    for (const key of getSelectedKeys(answerState.subAnswers[sub.id])) {
      if (!usage[key]) usage[key] = [];
      usage[key].push(index + 1);
    }
  });
  return usage;
});

const passages = computed(() => sharedSubOptions.value.map(({ key, label }) => {
  const numbers = usedBy.value[key];
  // 部分题库自带 A. / A) / (A) 编号。
  const text = String(label).trim().replace(/^(?:([A-Z])[.、:：)）]|[（(]([A-Z])[)）])\s*/, (prefix, letter, enclosed) =>
    (letter || enclosed) === key ? "" : prefix
  );
  return { key, text, usage: numbers ? `第 ${numbers.join("、")} 题已选` : "" };
}));

// 短词和短语使用词库文案，题型识别仍取决于小题是否共用选项。
const isWordBank = computed(() => passages.value.every(({ text }) =>
  text.length <= 30 && text.split(/\s+/).length <= 4 && !/[。！？.!?]/.test(text)
));
const poolTitle = computed(() => isWordBank.value ? '备选词库' : '备选段落');

const isUsedElsewhere = (sub, key) => !showMatchingAnswers.value && Boolean(usedBy.value[key])
  && !answerState.subAnswers[sub.id]?.includes(key);

const subTotalCount = computed(() => currentQuestion.value?.sub_questions?.length || 0);
const subAnsweredCount = computed(() => {
  if (!subTotalCount.value) return 0;
  return currentQuestion.value.sub_questions.filter((sub) => !!answerState.subAnswers[sub.id]).length;
});
// 多选题要等学生选完所有字母，不能点第一次就收起。
const isMatchingSingleChoice = computed(() => hasSharedSubOptions.value && !showMatchingAnswers.value
  && currentQuestion.value.sub_questions.every(sub => !isMultiChoice(sub)));
const canFilterMatching = computed(() => isMatchingSingleChoice.value
  && (subAnsweredCount.value < subTotalCount.value || pendingHide.size > 0));
const filterMatching = computed(() => canFilterMatching.value && settings.hideAnsweredMatching);
const singleSubMode = computed(() => settings.subSingleMode && !(hasSharedSubOptions.value
  && mode.value === "practice" && subAnsweredCount.value === subTotalCount.value && !pendingHide.size));

const visibleSubQuestions = computed(() => {
  const subs = currentQuestion.value?.sub_questions || [];
  return subs.map((sub, index) => ({ sub, index, selection: answerState.subAnswers[sub.id] }))
    .filter(item => !filterMatching.value || !item.selection
      || item.sub.id === revealedSubId.value || pendingHide.has(item.sub.id));
});

const activePosition = computed(() => {
  const position = visibleSubQuestions.value.findIndex(item => item.index >= activeSubIndex.value);
  return position < 0 ? 0 : position;
});

const displayedSubQuestions = computed(() => {
  const rows = visibleSubQuestions.value;
  const visible = singleSubMode.value ? rows.slice(activePosition.value, activePosition.value + 1) : rows;
  if (!hasSharedSubOptions.value) return visible;
  return visible.map(item => ({
    ...item,
    preview: showMatchingAnswers.value || expandedPreviews.has(item.sub.id) ? getSubPreviewInfo(item.sub) : null,
  }));
});

const subCorrectCount = computed(() => {
  if (!subTotalCount.value) return 0;
  return currentQuestion.value.sub_questions.filter((sub) =>
    isAnswerExact(sub, answerState.subAnswers[sub.id])
  ).length;
});

const currentCorrectText = computed(() => getCorrectText(currentQuestion.value));
const hasCorrectText = computed(() => Boolean(currentCorrectText.value.trim()));

const resultBanner = computed(() => {
  const q = currentQuestion.value;
  if (!q || !hasSubmitted.value || q.type === 2) return null;

  const isSub = Boolean(q.sub_questions?.length);
  const correctKeysText = isSub ? "" : getCorrectKeys(q).join("、");

  if (resultStatus.value === "correct") {
    const hints = [];
    if (lastAutoWrongAction.value === "removed") hints.push("已自动移出错题本");
    return {
      boxClass: "bg-success-soft text-success",
      redoClass: "text-success",
      icon: "i-lucide-circle-check",
      title: isSub ? `全部答对（${subCorrectCount.value}/${subTotalCount.value}）` : "回答正确",
      detail: hints.join(" · "),
    };
  }

  if (resultStatus.value === "partial") {
    const title = isSub
      ? `部分正确 · 答对 ${subCorrectCount.value}/${subTotalCount.value} 题`
      : `漏选 · 正确答案：${correctKeysText || getCorrectText(q)}`;
    return {
      boxClass: "bg-warning-soft text-warning",
      redoClass: "text-warning",
      icon: "i-lucide-circle-alert",
      title,
      detail: lastAutoWrongAction.value === "added" ? "已自动加入错题本" : "",
    };
  }

  if (resultStatus.value === "incorrect") {
    const title = isSub
      ? `全部答错（0/${subTotalCount.value}）`
      : `回答错误 · 正确答案：${correctKeysText || getCorrectText(q)}`;
    return {
      boxClass: "bg-danger-soft text-danger",
      redoClass: "text-danger",
      icon: "i-lucide-circle-x",
      title,
      detail: lastAutoWrongAction.value === "added" ? "已自动加入错题本" : "",
    };
  }

  return null;
});

const practicePrimaryBtn = computed(() => {
  if (hasSubmitted.value) {
    return {
      label: isLastQuestion.value ? "完成复习" : "下一题",
      btnClass: "bg-success text-white active:scale-[0.98]",
    };
  }
  const q = currentQuestion.value;
  if (q?.type === 2) {
    return {
      label: answerState.textAnswer.trim() ? "提交并查看答案" : "查看参考答案",
      btnClass: "bg-brand text-white active:scale-[0.98]",
    };
  }
  if (q?.sub_questions?.length && !canSubmit.value) {
    return {
      label: `请完成全部小题 (${subAnsweredCount.value}/${subTotalCount.value})`,
      btnClass: "bg-surface-muted text-fg-subtle",
    };
  }
  if (canSubmit.value) {
    return {
      label: "提交答案",
      btnClass: "bg-brand text-white active:scale-[0.98]",
    };
  }
  return {
    label: isMultiChoice(q) ? "请选择多个答案" : "请选择答案",
    btnClass: "bg-surface-muted text-fg-subtle",
  };
});

const canSubmit = computed(() => {
  if (mode.value !== "practice" || !currentQuestion.value || hasSubmitted.value) return false;
  if (currentQuestion.value.sub_questions?.length) {
    return subAnsweredCount.value === subTotalCount.value && subTotalCount.value > 0;
  }
  if (currentQuestion.value.type === 2) {
    return true;
  }
  return !!answerState.optionKey;
});

const clearAnswerMap = () => {
  Object.keys(sessionAnswerMap).forEach((key) => {
    delete sessionAnswerMap[key];
  });
};

const clearPendingHide = () => {
  pendingHide.forEach(timer => clearTimeout(timer));
  pendingHide.clear();
  fadingSubs.clear();
};

const scheduleSubHide = (subId) => {
  clearTimeout(pendingHide.get(subId));
  fadingSubs.delete(subId);
  pendingHide.set(subId, setTimeout(() => {
    // 全部答完后直接恢复列表，避免最后一题淡出又出现。
    if (subAnsweredCount.value < subTotalCount.value) fadingSubs.add(subId);
    pendingHide.set(subId, setTimeout(() => {
      fadingSubs.delete(subId);
      pendingHide.delete(subId);
    }, 160));
  }, 420));
};

const resetAnswers = () => {
  clearPendingHide();
  matchingPanel.value = "";
  revealedSubId.value = null;
  expandedPreviews.clear();
  readerPosition = 0;
  hasSubmitted.value = false;
  resultStatus.value = null;
  lastAutoWrongAction.value = null;
  currentEssayMastered.value = null;
  answerState.optionKey = "";
  answerState.textAnswer = "";
  answerState.subAnswers = {};
  showAnswer.value = mode.value === "study" ? !settings.studyMaskMode : true;
};

const persistCurrentQuestionState = () => {
  const q = currentQuestion.value;
  if (!q) return;
  sessionAnswerMap[q.id] = {
    optionKey: answerState.optionKey,
    textAnswer: answerState.textAnswer,
    subAnswers: { ...answerState.subAnswers },
    hasSubmitted: hasSubmitted.value,
    resultStatus: resultStatus.value,
    essayMastered: currentEssayMastered.value,
    viewed: true,
    autoWrongAction: lastAutoWrongAction.value,
  };
};

const restoreOrResetQuestionState = (question) => {
  resetAnswers();
  activeSubIndex.value = 0;
  sharedPoolExpanded.value = false;

  const saved = question ? sessionAnswerMap[question.id] : null;
  if (saved) {
    answerState.optionKey = saved.optionKey || "";
    answerState.textAnswer = saved.textAnswer || "";
    answerState.subAnswers = saved.subAnswers ? { ...saved.subAnswers } : {};
    hasSubmitted.value = Boolean(saved.hasSubmitted);
    resultStatus.value = saved.resultStatus || null;
    currentEssayMastered.value = typeof saved.essayMastered === "boolean" ? saved.essayMastered : null;
    lastAutoWrongAction.value = saved.autoWrongAction || null;
    if (mode.value === "study") {
      showAnswer.value = !settings.studyMaskMode;
    }
  } else if (question && mode.value === "study") {
    // 学习模式浏览到本题即标记为已看
    sessionAnswerMap[question.id] = {
      optionKey: "",
      textAnswer: "",
      subAnswers: {},
      hasSubmitted: false,
      resultStatus: null,
      essayMastered: null,
      viewed: true,
      autoWrongAction: null,
    };
  }
};

const redoCurrentQuestion = () => {
  const q = currentQuestion.value;
  if (!q) return;
  clearTimeout(autoNextTimer);
  delete sessionAnswerMap[q.id];
  resetAnswers();
  activeSubIndex.value = 0;
  scheduleSaveProgress();
};

const cancelQuestionLoad = () => {
  clearPendingHide();
  matchingPanel.value = "";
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
  reportedQuestionIds.clear();
};

const resetSessionState = () => {
  endSession();
  clearAnswerMap();
  questionIds.value = [];
  currentIndex.value = -1;
  sliderIndex.value = 0;
  currentQuestion.value = null;
  resetAnswers();
  sessionFinished.value = false;
  lastScoreSaved.value = false;
  lastFinishedDurationSec.value = 0;
  sessionAttemptId = createAttemptId();
  telemetryCheckpoint = null;
  accumulatedElapsedSec = 0;
  activeTimerStartAt = Date.now();
};

const extractQuestionIds = (res) => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.question_ids)) return res.question_ids;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.list)) return res.list;
  return [];
};

const shuffleArray = (arr) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const loadQuestionIds = async (customIds = null) => {
  resetSessionState();
  const session = sessionId;
  loadingList.value = true;
  try {
    let list = [];
    if (Array.isArray(customIds)) {
      list = [...customIds];
    } else if (useWrongBook.value) {
      list = randomOrder.value ? shuffleArray(wrongBookIds.value) : [...wrongBookIds.value];
    } else if (scopeType.value === "group") {
      // 分组始终先拉有序全表以稳定分组边界，需要乱序时在当前组内部打乱
      const res = await questionsAPI.getQuestionIds({
        project_id: projectId,
        random: false,
      });
      const allIds = extractQuestionIds(res);
      fullProjectTotal.value = allIds.length;
      const start = Math.max(0, groupIndex.value * groupSize.value);
      const end = Math.min(start + groupSize.value, allIds.length);
      scopeLabel.value = `第${groupIndex.value + 1}组(${start + 1}-${end})`;
      const sliced = allIds.slice(start, end);
      list = randomOrder.value ? shuffleArray(sliced) : sliced;
    } else if (scopeType.value === "mock") {
      const res = await questionsAPI.getQuestionIds({
        project_id: projectId,
        random: true,
      });
      const allIds = extractQuestionIds(res);
      fullProjectTotal.value = allIds.length;
      const count = Math.min(mockCount.value, allIds.length);
      list = shuffleArray(allIds).slice(0, count);
      scopeLabel.value = `抽测${list.length}题`;
    } else {
      const res = await questionsAPI.getQuestionIds({
        project_id: projectId,
        random: randomOrder.value,
      });
      list = extractQuestionIds(res);
      fullProjectTotal.value = list.length;
      scopeLabel.value = "";
    }

    if (session !== sessionId) return;
    questionIds.value = list;
    if (list.length) {
      await loadQuestionDetail(0);
    }
  } catch (error) {
    console.error("loadQuestionIds error", error);
  } finally {
    if (session === sessionId) loadingList.value = false;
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
  if (index < 0 || index >= questionIds.value.length) return false;
  clearTimeout(autoNextTimer);
  const requestId = ++questionRequestId;
  const questionId = questionIds.value[index];
  const joiningPrefetch = questionInflight.get(questionId)?.prefetch;
  failedIndex.value = null;
  loadingQuestion.value = !questionCache.has(questionId);
  try {
    const normalized = await fetchQuestionCached(questionId);
    if (requestId !== questionRequestId) return false;
    if (!normalized) throw new Error("题目数据为空");
    currentIndex.value = index;
    sliderIndex.value = index;
    isSliding.value = false;
    currentQuestion.value = normalized;
    restoreOrResetQuestionState(normalized);
    loadingQuestion.value = false;
    scheduleSaveProgress();
    // 后台静默预取后 3 题，弱网快刷零停顿
    prefetchQuestion(index + 1);
    prefetchQuestion(index + 2);
    prefetchQuestion(index + 3);

    if (!trackRectCache) {
      nextTick(() => {
        void measureProgressTrack();
      });
    }

    if (shouldScroll) {
      await nextTick();
      if (requestId === questionRequestId) scrollToQuestion();
    }
    return true;
  } catch (error) {
    if (requestId !== questionRequestId) return false;
    if (joiningPrefetch) return loadQuestionDetail(index, shouldScroll);
    failedIndex.value = index;
    console.error("loadQuestionDetail error", error);
    return false;
  } finally {
    if (requestId === questionRequestId) {
      loadingQuestion.value = false;
      isSliding.value = false;
      sliderIndex.value = Math.max(currentIndex.value, 0);
    }
  }
};

const scrollToQuestion = () => {
  const requestId = questionRequestId;
  try {
    Taro.pageScrollTo({
      scrollTop: 0,
      duration: 220,
    }).catch((err) => {
      if (requestId === questionRequestId) {
        console.warn("滚动到顶部失败", err);
      }
    });
  } catch (error) {
    console.warn("scrollToQuestion error", error);
  }
};

const getOptions = (question) => {
  if (!question || !Array.isArray(question.options)) return [];
  return question.options.map((label, index) => ({
    key: String.fromCharCode(65 + index),
    label,
  }));
};

const formatSubQuestionTitle = (title = "") => {
  const raw = String(title || "").trim();
  // 去掉题库自带的重复开头数字编号（如 "1 The DJ..." / "1. ..." / "(1) ..."）
  return raw.replace(/^(?:\(\d+\)|（\d+）|\d+(?:[.\s、)）]+))\s*/, "") || raw;
};

const getQuestionTypeText = (type) => {
  switch (Number(type)) {
    case 1:
      return "单选题";
    case 2:
      return "填空/简答";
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

  const textMatches = options
    .filter((option) => option.label === raw)
    .map((option) => option.key);
  if (textMatches.length) return textMatches;

  const compact = raw.toUpperCase().replace(/[\s,，、;；/]+/g, "");
  if (!/^[A-Z]+$/.test(compact)) return [];

  const optionKeys = new Set(options.map((option) => option.key));
  return [...new Set([...compact].filter((key) => optionKeys.has(key)))];
};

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
  if (question.type === 2) return String(question.answer ?? "");
  const keys = getCorrectKeys(question);
  const matched = getOptions(question).filter((item) => keys.includes(item.key));
  if (matched.length > 1) {
    return matched.map((item) => `${item.key}. ${item.label}`).join("；");
  }
  return matched[0]?.label || question.answer || "";
};

// 父子题小题导航条样式与跳转
const getSubNavClass = (sub, idx) => {
  const isActive = singleSubMode.value && idx === visibleSubQuestions.value[activePosition.value]?.index;
  const ans = answerState.subAnswers[sub.id];

  if (mode.value === "practice" && hasSubmitted.value) {
    const exact = isAnswerExact(sub, ans);
    if (isActive) {
      return exact ? "bg-success text-white" : "bg-danger text-white";
    }
    return exact ? "bg-success-soft text-success" : "bg-danger-soft text-danger";
  }

  if (isActive) {
    return "bg-brand text-white";
  }
  if (ans) {
    return "bg-brand-soft text-brand";
  }
  return "bg-page text-fg-muted";
};

const openMatchingPanel = (panel) => {
  if (loadingQuestion.value) return;
  clearTimeout(autoNextTimer);
  passageAnchor.value = "";
  readerStart.value = readerPosition;
  matchingPanel.value = panel;
};

const rememberReaderPosition = (event) => {
  readerPosition = event.detail.scrollTop;
};

const jumpToPassage = async (key) => {
  passageAnchor.value = "";
  await nextTick();
  passageAnchor.value = `matching-passage-${key}`;
};

const togglePreview = (id) => {
  if (expandedPreviews.has(id)) expandedPreviews.delete(id);
  else expandedPreviews.add(id);
};

const toggleMatchingFilter = () => {
  clearPendingHide();
  revealedSubId.value = null;
  toggleSetting("hideAnsweredMatching");
};

const moveSubQuestion = (step) => {
  const next = visibleSubQuestions.value[activePosition.value + step];
  if (!next) return;
  revealedSubId.value = null;
  activeSubIndex.value = next.index;
};

const handleSubNavTap = async (idx) => {
  const question = currentQuestion.value;
  const sub = question?.sub_questions?.[idx];
  if (!sub) return;
  matchingPanel.value = "";
  // 只临时显示这道已答题，改选后继续筛选，保留其他小题的隐藏状态。
  clearPendingHide();
  revealedSubId.value = filterMatching.value && answerState.subAnswers[sub.id] ? sub.id : null;
  activeSubIndex.value = idx;
  if (singleSubMode.value && !hasSharedSubOptions.value) return;
  await nextTick();
  Taro.nextTick(() => {
    if (question !== currentQuestion.value) return;
    const query = Taro.createSelectorQuery();
    query.select("#review-header").boundingClientRect();
    query.select(`#sub-q-${idx}`).boundingClientRect();
    query.selectViewport().scrollOffset();
    query.exec(([header, target, viewport]) => {
      if (!target || !viewport || question !== currentQuestion.value) return;
      const top = viewport.scrollTop + target.top - (header?.height || 0) - 12;
      Taro.pageScrollTo({ scrollTop: Math.max(0, top), duration: 220 }).catch(() => {});
    });
  });
};

// 共用选项池模式下，展示已选/正确项原文速览
const getSubPreviewInfo = (sub) => {
  const selectedKeys = getSelectedKeys(answerState.subAnswers[sub.id]);
  const findLabels = (keys) =>
    sharedSubOptions.value
      .filter((o) => keys.includes(o.key))
      .map((o) => o.label)
      .join("；");

  const selectedLabel = selectedKeys.length ? findLabels(selectedKeys) : "";
  const correctLabel = showMatchingAnswers.value ? findLabels(getCorrectKeys(sub)) : "";

  if (!selectedLabel && !correctLabel) return null;
  if (selectedLabel && correctLabel && selectedLabel === correctLabel) {
    return { selectedLabel: "", correctLabel };
  }
  return { selectedLabel, correctLabel };
};

const handleOptionTap = (optionKey, question, subId = null) => {
  if (!question || loadingQuestion.value) return;
  clearTimeout(autoNextTimer);
  const isPractice = mode.value === "practice";
  const hasSubQuestions = !!currentQuestion.value?.sub_questions?.length;
  const isEssay = Number(question.type) === 2;
  const multi = isMultiChoice(question);

  if (isPractice && hasSubmitted.value) {
    if (settings.tapCorrectToNext && !subId && !hasSubQuestions && !isEssay) {
      const correctKeys = getCorrectKeys(question);
      if (correctKeys.includes(optionKey)) {
        goNextQuestion();
      }
    }
    return;
  }

  if (mode.value === "study" && showAnswer.value && !subId) {
    const correctKeys = getCorrectKeys(question);
    if (correctKeys.includes(optionKey)) {
      const reqId = questionRequestId;
      autoNextTimer = setTimeout(() => {
        if (reqId === questionRequestId) goNextQuestion();
      }, 220);
    }
    return;
  }

  const previousSelection = subId
    ? answerState.subAnswers[subId]
    : answerState.optionKey;

  if (multi) {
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
    } else {
      answerState.optionKey = nextSelection;
    }
    persistCurrentQuestionState();
    return;
  }

  if (subId) {
    // 写入最后一个答案前先保留该行，避免列表短暂变空或提前切回全部。
    if (filterMatching.value) {
      revealedSubId.value = null;
      scheduleSubHide(subId);
    }
    answerState.subAnswers[subId] = optionKey;
    expandedPreviews.delete(subId);
    persistCurrentQuestionState();
    scheduleSaveProgress();
    return;
  }

  answerState.optionKey = optionKey;
  persistCurrentQuestionState();
  const isSameSelection = previousSelection === optionKey;

  if (isPractice && !hasSubQuestions && !isEssay && !hasSubmitted.value) {
    if (settings.instantJudge || isSameSelection) {
      handleSubmit();
    }
  }
};

const getOptionStatus = (question, optionKey, subId = null) => {
  if (!question) return "base";
  const correctKeys = getCorrectKeys(question);
  const selectedKeys = getSelectedKeys(
    subId ? answerState.subAnswers[subId] : answerState.optionKey
  );
  const isCorrectKey = correctKeys.includes(optionKey);
  const isSelected = selectedKeys.includes(optionKey);
  const multi = isMultiChoice(question);

  if (mode.value === "study") {
    if (!showAnswer.value) {
      return isSelected ? "selected" : "base";
    }
    if (selectedKeys.length > 0) {
      if (isCorrectKey && isSelected) return "correct";
      if (isCorrectKey && !isSelected) return multi ? "missed" : "correct";
      if (!isCorrectKey && isSelected) return "wrong";
      return "base";
    }
    return isCorrectKey ? "correct" : "base";
  }

  if (!hasSubmitted.value) {
    return isSelected ? "selected" : "base";
  }

  if (isCorrectKey && isSelected) return "correct";
  if (isCorrectKey && !isSelected) return multi ? "missed" : "correct";
  if (!isCorrectKey && isSelected) return "wrong";
  return "base";
};

const getOptionClass = (question, optionKey, subId = null) => {
  const status = getOptionStatus(question, optionKey, subId);
  switch (status) {
    case "correct":
      return "border-success bg-success-soft text-success";
    case "missed":
      return "border-warning bg-warning-soft text-warning";
    case "wrong":
      return "border-danger bg-danger-soft text-danger";
    case "selected":
      return "border-brand bg-brand-soft text-brand";
    default:
      if (subId && hasSharedSubOptions.value && isUsedElsewhere(question, optionKey)) {
        return "border-line bg-surface-muted text-fg-muted";
      }
      return "border-line bg-surface text-fg";
  }
};

const getOptionBadge = (question, optionKey, subId = null) => {
  const status = getOptionStatus(question, optionKey, subId);
  if (status === "correct") return { icon: "i-lucide-check", text: "" };
  if (status === "missed") return { icon: "i-lucide-circle-alert", text: "漏选" };
  if (status === "wrong") return { icon: "i-lucide-x", text: "" };
  return null;
};

const handlePracticePrimaryTap = () => {
  if (hasSubmitted.value) {
    goNextQuestion();
  } else if (canSubmit.value) {
    handleSubmit();
  }
};

const handleStudyPrimaryTap = () => {
  if (!showAnswer.value) {
    showAnswer.value = true;
  } else {
    goNextQuestion();
  }
};

const handleSubmit = async () => {
  if (!canSubmit.value || !currentQuestion.value || loadingQuestion.value) return;
  clearTimeout(autoNextTimer);
  const question = currentQuestion.value;
  lastAutoWrongAction.value = null;

  if (question.sub_questions?.length) {
    const total = question.sub_questions.length;
    const correctCount = subCorrectCount.value;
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
    const hitCount = selectedKeys.filter((key) => correctKeys.includes(key)).length;
    if (isAnswerExact(question, answerState.optionKey)) {
      resultStatus.value = "correct";
    } else if (hitCount > 0) {
      resultStatus.value = "partial";
    } else {
      resultStatus.value = "incorrect";
    }
  }

  clearPendingHide();
  hasSubmitted.value = true;
  void recordProgressOnce(question.id, "practice");

  if (mode.value === "practice" && question.type !== 2) {
    const isCorrect = resultStatus.value === "correct";
    if (!isCorrect) {
      if (!wrongBookIds.value.includes(question.id)) {
        addToWrongBook(question.id, false);
        lastAutoWrongAction.value = "added";
      }
    } else if (useWrongBook.value && settings.autoRemoveWrong && wrongBookIds.value.includes(question.id)) {
      removeFromWrongBook(question.id, false);
      lastAutoWrongAction.value = "removed";
    }

    if (isCorrect && settings.autoNextOnCorrect && !isLastQuestion.value) {
      const reqId = questionRequestId;
      autoNextTimer = setTimeout(() => {
        if (reqId === questionRequestId && hasSubmitted.value) {
          goNextQuestion();
        }
      }, 700);
    }
  }

  persistCurrentQuestionState();
  scheduleSaveProgress();
};

const handleEssaySelfEval = async (mastered) => {
  const q = currentQuestion.value;
  if (!q) return;
  currentEssayMastered.value = mastered;
  persistCurrentQuestionState();
  scheduleSaveProgress();

  if (!mastered) {
    const alreadyIn = wrongBookIds.value.includes(q.id);
    addToWrongBook(q.id, false);
    Taro.showToast({
      title: alreadyIn ? "保留在错题本" : "已加入错题本",
      icon: "none",
      duration: 900,
    });
  } else if (useWrongBook.value && settings.autoRemoveWrong && wrongBookIds.value.includes(q.id)) {
    removeFromWrongBook(q.id, false);
    Taro.showToast({ title: "已掌握，移出错题本", icon: "none", duration: 900 });
  }
  await goNextQuestion();
};

const onTextAnswerInput = (event) => {
  answerState.textAnswer = event.detail?.value || "";
  persistCurrentQuestionState();
  scheduleSaveProgress();
};

const finishCurrentSession = () => {
  pauseDurationClock();
  reportReviewSessionSummary(true);
  endSession();
  sessionFinished.value = true;
  currentQuestion.value = null;
  recordExamScoreIfNeeded();
  if (scopeType.value !== "sessionWrong") {
    const slot = resolveProgressSlot({
      useWrongBook: useWrongBook.value,
      scopeType: scopeType.value,
      mode: mode.value,
    });
    clearProjectProgress(projectId, slot);
    finishProgressMigration();
  }
};

const confirmFinishIfUnanswered = async () => {
  if (mode.value === "practice" && sessionStats.value.unanswered > 0) {
    try {
      const res = await Taro.showModal({
        title: "还有题目未作答",
        content: `当前还有 ${sessionStats.value.unanswered} 题未作答，要去答题卡补做还是直接结算本次成绩？`,
        cancelText: "去补做",
        confirmText: "直接结算",
        confirmColor: "#2563eb",
      });
      if (!res.confirm) {
        showAnswerSheet.value = true;
        return false;
      }
    } catch (error) {
      console.error("confirm finish modal error", error);
      return false;
    }
  }
  finishCurrentSession();
  return true;
};

const handleFinishFromSheet = async () => {
  showAnswerSheet.value = false;
  await confirmFinishIfUnanswered();
};

const goNextQuestion = async () => {
  if (!currentQuestion.value || !questionIds.value.length || loadingQuestion.value) return;
  clearTimeout(autoNextTimer);
  if (mode.value === "practice" && !hasSubmitted.value) {
    Taro.showToast({ title: "请先提交或查看答案", icon: "none" });
    return;
  }

  const currentQId = currentQuestion.value.id;
  const currentMode = mode.value;
  void recordProgressOnce(currentQId, currentMode);

  const nextIndex = currentIndex.value + 1;
  if (nextIndex >= questionIds.value.length) {
    await confirmFinishIfUnanswered();
    return;
  }
  await loadQuestionDetail(nextIndex, true);
};

const goPrevQuestion = async () => {
  if (!questionIds.value.length) return;
  clearTimeout(autoNextTimer);
  const prevIndex = currentIndex.value - 1;
  if (prevIndex < 0) {
    Taro.showToast({ title: "已经是第一题", icon: "none" });
    return;
  }
  sessionFinished.value = false;
  await loadQuestionDetail(prevIndex, true);
};

const handleSelectFromSheet = async (targetIndex) => {
  showAnswerSheet.value = false;
  if (targetIndex === currentIndex.value && currentQuestion.value && !sessionFinished.value) {
    return;
  }
  if (sessionFinished.value) {
    startDurationClock();
  }
  sessionFinished.value = false;
  await loadQuestionDetail(targetIndex, true);
};

let trackRectCache = null;
let isTrackTouching = false;
let lastTouchClientX = null;

const measureProgressTrack = () => {
  return new Promise((resolve) => {
    try {
      const query = Taro.createSelectorQuery();
      query.select("#review-progress-track").boundingClientRect();
      query.exec((res) => {
        const rect = res?.[0];
        if (rect && rect.width > 0) {
          trackRectCache = rect;
          resolve(rect);
        } else {
          resolve(trackRectCache);
        }
      });
    } catch (error) {
      resolve(trackRectCache);
    }
  });
};

const getTouchClientX = (event) => {
  const touch = event?.touches?.[0] || event?.changedTouches?.[0];
  return typeof touch?.clientX === "number" ? touch.clientX : null;
};

const updateSliderByClientX = (clientX, rect) => {
  if (clientX === null || !rect || !rect.width || !questionIds.value.length) return;
  const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  const maxIndex = questionIds.value.length - 1;
  const target = maxIndex <= 0 ? 0 : Math.round(ratio * maxIndex);
  sliderIndex.value = target;
  isSliding.value = true;
};

const handleTrackTouchStart = async (event) => {
  if (!questionIds.value.length) return;
  if (!isSliding.value || loadingQuestion.value) cancelQuestionLoad();
  isTrackTouching = true;
  const clientX = getTouchClientX(event);
  lastTouchClientX = clientX;
  if (trackRectCache) {
    updateSliderByClientX(clientX, trackRectCache);
  }
  const rect = await measureProgressTrack();
  if (isTrackTouching && rect && lastTouchClientX !== null) {
    updateSliderByClientX(lastTouchClientX, rect);
  }
};

const handleTrackTouchMove = (event) => {
  if (!questionIds.value.length) return;
  const clientX = getTouchClientX(event);
  lastTouchClientX = clientX;
  if (trackRectCache) {
    updateSliderByClientX(clientX, trackRectCache);
  }
};

const handleTrackTouchEnd = async (event) => {
  isTrackTouching = false;
  if (!questionIds.value.length) return;
  const clientX = getTouchClientX(event) ?? lastTouchClientX;
  const rect = trackRectCache || (await measureProgressTrack());
  if (clientX !== null && rect) {
    updateSliderByClientX(clientX, rect);
  }
  const target = Math.min(Math.max(sliderIndex.value, 0), questionIds.value.length - 1);
  if (target === currentIndex.value && currentQuestion.value && !sessionFinished.value) {
    cancelQuestionLoad();
    sliderIndex.value = target;
    return;
  }
  if (sessionFinished.value) {
    startDurationClock();
  }
  sessionFinished.value = false;
  await loadQuestionDetail(target, true);
};

const recordProgressOnce = async (questionId, targetMode) => {
  const qid = questionId ?? currentQuestion.value?.id;
  const m = targetMode ?? mode.value;
  if (!qid || !m) return;
  const dedupKey = `${m}:${qid}`;
  if (reportedQuestionIds.has(dedupKey)) return;
  reportedQuestionIds.add(dedupKey);
  try {
    const payload = { project_id: projectId, question_id: qid };
    if (m === "study") {
      await questionsAPI.recordStudy(payload);
    } else if (m === "practice") {
      await questionsAPI.recordPractice(payload);
    }
  } catch (error) {
    // 超时也可能已经入队，当前轮次仅由 API 使用原幂等键补报。
    console.error("record progress failed", error);
  }
};

const addToWrongBook = (questionId, showToast = true) => {
  if (!questionId) return;
  if (wrongBookIds.value.includes(questionId)) {
    if (showToast) Taro.showToast({ title: "已在错题本中", icon: "none" });
    return;
  }
  wrongBookIds.value = [...wrongBookIds.value, questionId];
  saveWrongBookIds(projectId, wrongBookIds.value);
  if (showToast) Taro.showToast({ title: "已加入错题本", icon: "none" });
};

const removeFromWrongBook = (questionId, showToast = true) => {
  if (!questionId) return;
  if (!wrongBookIds.value.includes(questionId)) return;
  wrongBookIds.value = wrongBookIds.value.filter((id) => id !== questionId);
  saveWrongBookIds(projectId, wrongBookIds.value);
  if (showToast) Taro.showToast({ title: "已移出错题本", icon: "none" });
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
      showSettingsModal.value = false;
      Taro.showToast({ title: "已清空错题本", icon: "success", duration: 1200 });
      if (useWrongBook.value) {
        goBackToProject();
      }
    }
  } catch (error) {
    console.error("clear wrong book failed", error);
  }
};

const scheduleSaveProgress = () => {
  if (saveProgressTimer) clearTimeout(saveProgressTimer);
  saveProgressTimer = setTimeout(() => {
    saveProgressTimer = null;
    saveProgress();
  }, 1500);
};

// 旧版进度使用独立的存储键，写入新记录或完成答题后才能删除。
const finishProgressMigration = () => {
  if (!migratingOldProgress) return;
  clearProjectProgress(projectId, "old");
  migratingOldProgress = false;
};

const saveProgress = () => {
  if (
    sessionFinished.value ||
    scopeType.value === "sessionWrong" ||
    !mode.value ||
    !currentQuestion.value ||
    currentIndex.value < 0
  ) {
    return;
  }
  if (useWrongBook.value && wrongBookIds.value.length === 0) {
    clearProjectProgress(projectId, "wrongbook");
    return;
  }
  try {
    const slot = resolveProgressSlot({
      useWrongBook: useWrongBook.value,
      scopeType: scopeType.value,
      mode: mode.value,
    });
    const progressData = {
      projectId,
      projectName,
      mode: mode.value,
      randomOrder: randomOrder.value,
      useWrongBook: useWrongBook.value,
      scopeType: scopeType.value,
      scopeLabel: scopeLabel.value,
      groupIndex: groupIndex.value,
      groupSize: groupSize.value,
      mockCount: mockCount.value,
      fullProjectTotal: fullProjectTotal.value,
      questionIds: questionIds.value,
      currentIndex: currentIndex.value,
      answerSnapshot: serializeAnswerSnapshot(sessionAnswerMap, questionIds.value.length),
      elapsedSec: getTotalElapsedSec(),
      attemptId: sessionAttemptId,
      telemetryCheckpoint,
      timestamp: Date.now(),
      version: sessionVersion.value,
    };
    Taro.setStorageSync(getProgressStorageKey(projectId, slot), progressData);
    finishProgressMigration();
  } catch (error) {
    console.error("save progress failed", error);
  }
};

const flushSaveProgressOnLeave = () => {
  if (saveProgressTimer) {
    clearTimeout(saveProgressTimer);
    saveProgressTimer = null;
  }
  saveProgress();
};

const restartCurrentMode = async () => {
  if (scopeType.value === "sessionWrong") {
    const currentList = [...questionIds.value];
    await loadQuestionIds(currentList);
    return;
  }
  sessionVersion.value = projectVersion;
  await loadQuestionIds();
};

// 完成页一键重刷本轮做错的题目
const startSessionWrongReview = async () => {
  const ids = [...sessionWrongIds.value];
  if (!ids.length) return;
  scopeType.value = "sessionWrong";
  useWrongBook.value = false;
  mode.value = "practice";
  await loadQuestionIds(ids);
};

// 分组完成页一键衔接下一组 50 题
const startNextGroup = async () => {
  if (!nextGroupInfo.value) return;
  groupIndex.value = nextGroupInfo.value.index;
  sessionVersion.value = projectVersion;
  await loadQuestionIds();
};

const startWrongBookFromFinish = async () => {
  useWrongBook.value = true;
  scopeType.value = "all";
  mode.value = "practice";
  sessionVersion.value = projectVersion;
  await loadQuestionIds();
};

const goBackToProject = () => {
  flushSaveProgressOnLeave();
  const detailQuery = buildQueryString({
    id: projectId,
    name: projectName,
    version: projectVersion,
    total: fullProjectTotal.value || "",
  });
  safeNavigateBack(
    projectId ? `/pages/final-review/detail/index?${detailQuery}` : "/pages/final-review/index"
  );
};

const initResumeSession = async () => {
  const list = loadProjectProgressList(projectId);
  const progress =
    list.find(
      (item) =>
        item.type === routeResumeType && Boolean(item.isOldVersion) === routeIsOld
    ) ||
    list.find((item) => item.type === routeResumeType) ||
    list[0];

  if (!progress || !progress.questionIds?.length) {
    await loadQuestionIds();
    return;
  }

  migratingOldProgress = Boolean(progress.isOldVersion);
  if (progress.version && projectVersion && String(progress.version) !== String(projectVersion)) {
    const modeText = getProgressTypeLabel(progress.type);
    const res = await Taro.showModal({
      title: "题库已更新",
      content: `题库内容已更新，暂存的${modeText}记录可能已过期，是否重新开始？`,
      confirmText: "重新开始",
      cancelText: "仍要恢复",
      confirmColor: "#2563eb",
    });

    if (res.confirm) {
      mode.value = progress.mode || (progress.type === "study" ? "study" : "practice");
      randomOrder.value = !!progress.randomOrder;
      useWrongBook.value = !!progress.useWrongBook;
      scopeType.value = progress.scopeType || (progress.type === "group" || progress.type === "mock" ? progress.type : "all");
      if (progress.groupIndex !== undefined) groupIndex.value = Number(progress.groupIndex);
      if (progress.groupSize) groupSize.value = Number(progress.groupSize);
      if (progress.mockCount) mockCount.value = Number(progress.mockCount);
      sessionVersion.value = projectVersion;
      await loadQuestionIds();
      return;
    }
  }

  resetSessionState();
  sessionVersion.value = progress.version !== undefined ? progress.version : projectVersion;
  mode.value = progress.mode || (progress.type === "study" ? "study" : "practice");
  randomOrder.value = !!progress.randomOrder;
  useWrongBook.value = !!progress.useWrongBook;
  scopeType.value =
    progress.scopeType ||
    (progress.type === "group" || progress.type === "mock" ? progress.type : "all");
  scopeLabel.value = progress.scopeLabel || "";
  if (progress.groupIndex !== undefined) groupIndex.value = Number(progress.groupIndex);
  if (progress.groupSize) groupSize.value = Number(progress.groupSize);
  if (progress.mockCount) mockCount.value = Number(progress.mockCount);
  if (progress.fullProjectTotal) fullProjectTotal.value = Number(progress.fullProjectTotal);

  // 恢复已保存的本轮作答快照（答题卡红绿与回看记录无缝延续）
  if (progress.answerSnapshot) {
    Object.assign(sessionAnswerMap, deserializeAnswerSnapshot(progress.answerSnapshot));
  }
  if (progress.elapsedSec) {
    accumulatedElapsedSec = Math.max(0, Number(progress.elapsedSec) || 0);
  }
  telemetryCheckpoint = progress.telemetryCheckpoint || null;
  if (progress.attemptId) {
    sessionAttemptId = String(progress.attemptId);
  }

  questionIds.value = progress.questionIds;
  sessionFinished.value = false;

  const unanswered = router.params?.skipAnswered === "1" ? firstUnansweredIndex(progress) : -1;
  const resumeIndex = unanswered >= 0 ? unanswered : Math.min(progress.currentIndex ?? 0, progress.questionIds.length - 1);
  if (resumeIndex < 0) {
    await loadQuestionIds();
    return;
  }
  await loadQuestionDetail(resumeIndex);
};

let awaitingLogin = false;
let leftForLogin = false;
onMounted(() => {
  syncSettingsFromStorage();
  wrongBookIds.value = loadWrongBookIds(projectId);
  projectScores.value = loadProjectScores(projectId);
  if (projectName) {
    Taro.setNavigationBarTitle({ title: projectName }).catch(() => {});
  }
  awaitingLogin = !authStore.requireAuth();
  if (!awaitingLogin) startSession();
});

const startSession = async () => {
  if (!projectId) {
    Taro.showToast({ title: "缺少项目ID", icon: "error" });
    return;
  }

  if (routeAction === "resume") {
    await initResumeSession();
  } else {
    sessionVersion.value = projectVersion;
    await loadQuestionIds();
  }
};

Taro.useDidShow(() => {
  if (awaitingLogin && leftForLogin) {
    awaitingLogin = false;
    if (authStore.isLoggedIn) startSession();
    else goBackToProject();
    return;
  }
  if (!sessionFinished.value && questionIds.value.length > 0) {
    startDurationClock();
  }
});

Taro.useDidHide(() => {
  if (awaitingLogin) leftForLogin = true;
  clearPendingHide();
  clearTimeout(autoNextTimer);
  pauseDurationClock();
  flushSaveProgressOnLeave();
});

onBeforeUnmount(() => {
  pauseDurationClock();
  reportReviewSessionSummary(false);
  flushSaveProgressOnLeave();
  endSession();
});

const shareDetailQuery = () =>
  buildQueryString({
    id: projectId,
    name: projectName,
    version: projectVersion,
    total: fullProjectTotal.value || "",
  });

const shareTitle = () =>
  projectName ? `期末刷题 · ${projectName}` : "江理一起来学期末刷题";

Taro.useShareAppMessage(() => ({
  title: shareTitle(),
  path: projectId ? `/pages/final-review/detail/index?${shareDetailQuery()}` : "/pages/final-review/index",
}));

Taro.useShareTimeline(() => ({
  title: shareTitle(),
  query: projectId ? shareDetailQuery() : "",
}));
</script>

<style>
.matching-sub-leave {
  opacity: 0;
  transform: translateY(-6px);
  transition: opacity 160ms ease-in, transform 160ms ease-in;
}
</style>
