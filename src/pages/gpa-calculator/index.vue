<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <view class="px-4 pt-4 shrink-0">
      <!-- 绩点结果显示区域 -->
      <view class="bg-surface rounded-xl shadow-sm px-6 py-3 mb-4">
        <view class="text-center">
          <view class="grid grid-cols-3 gap-4">
            <!-- 五分制 -->
            <view class="flex flex-col items-center">
              <text class="text-fg-subtle text-xs mb-1">五分制</text>
              <text class="text-2xl font-bold tabular-nums" :user-select="true">
                {{ gpaResults.fivePoint.toFixed(2) }}
              </text>
            </view>
            <!-- 百分制 -->
            <view class="flex flex-col items-center">
              <text class="text-fg-subtle text-xs mb-1">百分制</text>
              <text class="text-2xl font-bold text-brand tabular-nums" :user-select="true">
                {{ gpaResults.percentage.toFixed(2) }}
              </text>
            </view>
            <!-- 四分制 -->
            <view class="flex flex-col items-center">
              <text class="text-fg-subtle text-xs mb-1">四分制</text>
              <text class="text-2xl font-bold tabular-nums" :user-select="true">
                {{ gpaResults.fourPoint.toFixed(2) }}
              </text>
            </view>
          </view>
          <!-- 总学分 & 已选课程数 -->
          <view class="mt-2 pt-2 border-t border-line flex items-center justify-around gap-3">
            <view class="flex items-baseline justify-center">
              <text class="text-fg-muted text-xs">总学分：</text>
              <text class="text-brand text-sm font-medium tabular-nums">{{ totalSelectedCredits.toFixed(1) }}</text>
              <text class="text-fg-subtle text-xs"> / </text>
              <text class="text-fg-muted text-sm font-medium tabular-nums">{{ totalCredits.toFixed(1) }}</text>
            </view>
            <view class="w-px h-3.5 bg-line shrink-0"></view>
            <view class="flex items-baseline justify-center">
              <text class="text-fg-muted text-xs">已选课程：</text>
              <text class="text-brand text-sm font-medium tabular-nums">{{ selectedCourseCount }}</text>
              <text class="text-fg-subtle text-xs"> / </text>
              <text class="text-fg-muted text-sm font-medium tabular-nums">{{ courses.length }}</text>
              <text class="text-fg-subtle text-xs ml-0.5">门</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 功能按钮区域 -->
      <view class="mb-3 grid grid-cols-4 gap-3">
        <!-- 反向计算 -->
        <view
          @tap="openReverseCalcModal"
          class="bg-brand rounded-xl p-2 active:opacity-90 transition-opacity"
        >
          <view class="flex flex-col items-center justify-center">
            <text class="i-lucide-calculator w-5 h-5 text-white mb-1"></text>
            <text class="text-white text-xs font-medium">反向计算</text>
          </view>
        </view>

        <!-- 保研均分 -->
        <view
          @tap="openGraduateModal"
          class="bg-brand rounded-xl p-2 active:opacity-90 transition-opacity"
        >
          <view class="flex flex-col items-center justify-center">
            <text class="i-lucide-graduation-cap w-5 h-5 text-white mb-1"></text>
            <text class="text-white text-xs font-medium">保研均分</text>
          </view>
        </view>

        <!-- 添加课程 -->
        <view
          @tap="openAddModal"
          :class="[
            'bg-brand rounded-xl p-2 transition-opacity',
            isLocalDataView ? 'active:opacity-90' : 'opacity-45'
          ]"
        >
          <view class="flex flex-col items-center justify-center">
            <text class="i-lucide-plus w-5 h-5 text-white mb-1"></text>
            <text class="text-white text-xs font-medium">添加课程</text>
          </view>
        </view>

        <!-- 备份恢复 -->
        <view
          @tap="openBackupModal"
          class="bg-brand rounded-xl p-2 active:opacity-90 transition-opacity"
        >
          <view class="flex flex-col items-center justify-center">
            <text class="i-lucide-database w-5 h-5 text-white mb-1"></text>
            <text class="text-white text-xs font-medium">备份恢复</text>
          </view>
        </view>
      </view>

      <!-- 预览云端存档提示条 -->
      <view
        v-if="!isLocalDataView"
        class="mb-3 bg-surface-muted rounded-xl px-4 py-2.5 flex items-center justify-between gap-2"
      >
        <view class="flex items-center min-w-0 flex-1">
          <text class="i-lucide-eye text-brand w-4 h-4 mr-2 shrink-0"></text>
          <view class="min-w-0">
            <text class="text-fg text-sm font-medium block truncate">
              正在预览：{{ activeBackupTitle || `云端存档 ${activeBackupId}` }}
            </text>
            <text class="text-fg-subtle text-xs block mt-0.5">只读查看，不影响本地数据</text>
          </view>
        </view>
        <view class="flex items-center gap-1.5 shrink-0">
          <view
            @tap="overwriteBackup(activeBackupId)"
            class="bg-brand text-white text-xs px-2.5 py-1.5 rounded-lg active:opacity-90"
          >
            <text>恢复</text>
          </view>
          <view
            @tap="switchToLocalData"
            class="bg-surface text-fg text-xs px-2.5 py-1.5 rounded-lg border border-line active:bg-surface-muted"
          >
            <text>切回本地</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 课程列表 -->
    <view class="px-4 flex-1 h-[1px] flex flex-col">
      <view v-if="courses.length > 0" class="bg-surface rounded-xl shadow-sm overflow-hidden flex-1 flex flex-col h-full">
        <view class="px-4 py-2.5 border-b border-line shrink-0 flex flex-col gap-2.5">
          <view class="flex items-center justify-between gap-2 min-h-7">
            <view class="min-w-0 flex flex-col justify-center">
              <text class="text-fg font-medium text-base leading-snug block">
                {{ isLocalDataView ? '已添加课程' : '备份预览课程' }}
              </text>
              <text v-if="!isLocalDataView && activeBackupUpdatedAt" class="text-fg-subtle text-xs leading-snug block mt-0.5">
                更新时间：{{ activeBackupUpdatedAt }}
              </text>
            </view>
            <view class="flex items-center gap-1.5 shrink-0">
              <view
                @tap="toggleSelectAllVisible"
                class="h-7 px-1.5 rounded flex items-center justify-center active:bg-surface-muted"
              >
                <text class="text-brand text-xs leading-none">{{ isAllVisibleSelected ? '全不选' : '全选' }}</text>
              </view>
              <view
                @tap="cycleSortMode"
                :class="[
                  'h-7 px-2 rounded flex items-center justify-center gap-1 active:opacity-80',
                  sortModeKey === 'default' ? 'bg-surface-muted text-fg-muted' : 'bg-brand-soft text-brand'
                ]"
              >
                <text class="w-3.5 h-3.5 shrink-0" :class="sortModeIcon"></text>
                <text class="text-xs leading-none">{{ sortModeLabel }}</text>
              </view>
              <view
                v-if="isLocalDataView"
                @tap="clearAllCourses"
                class="h-7 px-1.5 rounded flex items-center justify-center active:bg-surface-muted"
              >
                <text class="text-danger text-xs leading-none">清空</text>
              </view>
            </view>
          </view>

          <!-- 按学期分组筛选条（存在分组时显示） -->
          <scroll-view
            v-if="availableTerms.length > 0"
            :scroll-x="true"
            class="w-full whitespace-nowrap"
          >
            <view class="inline-flex items-center gap-2 py-0.5">
              <view
                @tap="selectedTermFilter = ''"
                :class="[
                  'px-2.5 py-1 rounded-full text-xs transition-colors',
                  selectedTermFilter === ''
                    ? 'bg-brand text-white font-medium'
                    : 'bg-surface-muted text-fg-muted'
                ]"
              >
                全部 ({{ courses.length }})
              </view>
              <view
                v-for="term in availableTerms"
                :key="term"
                @tap="selectedTermFilter = term"
                :class="[
                  'px-2.5 py-1 rounded-full text-xs transition-colors',
                  selectedTermFilter === term
                    ? 'bg-brand text-white font-medium'
                    : 'bg-surface-muted text-fg-muted'
                ]"
              >
                {{ term === UNGROUPED_TERM ? '未分组' : term }}
              </view>
            </view>
          </scroll-view>
        </view>

        <scroll-view :scroll-y="true" class="flex-1 h-[0px]">
          <view class="divide-y divide-line">
            <view
              v-for="entry in visibleCourseEntries"
              :key="`${entry.course.courseName}-${entry.index}`"
              class="px-4 py-3 flex items-center"
            >
              <!-- 左侧勾选框 -->
              <view class="mr-3 shrink-0" @tap.stop="toggleCourseSelection(entry.index)">
                <view
                  class="w-5 h-5 rounded border-2 flex items-center justify-center transition-colors"
                  :class="entry.course.selected
                    ? 'bg-brand border-brand'
                    : 'bg-surface border-line'"
                >
                  <text
                    v-if="entry.course.selected"
                    class="i-lucide-check text-white text-xs"
                  ></text>
                </view>
              </view>

              <!-- 课程信息 -->
              <view class="flex-1 min-w-0" @tap="toggleCourseSelection(entry.index)">
                <view class="flex items-center gap-1.5 mb-1">
                  <text
                    class="font-medium text-base leading-snug truncate"
                    :class="Number(entry.course.score) < 60 ? 'text-danger' : 'text-fg'"
                  >
                    {{ entry.course.courseName }}
                  </text>
                  <text
                    v-if="entry.course.term"
                    class="shrink-0 text-xs px-2 py-0.5 rounded bg-surface-muted text-fg-muted"
                  >
                    {{ entry.course.term }}
                  </text>
                </view>
                <view class="flex items-center space-x-4 text-xs text-fg-muted tabular-nums">
                  <text>学分: {{ entry.course.credits }}</text>
                  <text :class="Number(entry.course.score) < 60 ? 'text-danger font-medium' : ''">
                    成绩: {{ entry.course.score }}{{ Number(entry.course.score) < 60 ? ' (挂科)' : '' }}
                  </text>
                </view>
              </view>

              <!-- 右侧操作按钮 -->
              <view class="flex items-center shrink-0">
                <view
                  @tap.stop="editCourse(entry.index)"
                  :class="[
                    'ml-3 p-2 rounded',
                    isLocalDataView ? 'active:bg-surface-muted' : 'opacity-40'
                  ]"
                >
                  <text class="i-lucide-edit text-brand w-5 h-5"></text>
                </view>
                <view
                  @tap.stop="removeCourse(entry.index)"
                  :class="[
                    'ml-2 p-2 rounded',
                    isLocalDataView ? 'active:bg-surface-muted' : 'opacity-40'
                  ]"
                >
                  <text class="i-lucide-trash-2 text-danger w-5 h-5"></text>
                </view>
              </view>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 空状态 -->
      <view v-else class="bg-surface rounded-xl shadow-sm p-8">
        <view class="text-center">
          <text class="i-lucide-book-open w-12 h-12 text-fg-subtle block mx-auto mb-3"></text>
          <text class="text-fg-muted text-sm block">暂无课程数据</text>
          <text class="text-fg-subtle text-xs mt-1 block">
            {{ isLocalDataView ? '请在上方添加课程，或从课表批量导入' : '当前备份中没有可恢复的课程' }}
          </text>
          <view
            v-if="isLocalDataView"
            @tap="openScheduleImportModal"
            class="mt-4 inline-flex items-center px-4 py-2 rounded-lg bg-brand-soft text-brand text-xs font-medium active:opacity-80"
          >
            <text class="i-lucide-calendar-plus w-3.5 h-3.5 mr-1.5"></text>
            <text>从我的课表导入</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部提示（适配全面屏底部安全区） -->
    <view class="px-4 pt-3 shrink-0" style="padding-bottom: calc(16px + env(safe-area-inset-bottom));">
      <text class="text-fg-subtle text-xs text-center block">
        默认仅保存在本地，点击“备份恢复”后才会上传到服务器
      </text>
    </view>

    <!-- 添加课程弹窗 -->
    <AppModal v-if="showAddModal" title="添加课程" @close="closeAddModal">
      <scroll-view :scroll-y="true" style="max-height: 60vh;">
        <view class="px-4 pt-3 pb-2 space-y-3">
          <!-- 从课表快速导入入口 -->
          <view
            @tap="openScheduleImportFromAdd"
            class="flex items-center justify-between bg-brand-soft rounded-lg px-3 py-2 active:opacity-80"
          >
            <view class="flex items-center">
              <text class="i-lucide-calendar-plus w-4 h-4 text-brand mr-2"></text>
              <text class="text-brand text-xs font-medium">从我的课表批量导入</text>
            </view>
            <text class="i-lucide-chevron-right w-4 h-4 text-brand"></text>
          </view>

          <!-- 课程名称（必填） -->
          <view>
            <text class="text-fg text-sm mb-1.5 block">课程名称</text>
            <view class="flex items-center bg-surface-muted rounded-lg px-3 py-2 h-10">
              <input
                v-model="currentCourse.courseName"
                placeholder="请输入课程名称"
                class="flex-1 bg-transparent text-sm outline-none h-full"
              />
            </view>
          </view>

          <!-- 学分和成绩 -->
          <view class="grid grid-cols-2 gap-3">
            <view>
              <text class="text-fg text-sm mb-1.5 block">学分</text>
              <view class="flex items-center bg-surface-muted rounded-lg px-3 py-2 h-10">
                <input
                  v-model="currentCourse.credits"
                  type="digit"
                  placeholder="请输入学分"
                  class="flex-1 bg-transparent text-sm outline-none h-full"
                />
              </view>
            </view>
            <view>
              <text class="text-fg text-sm mb-1.5 block">成绩</text>
              <view class="flex items-center bg-surface-muted rounded-lg px-3 py-2 h-10">
                <input
                  v-model="currentCourse.score"
                  type="digit"
                  placeholder="请输入成绩"
                  class="flex-1 bg-transparent text-sm outline-none h-full"
                />
              </view>
            </view>
          </view>

          <!-- 学期分组（选填） -->
          <view class="pb-1">
            <view class="flex items-center justify-between mb-1.5">
              <text class="text-fg text-sm">学期分组</text>
              <text class="text-fg-subtle text-xs">选填</text>
            </view>
            <scroll-view :scroll-x="true" class="w-full whitespace-nowrap">
              <view class="inline-flex items-center gap-1.5 pb-0.5">
                <view
                  @tap="currentCourse.term = ''"
                  :class="[
                    'px-2.5 py-1 rounded-full text-xs',
                    currentCourse.term === ''
                      ? 'bg-brand text-white font-medium'
                      : 'bg-surface-muted text-fg-muted'
                  ]"
                >
                  不分组
                </view>
                <view
                  v-for="term in termPresetOptions"
                  :key="term"
                  @tap="currentCourse.term = term"
                  :class="[
                    'px-2.5 py-1 rounded-full text-xs',
                    currentCourse.term === term
                      ? 'bg-brand text-white font-medium'
                      : 'bg-surface-muted text-fg-muted'
                  ]"
                >
                  {{ term }}
                </view>
              </view>
            </scroll-view>
          </view>
        </view>
      </scroll-view>
      <template #footer>
        <view
          @tap="addCourse(true)"
          :class="[
            'flex-1 text-center py-3 rounded-lg transition-colors',
            canAdd ? 'bg-brand-soft text-brand active:opacity-80' : 'bg-surface-muted text-fg-subtle opacity-50'
          ]"
        >
          <text class="text-sm font-medium">保存并继续</text>
        </view>
        <view
          @tap="addCourse(false)"
          :class="[
            'flex-1 text-center py-3 rounded-lg transition-colors',
            canAdd ? 'bg-brand text-white active:opacity-90' : 'bg-surface-muted text-fg-subtle opacity-50'
          ]"
        >
          <text class="text-sm font-medium">添加</text>
        </view>
      </template>
    </AppModal>

    <!-- 从我的课表导入弹窗 -->
    <AppModal
      v-if="showScheduleImportModal"
      sheet
      title="从我的课表导入"
      :subtitle="importSemester ? `学期：${importSemester}` : '选择学期读取已绑定课表'"
      @close="closeScheduleImportModal"
    >
      <scroll-view :scroll-y="true" style="max-height: 62vh;">
        <view class="px-4 py-3 flex flex-col gap-3">
          <!-- 未登录引导 -->
          <view v-if="!authStore.isLoggedIn" class="py-8 text-center">
            <text class="i-lucide-calendar-plus w-10 h-10 text-brand block mx-auto mb-2.5"></text>
            <text class="text-fg text-sm font-medium block">登录后可读取我的课表</text>
            <text class="text-fg-subtle text-xs mt-1 block">自动提取去重课程名，填学分和成绩即可批量导入</text>
            <view
              @tap="goToLogin"
              class="mt-4 inline-flex items-center px-5 py-2 rounded-lg bg-brand text-white text-xs font-medium active:opacity-90"
            >
              <text class="i-lucide-log-in w-3.5 h-3.5 mr-1.5"></text>
              <text>立即登录</text>
            </view>
          </view>

          <!-- 未绑定班级引导 -->
          <view v-else-if="!authStore.userClass && !scheduleImportLoading" class="py-8 text-center">
            <text class="i-lucide-book-open w-10 h-10 text-fg-subtle block mx-auto mb-2.5"></text>
            <text class="text-fg text-sm font-medium block">暂未绑定班级</text>
            <text class="text-fg-subtle text-xs mt-1 block">先绑定班级后即可一键导入该班各学期课表</text>
            <view
              @tap="goToBindClass"
              class="mt-4 inline-flex items-center px-5 py-2 rounded-lg bg-brand text-white text-xs font-medium active:opacity-90"
            >
              <text>去绑定班级</text>
            </view>
          </view>

          <template v-else>
            <!-- 学期切换条 -->
            <scroll-view
              v-if="importSemesterOptions.length > 0"
              :scroll-x="true"
              class="w-full whitespace-nowrap"
            >
              <view class="inline-flex items-center gap-1.5 pb-0.5">
                <view
                  v-for="sem in importSemesterOptions"
                  :key="sem"
                  @tap="selectImportSemester(sem)"
                  :class="[
                    'px-2.5 py-1 rounded-full text-xs transition-colors',
                    importSemester === sem
                      ? 'bg-brand text-white font-medium'
                      : 'bg-surface-muted text-fg-muted active:bg-line'
                  ]"
                >
                  {{ sem }}
                </view>
              </view>
            </scroll-view>

            <!-- 加载中 -->
            <view v-if="scheduleImportLoading" class="py-10 text-center">
              <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-2"></view>
              <text class="text-fg-muted text-xs block">正在读取课表课程...</text>
            </view>

            <!-- 加载失败 -->
            <view v-else-if="scheduleImportError" class="py-8 text-center">
              <text class="i-lucide-alert-circle w-8 h-8 text-danger block mx-auto mb-2"></text>
              <text class="text-fg-muted text-xs block mb-3">{{ scheduleImportError }}</text>
              <view
                @tap="loadScheduleCoursesForSemester(importSemester)"
                class="inline-block px-4 py-1.5 rounded-lg bg-brand text-white text-xs font-medium active:opacity-90"
              >
                重新加载
              </view>
            </view>

            <!-- 该学期无课表 -->
            <view v-else-if="scheduleImportItems.length === 0" class="py-8 text-center">
              <text class="i-lucide-book-open w-10 h-10 text-fg-subtle block mx-auto mb-2"></text>
              <text class="text-fg-muted text-sm block">该学期暂无课表课程</text>
              <text class="text-fg-subtle text-xs mt-1 block">可切换上方其他学期查看</text>
            </view>

            <!-- 可导入课程列表 -->
            <view v-else class="flex flex-col gap-2.5">
              <view class="flex items-center justify-between gap-2">
                <text class="text-fg-subtle text-xs">
                  共 {{ scheduleImportItems.length }} 门课，点选要导入的课程填写学分和成绩
                </text>
                <view
                  @tap="toggleSelectAllImport"
                  class="shrink-0 px-2 py-0.5 rounded active:bg-surface-muted"
                >
                  <text class="text-brand text-xs">{{ isAllImportSelected ? '全不选' : '全选' }}</text>
                </view>
              </view>
              <view
                v-for="item in scheduleImportItems"
                :key="item.courseName"
                class="rounded-xl border p-3 transition-colors"
                :class="item.selected ? 'border-brand bg-page' : 'border-line bg-page opacity-70'"
              >
                <view class="flex items-center justify-between gap-2" @tap="item.selected = !item.selected">
                  <view class="flex items-center min-w-0 flex-1">
                    <view
                      class="w-5 h-5 rounded border-2 mr-2.5 flex items-center justify-center shrink-0"
                      :class="item.selected ? 'bg-brand border-brand' : 'bg-surface border-line'"
                    >
                      <text v-if="item.selected" class="i-lucide-check text-white text-xs"></text>
                    </view>
                    <view class="min-w-0 flex-1">
                      <text class="text-fg text-sm font-medium block truncate">{{ item.courseName }}</text>
                      <text v-if="item.teacher" class="text-fg-subtle text-xs block truncate">{{ item.teacher }}</text>
                    </view>
                  </view>
                  <text
                    v-if="item.exists"
                    class="shrink-0 text-xs px-2 py-0.5 rounded bg-surface-muted text-fg-subtle"
                  >
                    已添加
                  </text>
                </view>

                <view v-if="item.selected" class="grid grid-cols-2 gap-2 mt-2.5">
                  <view class="flex items-center bg-surface rounded-lg px-2.5 h-10 border border-line">
                    <text class="text-fg-subtle text-xs mr-1.5 shrink-0">学分</text>
                    <input
                      v-model="item.credits"
                      type="digit"
                      placeholder="如 3"
                      class="flex-1 bg-transparent text-sm outline-none h-full"
                    />
                  </view>
                  <view class="flex items-center bg-surface rounded-lg px-2.5 h-10 border border-line">
                    <text class="text-fg-subtle text-xs mr-1.5 shrink-0">成绩</text>
                    <input
                      v-model="item.score"
                      type="digit"
                      placeholder="0-100"
                      class="flex-1 bg-transparent text-sm outline-none h-full"
                    />
                  </view>
                </view>
              </view>
            </view>
          </template>
        </view>
      </scroll-view>
      <template v-if="scheduleImportItems.length > 0 && !scheduleImportLoading" #footer>
        <view
          @tap="closeScheduleImportModal"
          class="flex-1 bg-surface-muted text-fg-muted text-center py-3 rounded-lg active:bg-line"
        >
          <text class="text-sm">取消</text>
        </view>
        <view
          @tap="confirmScheduleImport"
          :class="[
            'flex-1 text-center py-3 rounded-lg transition-colors',
            selectedImportCount > 0 ? 'bg-brand text-white active:opacity-90' : 'bg-surface-muted text-fg-subtle opacity-50'
          ]"
        >
          <text class="text-sm font-medium">导入已选 ({{ selectedImportCount }})</text>
        </view>
      </template>
    </AppModal>

    <!-- 反向计算弹窗 -->
    <AppModal
      v-if="showReverseCalcModal"
      title="反向计算"
      subtitle="输入目标绩点和剩余学分，计算所需平均分"
      @close="closeReverseCalcModal"
    >
      <scroll-view :scroll-y="true" style="max-height: 60vh;">
        <view class="px-4 pt-4">
          <!-- 目标绩点 -->
          <view class="mb-3">
            <text class="text-fg text-sm mb-2 block">目标绩点（百分制）</text>
            <view class="flex items-center bg-surface-muted rounded-lg px-3 py-2 h-10">
              <input
                v-model="reverseCalc.targetGPA"
                type="digit"
                placeholder="例如：85"
                class="flex-1 bg-transparent text-sm outline-none h-full"
              />
            </view>
          </view>

          <!-- 剩余学分 -->
          <view class="mb-4">
            <text class="text-fg text-sm mb-2 block">剩余学分</text>
            <view class="flex items-center bg-surface-muted rounded-lg px-3 py-2 h-10">
              <input
                v-model="reverseCalc.remainingCredits"
                type="digit"
                placeholder="例如：20"
                class="flex-1 bg-transparent text-sm outline-none h-full"
              />
            </view>
          </view>

          <!-- 计算结果（适配浅色/暗黑模式） -->
          <view v-if="reverseCalcResult" class="bg-brand-soft rounded-lg p-4 mb-4">
            <view class="text-center">
              <text class="text-fg-muted text-xs block mb-1">所需平均分</text>
              <text class="text-3xl font-bold text-brand tabular-nums block">{{ reverseCalcResult.requiredScore }}</text>
              <text class="text-fg-muted text-xs mt-2 block">各科平均需要达到此分数以上</text>
            </view>
          </view>
        </view>
      </scroll-view>
      <template #footer>
        <view
          @tap="closeReverseCalcModal"
          class="flex-1 bg-surface-muted text-fg-muted text-center py-3 rounded-lg active:bg-line transition-colors"
        >
          <text class="text-sm">关闭</text>
        </view>
        <view
          @tap="calculateReverse"
          :class="[
            'flex-1 text-center py-3 rounded-lg transition-colors',
            canReverseCalc ? 'bg-brand text-white active:opacity-90' : 'bg-surface-muted text-fg-subtle opacity-50'
          ]"
        >
          <text class="text-sm">计算</text>
        </view>
      </template>
    </AppModal>

    <!-- 保研均分查询弹窗 -->
    <AppModal
      v-if="showGraduateModal"
      title="保研均分查询"
      :subtitle="`${graduateYear} 届各专业平均绩点与平均加分`"
      @close="closeGraduateModal"
    >
      <view class="p-4 min-h-0 flex flex-col gap-3">
        <!-- 专业搜索 -->
        <view class="flex items-center gap-2 bg-surface-muted rounded-lg px-3 h-10 shrink-0">
          <text class="i-lucide-search text-fg-subtle w-4 h-4 shrink-0"></text>
          <input
            v-model="graduateSearchKeyword"
            placeholder="搜索专业名称"
            class="flex-1 bg-transparent text-sm outline-none h-full"
          />
          <view
            v-if="graduateSearchKeyword"
            @tap="graduateSearchKeyword = ''"
            class="p-1 active:opacity-60"
          >
            <text class="i-lucide-x text-fg-subtle w-4 h-4"></text>
          </view>
        </view>

        <!-- 我的当前百分制均分对照条 -->
        <view
          v-if="totalSelectedCredits > 0"
          class="bg-brand-soft rounded-lg px-3 py-1.5 flex items-center justify-between text-xs shrink-0"
        >
          <text class="text-brand">我的当前均分</text>
          <text class="text-brand font-semibold tabular-nums">
            {{ gpaResults.percentage.toFixed(2) }}
          </text>
        </view>

        <!-- Loading 态 -->
        <view v-if="isGraduateLoading" class="py-12 text-center">
          <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-2"></view>
          <text class="text-fg-muted text-xs block">正在加载保研专业数据...</text>
        </view>

        <!-- 失败重试态 -->
        <view v-else-if="graduateLoadError" class="py-10 text-center">
          <text class="i-lucide-alert-circle w-8 h-8 text-danger block mx-auto mb-2"></text>
          <text class="text-fg-muted text-xs block mb-3">加载失败，请检查网络后重试</text>
          <view
            @tap="loadGraduateData(true)"
            class="inline-block px-4 py-1.5 rounded-lg bg-brand text-white text-xs font-medium active:opacity-90"
          >
            重新加载
          </view>
        </view>

        <!-- 无匹配空态 -->
        <view v-else-if="filteredGraduateMajorData.length === 0" class="py-10 text-center">
          <text class="text-fg-muted text-xs block">
            {{ graduateSearchKeyword ? `未找到包含「${graduateSearchKeyword}」的专业` : '暂无保研专业数据' }}
          </text>
        </view>

        <!-- 表头与数据放在同一个滚动容器里，滚动条占位不会造成列错位 -->
        <scroll-view v-else :scroll-y="true" :using-sticky="true" class="min-h-0" style="max-height: 300px;">
          <view class="sticky top-0 z-10 bg-surface grid grid-cols-[2fr_1fr_1fr] gap-2 pb-2 border-b border-line">
            <text class="text-fg-muted text-xs font-medium">专业</text>
            <text class="text-fg-muted text-xs font-medium text-center">平均绩点</text>
            <text class="text-fg-muted text-xs font-medium text-center">平均附加</text>
          </view>
          <view>
            <view
              v-for="(major, index) in filteredGraduateMajorData"
              :key="`${major.name}-${index}`"
              class="grid grid-cols-[2fr_1fr_1fr] gap-2 py-2 border-b border-line"
            >
              <text class="text-fg text-xs leading-tight">{{ major.name }}</text>
              <text class="text-brand text-xs font-medium text-center tabular-nums">{{ major.gpa }}</text>
              <text class="text-fg-muted text-xs text-center tabular-nums">{{ major.bonus }}</text>
            </view>
          </view>
        </scroll-view>
      </view>
    </AppModal>

    <!-- 备份恢复弹窗 -->
    <AppModal v-if="showBackupModal" sheet title="备份恢复" subtitle="云端存档，换设备也能接着算" @close="closeBackupModal">
      <template #default>
        <scroll-view :scroll-y="true" style="max-height: 66vh;">
          <view class="px-5 py-4">
            <!-- 未登录引导 -->
            <view v-if="!authStore.isLoggedIn" class="bg-page rounded-xl px-5 py-8 text-center">
              <text class="i-lucide-cloud-upload w-10 h-10 text-brand block mx-auto mb-3"></text>
              <text class="text-fg text-sm font-medium block">登录后启用云端备份</text>
              <text class="text-fg-subtle text-xs block mt-1.5 leading-relaxed">
                本地算绩点无需登录；登录后最多可保存 {{ BACKUP_LIMIT }} 份云端存档
              </text>
              <view
                @tap="goToLogin"
                class="mt-5 inline-flex items-center px-6 py-2.5 rounded-lg bg-brand text-white text-sm font-medium active:opacity-90"
              >
                <text class="i-lucide-log-in w-4 h-4 mr-1.5"></text>
                <text>立即登录</text>
              </view>
            </view>

            <template v-else>
              <!-- 当前数据来源 -->
              <view class="rounded-xl bg-page px-4 py-3">
                <view class="flex items-center justify-between">
                  <view class="flex items-center min-w-0 pr-3">
                    <text
                      class="w-4 h-4 mr-2 shrink-0"
                      :class="isLocalDataView ? 'i-lucide-smartphone text-fg-muted' : 'i-lucide-eye text-brand'"
                    ></text>
                    <view class="min-w-0">
                      <text class="text-fg text-sm font-medium block truncate">
                        {{ isLocalDataView ? '当前使用本地数据' : `正在预览：${activeBackupTitle || `云端存档 ${activeBackupId}`}` }}
                      </text>
                      <text class="text-fg-subtle text-xs block mt-0.5">
                        本地 {{ localSummary.count }} 门课程 · {{ localSummary.credits.toFixed(1) }} 学分
                      </text>
                    </view>
                  </view>
                  <view
                    v-if="!isLocalDataView"
                    @tap.stop="switchToLocalData"
                    class="shrink-0 px-3 py-1.5 rounded-lg border border-line active:bg-surface-muted"
                  >
                    <text class="text-fg text-xs">切回本地</text>
                  </view>
                </view>

                <!-- 自定义存档名 -->
                <view class="mt-3">
                  <view class="flex items-center bg-surface rounded-lg px-3 h-10 border border-line">
                    <input
                      v-model="customBackupTitle"
                      :placeholder="defaultBackupTitlePlaceholder"
                      class="flex-1 bg-transparent text-sm outline-none h-full"
                    />
                    <view
                      v-if="customBackupTitle"
                      @tap="customBackupTitle = ''"
                      class="p-1 active:opacity-60"
                    >
                      <text class="i-lucide-x w-4 h-4 text-fg-subtle"></text>
                    </view>
                  </view>
                </view>

                <view
                  @tap="uploadCurrentLocalBackup"
                  class="mt-2.5 rounded-lg py-2.5 flex items-center justify-center"
                  :class="canUploadLocalBackup ? 'bg-brand active:opacity-90' : 'bg-surface-muted'"
                >
                  <text
                    class="i-lucide-cloud-upload w-4 h-4 mr-1.5"
                    :class="canUploadLocalBackup ? 'text-white' : 'text-fg-subtle'"
                  ></text>
                  <text
                    class="text-sm font-medium"
                    :class="canUploadLocalBackup ? 'text-white' : 'text-fg-subtle'"
                  >
                    {{
                      isBackupSubmitting
                        ? '上传中...'
                        : isBackupLimitReached
                          ? `已达 ${BACKUP_LIMIT} 份上限，请先删除旧存档`
                          : '把本地数据备份到云端'
                    }}
                  </text>
                </view>
                <text
                  v-if="!isLocalDataView"
                  class="text-fg-subtle text-xs block mt-2 text-center"
                >备份始终取本地数据，预览中的存档不会上传</text>
              </view>

              <!-- 云端存档列表 -->
              <view class="flex items-center justify-between mt-4 mb-2.5">
                <view class="flex items-center">
                  <text class="text-fg text-sm font-medium">云端存档</text>
                  <text class="text-fg-subtle text-xs ml-2">{{ displayedBackupList.length }} / {{ BACKUP_LIMIT }}</text>
                </view>
                <view
                  @tap="loadBackupList"
                  class="px-2 py-1 -mr-1 rounded-lg active:bg-brand-soft"
                >
                  <text class="text-brand text-xs">{{ isBackupLoading ? '加载中' : '刷新' }}</text>
                </view>
              </view>

              <view v-if="displayedBackupCards.length > 0" class="space-y-2.5">
                <view
                  v-for="backup in displayedBackupCards"
                  :key="backup.id"
                  class="rounded-xl border overflow-hidden"
                  :class="isActiveBackup(backup.id) ? 'border-brand bg-surface-muted' : 'border-line bg-page'"
                >
                  <!-- 信息行：点标题区域直接预览 -->
                  <view class="px-3.5 pt-3 flex items-start">
                    <view class="flex-1 min-w-0" @tap="previewBackup(backup.id)">
                      <view class="flex items-center">
                        <text class="text-fg text-sm font-semibold truncate">
                          {{ backup.title || `云端存档 ${backup.id}` }}
                        </text>
                        <text
                          v-if="isActiveBackup(backup.id)"
                          class="ml-2 shrink-0 text-brand text-xs bg-brand-soft rounded-full px-2 py-0.5"
                        >查看中</text>
                      </view>
                      <text class="text-fg-subtle text-xs block mt-1">
                        {{ backup.summary.count }} 门课程 · {{ backup.summary.credits.toFixed(1) }} 学分 · {{ formatBackupTime(backup.updated_at || backup.created_at) }}
                      </text>
                    </view>
                    <view
                      class="shrink-0 ml-2 p-1.5 -mt-0.5 active:opacity-60"
                      @tap.stop="deleteBackupItem(backup.id)"
                    >
                      <text class="i-lucide-trash-2 text-fg-subtle w-4 h-4"></text>
                    </view>
                  </view>
                  <!-- 操作行：预览为次要，恢复为主操作 -->
                  <view class="px-3.5 py-3 flex items-center gap-2">
                    <view
                      class="flex-1 py-2 rounded-lg bg-surface-muted text-center active:opacity-80"
                      @tap="previewBackup(backup.id)"
                    >
                      <text class="text-fg text-xs font-medium">{{ isActiveBackup(backup.id) ? '继续预览' : '预览' }}</text>
                    </view>
                    <view
                      class="flex-1 py-2 rounded-lg bg-brand text-center active:opacity-90"
                      @tap="overwriteBackup(backup.id)"
                    >
                      <text class="text-white text-xs font-medium">恢复到本地</text>
                    </view>
                  </view>
                </view>
              </view>

              <!-- 加载中 -->
              <view v-else-if="isBackupLoading" class="bg-page rounded-xl px-4 py-8 text-center">
                <text class="text-fg-subtle text-sm">正在加载云端存档...</text>
              </view>

              <!-- 空状态 -->
              <view v-else class="bg-page rounded-xl px-4 py-8 text-center">
                <text class="text-fg-muted text-sm block">
                  {{ isBackupListLoadFailed ? '备份加载失败' : '暂无云端存档' }}
                </text>
                <text class="text-fg-subtle text-xs block mt-1">
                  {{ isBackupListLoadFailed ? '点击右上角刷新重试' : '点上方按钮把本地数据存到云端' }}
                </text>
              </view>
            </template>
          </view>
        </scroll-view>
      </template>
      <template v-if="authStore.isLoggedIn" #footer>
        <text class="flex-1 text-fg-subtle text-xs text-center block leading-relaxed">
          预览只查看不改动本地数据；恢复会用存档覆盖本地数据
        </text>
      </template>
    </AppModal>

    <!-- 编辑弹窗 -->
    <AppModal v-if="showEditModal" title="编辑课程" @close="closeEditModal">
      <scroll-view :scroll-y="true" style="max-height: 60vh;">
        <view class="px-4 pt-4 space-y-3">
          <!-- 课程名称 -->
          <view>
            <text class="text-fg text-sm mb-1.5 block">课程名称</text>
            <view class="flex items-center bg-surface-muted rounded-lg px-3 py-2 h-10">
              <input
                v-model="editCourseData.courseName"
                placeholder="请输入课程名称"
                class="flex-1 bg-transparent text-sm outline-none h-full"
              />
            </view>
          </view>

          <!-- 学分和成绩 -->
          <view class="grid grid-cols-2 gap-3">
            <view>
              <text class="text-fg text-sm mb-1.5 block">学分</text>
              <view class="flex items-center bg-surface-muted rounded-lg px-3 py-2 h-10">
                <input
                  v-model="editCourseData.credits"
                  type="digit"
                  placeholder="请输入学分"
                  class="flex-1 bg-transparent text-sm outline-none h-full"
                />
              </view>
            </view>
            <view>
              <text class="text-fg text-sm mb-1.5 block">成绩</text>
              <view class="flex items-center bg-surface-muted rounded-lg px-3 py-2 h-10">
                <input
                  v-model="editCourseData.score"
                  type="digit"
                  placeholder="请输入成绩"
                  class="flex-1 bg-transparent text-sm outline-none h-full"
                />
              </view>
            </view>
          </view>

          <!-- 学期分组 -->
          <view class="pb-2">
            <view class="flex items-center justify-between mb-1.5">
              <text class="text-fg text-sm">学期分组</text>
              <text class="text-fg-subtle text-xs">选填</text>
            </view>
            <scroll-view :scroll-x="true" class="w-full whitespace-nowrap">
              <view class="inline-flex items-center gap-1.5 pb-0.5">
                <view
                  @tap="editCourseData.term = ''"
                  :class="[
                    'px-2.5 py-1 rounded-full text-xs',
                    editCourseData.term === ''
                      ? 'bg-brand text-white font-medium'
                      : 'bg-surface-muted text-fg-muted'
                  ]"
                >
                  不分组
                </view>
                <view
                  v-for="term in termPresetOptions"
                  :key="term"
                  @tap="editCourseData.term = term"
                  :class="[
                    'px-2.5 py-1 rounded-full text-xs',
                    editCourseData.term === term
                      ? 'bg-brand text-white font-medium'
                      : 'bg-surface-muted text-fg-muted'
                  ]"
                >
                  {{ term }}
                </view>
              </view>
            </scroll-view>
          </view>
        </view>
      </scroll-view>
      <template #footer>
        <view
          @tap="closeEditModal"
          class="flex-1 bg-surface-muted text-fg-muted text-center py-3 rounded-lg active:bg-line transition-colors"
        >
          <text class="text-sm">取消</text>
        </view>
        <view
          @tap="saveEditCourse"
          :class="[
            'flex-1 text-center py-3 rounded-lg transition-colors',
            canSaveEdit ? 'bg-brand text-white active:opacity-90' : 'bg-surface-muted text-fg-subtle opacity-50'
          ]"
        >
          <text class="text-sm font-medium">保存</text>
        </view>
      </template>
    </AppModal>
  </view>
</template>

<script setup>
import AppModal from '../../components/AppModal.vue'
import { useThemePage } from '../../composables/useThemePage'
import { useAuthStore } from '../../stores/auth'
import { useScheduleStore } from '../../stores/schedule'
import { ref, computed, onMounted } from 'vue'
import Taro from '@tarojs/taro'
import { showNativeModal } from '../../utils/modal'
import { configAPI, courseTableAPI, gpaAPI } from '../../api'
import { BIZ_STATUS_CODES } from '../../utils/constants'
import { courseTableCache } from '../../utils/courseTableCache'

const themeStore = useThemePage()
const authStore = useAuthStore()
const scheduleStore = useScheduleStore()

const STORAGE_KEY = 'gpa_calculator_courses'
const BACKUP_LIMIT = 6
const UNGROUPED_TERM = '__ungrouped__'

const TERM_PRESETS = [
  '大一上', '大一下',
  '大二上', '大二下',
  '大三上', '大三下',
  '大四上', '大四下'
]

const SORT_MODES = [
  { key: 'default', label: '排序', icon: 'i-lucide-arrow-up-down' },
  { key: 'scoreDesc', label: '成绩', icon: 'i-lucide-arrow-down' },
  { key: 'scoreAsc', label: '成绩', icon: 'i-lucide-arrow-up' },
  { key: 'creditsDesc', label: '学分', icon: 'i-lucide-arrow-down' }
]

let cachedGraduateConfig = null
let scheduleImportSeq = 0

const parseNumericInput = (val) => {
  if (val === '' || val === null || val === undefined) return NaN
  const str = String(val).trim()
  if (!str) return NaN
  const num = Number(str)
  return Number.isFinite(num) ? num : NaN
}

const normalizeCourse = (course = {}) => {
  const credits = parseNumericInput(course.credits)
  const score = parseNumericInput(course.score)

  return {
    courseName: String(course.courseName ?? course.name ?? '').trim(),
    credits: Number.isFinite(credits) ? credits : '',
    score: Number.isFinite(score) ? score : '',
    term: String(course.term ?? '').trim(),
    selected: course.selected !== undefined ? Boolean(course.selected) : true
  }
}

const cloneCourseList = (list = []) => {
  if (!Array.isArray(list)) {
    return []
  }

  return list.map(item => normalizeCourse(item))
}

const extractCoursesFromBackupData = (data) => {
  if (Array.isArray(data)) {
    return cloneCourseList(data)
  }

  if (!data || typeof data !== 'object') {
    return []
  }

  if (Array.isArray(data.courses)) {
    return cloneCourseList(data.courses)
  }

  if (Array.isArray(data.list)) {
    return cloneCourseList(data.list)
  }

  if (Array.isArray(data.data)) {
    return cloneCourseList(data.data)
  }

  if (data.data && Array.isArray(data.data.courses)) {
    return cloneCourseList(data.data.courses)
  }

  return []
}

// 正确解析课表数据结构：course_data 每个时间格是 Course[] 数组（兼容单对象）
const extractCoursesFromScheduleData = (courseData = {}) => {
  const seen = new Set()
  const list = []

  Object.values(courseData || {}).forEach((cell) => {
    const items = Array.isArray(cell) ? cell : (cell ? [cell] : [])
    items.forEach((item) => {
      const name = String(item?.course || '').trim()
      if (!name || seen.has(name)) return
      seen.add(name)
      list.push({
        courseName: name,
        teacher: String(item?.teacher || '').trim()
      })
    })
  })

  return list
}

const formatBackupTime = (value) => {
  if (!value) {
    return '--'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  const pad = num => String(num).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const currentCourse = ref({
  courseName: '',
  credits: '',
  score: '',
  term: ''
})

const courses = ref([])
const localCoursesSnapshot = ref([])

const selectedTermFilter = ref('')
const sortModeIndex = ref(0)

const showEditModal = ref(false)
const editCourseIndex = ref(-1)
const editCourseData = ref({
  courseName: '',
  credits: '',
  score: '',
  term: ''
})

const showAddModal = ref(false)

const showScheduleImportModal = ref(false)
const scheduleImportLoading = ref(false)
const scheduleImportError = ref('')
const importSemester = ref('')
const importSemesterOptions = ref([])
const scheduleImportItems = ref([])

const showReverseCalcModal = ref(false)
const reverseCalc = ref({
  targetGPA: '',
  remainingCredits: ''
})
const reverseCalcResult = ref(null)

const showGraduateModal = ref(false)
const graduateYear = ref(2026)
const graduateMajorData = ref([])
const graduateSearchKeyword = ref('')
const isGraduateLoading = ref(false)
const graduateLoadError = ref(false)

const showBackupModal = ref(false)
const backupList = ref([])
const customBackupTitle = ref('')
const isBackupLoading = ref(false)
const isBackupListLoadFailed = ref(false)
const isBackupSubmitting = ref(false)
const activeDataSource = ref('local')
const activeBackupId = ref(null)
const activeBackupTitle = ref('')
const activeBackupUpdatedAt = ref('')

const isLocalDataView = computed(() => activeDataSource.value === 'local')

const sortModeKey = computed(() => SORT_MODES[sortModeIndex.value]?.key || 'default')
const sortModeLabel = computed(() => SORT_MODES[sortModeIndex.value]?.label || '排序')
const sortModeIcon = computed(() => SORT_MODES[sortModeIndex.value]?.icon || 'i-lucide-arrow-up-down')

// 学期预设选项：合并常用大一~大四 + 已有课程中的自定义/课表学期
const termPresetOptions = computed(() => {
  const extra = new Set()
  if (scheduleStore.semester) extra.add(scheduleStore.semester)
  courses.value.forEach((course) => {
    if (course.term && !TERM_PRESETS.includes(course.term)) {
      extra.add(course.term)
    }
  })
  return [...Array.from(extra), ...TERM_PRESETS]
})

const availableTerms = computed(() => {
  const namedTerms = new Set()
  let hasUngrouped = false
  courses.value.forEach((course) => {
    if (course.term) {
      namedTerms.add(course.term)
    } else {
      hasUngrouped = true
    }
  })
  if (namedTerms.size === 0) return []
  const ordered = Array.from(namedTerms).sort((a, b) => {
    const ia = TERM_PRESETS.indexOf(a)
    const ib = TERM_PRESETS.indexOf(b)
    if (ia !== -1 && ib !== -1) return ia - ib
    if (ia !== -1) return -1
    if (ib !== -1) return 1
    return b.localeCompare(a)
  })
  if (hasUngrouped) ordered.push(UNGROUPED_TERM)
  return ordered
})

const visibleCourseEntries = computed(() => {
  let entries = courses.value.map((course, index) => ({ course, index }))

  if (selectedTermFilter.value) {
    entries = entries.filter(({ course }) => {
      if (selectedTermFilter.value === UNGROUPED_TERM) return !course.term
      return course.term === selectedTermFilter.value
    })
  }

  if (sortModeKey.value === 'scoreDesc') {
    entries = [...entries].sort((a, b) => Number(b.course.score) - Number(a.course.score))
  } else if (sortModeKey.value === 'scoreAsc') {
    entries = [...entries].sort((a, b) => Number(a.course.score) - Number(b.course.score))
  } else if (sortModeKey.value === 'creditsDesc') {
    entries = [...entries].sort((a, b) => Number(b.course.credits) - Number(a.course.credits))
  }

  return entries
})

const isAllVisibleSelected = computed(() => {
  if (visibleCourseEntries.value.length === 0) return false
  return visibleCourseEntries.value.every(({ course }) => course.selected !== false)
})

const displayedBackupList = computed(() => {
  return [...backupList.value]
    .sort((a, b) => new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime())
    .slice(0, BACKUP_LIMIT)
})

const isBackupLimitReached = computed(() => {
  return backupList.value.length >= BACKUP_LIMIT
})

const canUploadLocalBackup = computed(() => {
  return !isBackupSubmitting.value && !isBackupLimitReached.value && localCoursesSnapshot.value.length > 0
})

const summarizeCourses = (courseList = []) => {
  return {
    count: courseList.length,
    credits: courseList.reduce((sum, course) => {
      const credits = parseNumericInput(course.credits)
      return sum + (Number.isFinite(credits) ? credits : 0)
    }, 0)
  }
}

const displayedBackupCards = computed(() => {
  return displayedBackupList.value.map(backup => ({
    ...backup,
    summary: summarizeCourses(extractCoursesFromBackupData(backup.data))
  }))
})

const localSummary = computed(() => summarizeCourses(localCoursesSnapshot.value))

const defaultBackupTitlePlaceholder = computed(() => {
  if (localCoursesSnapshot.value.length === 0) return '自定义存档名（可选）'
  return `留空默认：${buildBackupTitle()}`
})

const isValidCourseForm = (form) => {
  const credits = parseNumericInput(form.credits)
  const score = parseNumericInput(form.score)
  return (
    Boolean(String(form.courseName || '').trim()) &&
    Number.isFinite(credits) &&
    credits > 0 &&
    Number.isFinite(score) &&
    score >= 0 &&
    score <= 100
  )
}

const getCourseFormError = (form) => {
  if (!String(form.courseName || '').trim()) return '请输入课程名称'
  const credits = parseNumericInput(form.credits)
  if (!Number.isFinite(credits) || credits <= 0) return '请输入大于 0 的有效学分'
  const score = parseNumericInput(form.score)
  if (!Number.isFinite(score) || score < 0 || score > 100) return '请输入 0~100 之间的有效成绩'
  return ''
}

const canAdd = computed(() => isValidCourseForm(currentCourse.value))
const canSaveEdit = computed(() => isValidCourseForm(editCourseData.value))

const canReverseCalc = computed(() => {
  const target = parseNumericInput(reverseCalc.value.targetGPA)
  const remaining = parseNumericInput(reverseCalc.value.remainingCredits)
  return (
    Number.isFinite(target) &&
    target > 0 &&
    target <= 100 &&
    Number.isFinite(remaining) &&
    remaining > 0
  )
})

const filteredGraduateMajorData = computed(() => {
  const kw = graduateSearchKeyword.value.trim().toLowerCase()
  if (!kw) return graduateMajorData.value
  return graduateMajorData.value.filter(item =>
    String(item?.name || '').toLowerCase().includes(kw)
  )
})

const selectedImportCount = computed(() => {
  return scheduleImportItems.value.filter(item => item.selected).length
})

const isAllImportSelected = computed(() => {
  return scheduleImportItems.value.length > 0 && selectedImportCount.value === scheduleImportItems.value.length
})

const toggleSelectAllImport = () => {
  const nextSelected = !isAllImportSelected.value
  scheduleImportItems.value.forEach((item) => {
    item.selected = nextSelected
  })
}

const convertToFivePoint = (score) => {
  if (!Number.isFinite(score) || score < 60) return 0
  return Math.max(0, Math.min(5, (score - 50) / 10))
}

const convertToFourPoint = (score) => {
  if (!Number.isFinite(score)) return 0
  if (score >= 90) return 4.0
  if (score >= 85) return 3.7
  if (score >= 82) return 3.3
  if (score >= 78) return 3.0
  if (score >= 75) return 2.7
  if (score >= 72) return 2.3
  if (score >= 68) return 2.0
  if (score >= 64) return 1.5
  if (score >= 60) return 1.0
  return 0
}

const gpaResults = computed(() => {
  const selectedCourses = courses.value.filter(course => course.selected !== false)

  if (selectedCourses.length === 0) {
    return {
      percentage: 0,
      fivePoint: 0,
      fourPoint: 0
    }
  }

  let totalCreditsValue = 0
  let totalScoreWeighted = 0
  let totalFivePointWeighted = 0
  let totalFourPointWeighted = 0

  selectedCourses.forEach(course => {
    const credits = parseNumericInput(course.credits)
    const score = parseNumericInput(course.score)

    if (Number.isFinite(credits) && credits > 0 && Number.isFinite(score) && score >= 0 && score <= 100) {
      totalCreditsValue += credits
      totalScoreWeighted += score * credits
      totalFivePointWeighted += convertToFivePoint(score) * credits
      totalFourPointWeighted += convertToFourPoint(score) * credits
    }
  })

  if (totalCreditsValue === 0) {
    return {
      percentage: 0,
      fivePoint: 0,
      fourPoint: 0
    }
  }

  return {
    percentage: totalScoreWeighted / totalCreditsValue,
    fivePoint: totalFivePointWeighted / totalCreditsValue,
    fourPoint: totalFourPointWeighted / totalCreditsValue
  }
})

const totalCredits = computed(() => {
  return courses.value.reduce((sum, course) => {
    const credits = parseNumericInput(course.credits)
    return sum + (Number.isFinite(credits) ? credits : 0)
  }, 0)
})

const selectedCourseCount = computed(() => {
  return courses.value.filter(course => course.selected !== false).length
})

const totalSelectedCredits = computed(() => {
  return courses.value
    .filter(course => course.selected !== false)
    .reduce((sum, course) => {
      const credits = parseNumericInput(course.credits)
      return sum + (Number.isFinite(credits) ? credits : 0)
    }, 0)
})

const calculatePercentageFromCourses = (courseList = []) => {
  let totalCreditsValue = 0
  let totalScoreWeighted = 0

  courseList.forEach(course => {
    const credits = parseNumericInput(course.credits)
    const score = parseNumericInput(course.score)

    if (Number.isFinite(credits) && credits > 0 && Number.isFinite(score) && score >= 0 && score <= 100) {
      totalCreditsValue += credits
      totalScoreWeighted += score * credits
    }
  })

  if (totalCreditsValue <= 0) {
    return 0
  }

  return totalScoreWeighted / totalCreditsValue
}

const buildBackupTitle = () => {
  const courseList = cloneCourseList(localCoursesSnapshot.value)
  const percentage = calculatePercentageFromCourses(courseList).toFixed(2)
  const courseCount = courseList.length
  const totalCreditsValue = courseList.reduce((sum, course) => {
    const credits = parseNumericInput(course.credits)
    return sum + (Number.isFinite(credits) ? credits : 0)
  }, 0)

  return `${percentage}-${courseCount}门-${totalCreditsValue.toFixed(1)}学分`
}

const buildBackupPayload = () => {
  const title = customBackupTitle.value.trim() || buildBackupTitle()
  return {
    title,
    data: {
      courses: cloneCourseList(localCoursesSnapshot.value),
      exported_at: new Date().toISOString(),
      source: 'weapp'
    }
  }
}

const isActiveBackup = (backupId) => {
  return !isLocalDataView.value && activeBackupId.value === backupId
}

const persistLocalCourseList = (courseList) => {
  const normalizedCourses = cloneCourseList(courseList)
  Taro.setStorageSync(STORAGE_KEY, normalizedCourses)
  localCoursesSnapshot.value = normalizedCourses.map(item => ({ ...item }))
  return normalizedCourses
}

const saveToLocalStorage = () => {
  if (!isLocalDataView.value) {
    return
  }

  try {
    persistLocalCourseList(courses.value)
  } catch (error) {
    console.error('保存数据失败:', error)
  }
}

const loadFromLocalStorage = () => {
  try {
    const saved = Taro.getStorageSync(STORAGE_KEY)
    const normalizedCourses = cloneCourseList(saved)
    localCoursesSnapshot.value = cloneCourseList(normalizedCourses)
    courses.value = cloneCourseList(normalizedCourses)
    activeDataSource.value = 'local'
    activeBackupId.value = null
    activeBackupTitle.value = ''
    activeBackupUpdatedAt.value = ''
  } catch (error) {
    console.error('加载数据失败:', error)
  }
}

const switchToLocalData = () => {
  if (isLocalDataView.value) {
    return
  }

  courses.value = cloneCourseList(localCoursesSnapshot.value)
  activeDataSource.value = 'local'
  activeBackupId.value = null
  activeBackupTitle.value = ''
  activeBackupUpdatedAt.value = ''
  selectedTermFilter.value = ''
  closeBackupModal()

  Taro.showToast({
    title: '已切回本地',
    icon: 'success'
  })
}

const showReadonlyPreviewToast = () => {
  Taro.showToast({
    title: '预览模式不可修改，请先恢复或切回本地',
    icon: 'none',
    duration: 2000
  })
}

const toggleCourseSelection = (index) => {
  if (courses.value[index]) {
    courses.value[index].selected = !courses.value[index].selected
    saveToLocalStorage()
  }
}

const toggleSelectAllVisible = () => {
  const nextSelected = !isAllVisibleSelected.value
  visibleCourseEntries.value.forEach(({ index }) => {
    if (courses.value[index]) {
      courses.value[index].selected = nextSelected
    }
  })
  saveToLocalStorage()
}

const cycleSortMode = () => {
  sortModeIndex.value = (sortModeIndex.value + 1) % SORT_MODES.length
}

const clearAllCourses = () => {
  if (!isLocalDataView.value) {
    showReadonlyPreviewToast()
    return
  }

  showNativeModal({
    title: '清空课程',
    destructive: true,
    content: `确定清空本地全部 ${courses.value.length} 门课程记录吗？`,
    confirmText: '清空',
    success: (res) => {
      if (res.confirm) {
        courses.value = []
        selectedTermFilter.value = ''
        saveToLocalStorage()
        Taro.showToast({
          title: '已清空',
          icon: 'success'
        })
      }
    }
  })
}

const openAddModal = () => {
  if (!isLocalDataView.value) {
    showReadonlyPreviewToast()
    return
  }
  showAddModal.value = true
}

const closeAddModal = () => {
  showAddModal.value = false
  currentCourse.value = {
    courseName: '',
    credits: '',
    score: '',
    term: currentCourse.value.term
  }
}

const addCourse = (keepOpen = false) => {
  if (!isLocalDataView.value) {
    showReadonlyPreviewToast()
    return
  }

  const errMsg = getCourseFormError(currentCourse.value)
  if (errMsg) {
    Taro.showToast({
      title: errMsg,
      icon: 'none'
    })
    return
  }

  courses.value.unshift(normalizeCourse({
    courseName: currentCourse.value.courseName,
    credits: currentCourse.value.credits,
    score: currentCourse.value.score,
    term: currentCourse.value.term,
    selected: true
  }))

  saveToLocalStorage()

  if (keepOpen) {
    currentCourse.value = {
      courseName: '',
      credits: '',
      score: '',
      term: currentCourse.value.term
    }
    Taro.showToast({
      title: '已添加，可继续录入',
      icon: 'success',
      duration: 1200
    })
  } else {
    closeAddModal()
  }
}

const populateImportItemsFromCourseData = (courseData) => {
  const existingNames = new Set(
    courses.value.map(item => String(item.courseName || '').trim())
  )
  const extracted = extractCoursesFromScheduleData(courseData)
  scheduleImportItems.value = extracted.map(item => {
    const exists = existingNames.has(item.courseName)
    return {
      courseName: item.courseName,
      teacher: item.teacher,
      credits: '',
      score: '',
      exists,
      selected: false
    }
  })
}

const loadScheduleCoursesForSemester = async (semesterId) => {
  const seq = ++scheduleImportSeq
  const userId = authStore.userId
  const classId = authStore.userClass
  scheduleImportLoading.value = true
  scheduleImportError.value = ''
  scheduleImportItems.value = []

  try {
    let courseData = null

    // 1. 优先读 store 内存中已有数据
    if (
      semesterId &&
      scheduleStore.semester === semesterId &&
      Object.keys(scheduleStore.courseData || {}).length > 0
    ) {
      courseData = scheduleStore.courseData
    }

    // 2. 尝试读取本地课表缓存
    if (!courseData && semesterId && authStore.userClass) {
      const cached = courseTableCache.readCourseTable(semesterId, classId, userId)
      if (cached?.data && Object.keys(cached.data).length > 0) {
        courseData = cached.data
      }
    }

    // 3. 联网拉取该学期课表
    if (!courseData && semesterId) {
      const result = await courseTableAPI.getCourseTable({ semester: semesterId }, { silent: true })
      if (seq !== scheduleImportSeq || userId !== authStore.userId || classId !== authStore.userClass) return
      courseData = result?.course_data || {}
      if (result?.class_id && result.class_id !== authStore.userClass) {
        authStore.setBoundClass(result.class_id)
      }
      if (result?.course_data && result?.last_modified && (result?.class_id || authStore.userClass)) {
        courseTableCache.saveCourseTable(
          result.semester || semesterId,
          result.course_data,
          result.last_modified,
          result.class_id || authStore.userClass,
          result.has_personal_schedule === true,
          userId
        )
      }
    }

    if (seq !== scheduleImportSeq) return
    populateImportItemsFromCourseData(courseData || {})
  } catch (error) {
    if (seq !== scheduleImportSeq) return
    if (Number(error?.businessStatusCode) === BIZ_STATUS_CODES.COURSE_TABLE_SCHEDULE_NOT_FOUND) {
      scheduleImportItems.value = []
      return
    }
    console.error('读取课表失败:', error)
    scheduleImportError.value = '读取课表失败，请重试'
  } finally {
    if (seq === scheduleImportSeq) {
      scheduleImportLoading.value = false
    }
  }
}

const openScheduleImportModal = async () => {
  if (!isLocalDataView.value) {
    showReadonlyPreviewToast()
    return
  }

  showScheduleImportModal.value = true
  scheduleImportError.value = ''
  scheduleImportItems.value = []

  if (!authStore.isLoggedIn) {
    return
  }

  scheduleImportLoading.value = true
  try {
    // 确保班级信息同步
    if (!authStore.userClass) {
      await authStore.fetchUserInfo().catch(() => {})
    }
    if (!authStore.userClass) {
      scheduleImportLoading.value = false
      return
    }

    // 确保学期列表就绪
    if (!scheduleStore.semesterList.length) {
      await scheduleStore.fetchSemesterConfig().catch(() => {})
    }

    const semesters = scheduleStore.semesterList.map(s => s.id).filter(Boolean)
    importSemesterOptions.value = semesters

    const defaultSemester =
      (importSemester.value && semesters.includes(importSemester.value) ? importSemester.value : '') ||
      scheduleStore.semester ||
      scheduleStore.semesterConfig?.current ||
      semesters[0] ||
      ''

    importSemester.value = defaultSemester
    if (!defaultSemester) {
      scheduleImportError.value = '暂未获取到学期配置，请先打开一次课表页'
      scheduleImportLoading.value = false
      return
    }

    await loadScheduleCoursesForSemester(defaultSemester)
  } catch (error) {
    console.error('初始化课表导入失败:', error)
    scheduleImportError.value = '读取课表失败，请重试'
    scheduleImportLoading.value = false
  }
}

const selectImportSemester = (sem) => {
  if (!sem || sem === importSemester.value) return
  importSemester.value = sem
  loadScheduleCoursesForSemester(sem)
}

const openScheduleImportFromAdd = () => {
  showAddModal.value = false
  openScheduleImportModal()
}

const closeScheduleImportModal = () => {
  showScheduleImportModal.value = false
}

const goToBindClass = () => {
  closeScheduleImportModal()
  Taro.navigateTo({ url: '/pages/schedule/schedule-bind/index' })
}

const confirmScheduleImport = () => {
  const selected = scheduleImportItems.value.filter(item => item.selected)
  if (selected.length === 0) {
    Taro.showToast({
      title: '请先勾选要导入的课程',
      icon: 'none'
    })
    return
  }

  for (const item of selected) {
    const errMsg = getCourseFormError(item)
    if (errMsg) {
      Taro.showToast({
        title: `「${item.courseName}」${errMsg}`,
        icon: 'none',
        duration: 2200
      })
      return
    }
  }

  const termTag = importSemester.value || ''
  const toInsert = selected.map(item => normalizeCourse({
    courseName: item.courseName,
    credits: item.credits,
    score: item.score,
    term: termTag,
    selected: true
  }))

  courses.value = [...toInsert, ...courses.value]
  saveToLocalStorage()
  closeScheduleImportModal()

  Taro.showToast({
    title: `已导入 ${toInsert.length} 门课`,
    icon: 'success'
  })
}

const openReverseCalcModal = () => {
  showReverseCalcModal.value = true
  reverseCalcResult.value = null
}

const closeReverseCalcModal = () => {
  showReverseCalcModal.value = false
  reverseCalc.value = {
    targetGPA: '',
    remainingCredits: ''
  }
  reverseCalcResult.value = null
}

const calculateReverse = () => {
  if (!canReverseCalc.value) {
    Taro.showToast({
      title: '请填写完整信息',
      icon: 'none'
    })
    return
  }

  const selectedCourses = courses.value.filter(course => course.selected !== false)
  let currentTotalCredits = 0
  let currentWeightedScore = 0

  selectedCourses.forEach(course => {
    const credits = parseNumericInput(course.credits)
    const score = parseNumericInput(course.score)

    if (Number.isFinite(credits) && credits > 0 && Number.isFinite(score) && score >= 0 && score <= 100) {
      currentTotalCredits += credits
      currentWeightedScore += score * credits
    }
  })

  const targetScore = parseNumericInput(reverseCalc.value.targetGPA)
  const remainingCredits = parseNumericInput(reverseCalc.value.remainingCredits)
  const totalFutureCredits = currentTotalCredits + remainingCredits
  const requiredScore = (targetScore * totalFutureCredits - currentWeightedScore) / remainingCredits

  if (requiredScore > 100) {
    reverseCalcResult.value = null
    Taro.showToast({
      title: '目标过高无法达到',
      icon: 'none',
      duration: 1500
    })
    return
  }

  if (requiredScore < 0) {
    Taro.showToast({
      title: '当前成绩已超过目标',
      icon: 'success',
      duration: 1500
    })
    reverseCalcResult.value = {
      requiredScore: '已达标',
      requiredGPA: '0'
    }
    return
  }

  reverseCalcResult.value = {
    requiredScore: Number(requiredScore.toFixed(1)),
    requiredGPA: requiredScore.toFixed(1)
  }
}

const openGraduateModal = () => {
  showGraduateModal.value = true
  graduateSearchKeyword.value = ''
  loadGraduateData()
}

const closeGraduateModal = () => {
  showGraduateModal.value = false
}

const openBackupModal = async () => {
  showBackupModal.value = true
  customBackupTitle.value = ''
  if (authStore.isLoggedIn) {
    await loadBackupList()
  }
}

const closeBackupModal = () => {
  showBackupModal.value = false
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

const loadBackupList = async () => {
  if (!authStore.isLoggedIn || isBackupLoading.value) {
    return
  }

  isBackupLoading.value = true
  isBackupListLoadFailed.value = false
  try {
    const response = await gpaAPI.getBackupList()
    backupList.value = Array.isArray(response) ? response : []

    if (!isLocalDataView.value && activeBackupId.value) {
      const activeBackup = backupList.value.find(item => item.id === activeBackupId.value)
      activeBackupTitle.value = activeBackup?.title || activeBackupTitle.value || `云端存档 ${activeBackupId.value}`
    }
  } catch (error) {
    console.error('加载绩点备份失败:', error)
    backupList.value = []
    isBackupListLoadFailed.value = true
  } finally {
    isBackupLoading.value = false
  }
}

const uploadCurrentLocalBackup = async () => {
  if (isBackupLimitReached.value) {
    Taro.showToast({
      title: `最多保存 ${BACKUP_LIMIT} 份存档，请先删除旧存档`,
      icon: 'none'
    })
    return
  }

  if (!canUploadLocalBackup.value) {
    Taro.showToast({
      title: '本地暂无可上传数据',
      icon: 'none'
    })
    return
  }

  isBackupSubmitting.value = true
  Taro.showLoading({
    title: '上传中...',
    mask: true
  })

  try {
    await gpaAPI.createBackup(buildBackupPayload())
    customBackupTitle.value = ''
    await loadBackupList()
    Taro.showToast({
      title: '上传成功',
      icon: 'success'
    })
  } catch (error) {
    console.error('上传绩点备份失败:', error)
  } finally {
    isBackupSubmitting.value = false
    Taro.hideLoading()
  }
}

const previewBackup = async (backupId) => {
  if (!backupId) {
    return
  }

  await restoreBackupItem(backupId, { overwriteLocal: false })
}

const overwriteBackup = async (backupId) => {
  if (!backupId) {
    return
  }

  try {
    const { confirm } = await showNativeModal({
      title: '恢复到本地',
      content: '将用这份备份覆盖当前本地数据，覆盖后不可撤销，确定继续吗？',
      confirmText: '覆盖',
      destructive: true
    })

    if (!confirm) {
      return
    }
  } catch (error) {
    console.error('确认恢复备份失败:', error)
    return
  }

  await restoreBackupItem(backupId, { overwriteLocal: true })
}

const deleteBackupItem = async (backupId) => {
  if (!backupId || isBackupLoading.value) {
    return
  }

  try {
    const { confirm } = await showNativeModal({
      title: '删除备份',
      content: '删除后不可恢复，确定删除这份备份吗？',
      confirmText: '删除',
      destructive: true
    })

    if (!confirm) {
      return
    }
  } catch (error) {
    console.error('确认删除备份失败:', error)
    return
  }

  isBackupLoading.value = true
  Taro.showLoading({
    title: '删除中...',
    mask: true
  })

  try {
    await gpaAPI.deleteBackup(backupId)
    backupList.value = backupList.value.filter(item => item.id !== backupId)

    if (!isLocalDataView.value && activeBackupId.value === backupId) {
      courses.value = cloneCourseList(localCoursesSnapshot.value)
      activeDataSource.value = 'local'
      activeBackupId.value = null
      activeBackupTitle.value = ''
      activeBackupUpdatedAt.value = ''
    }

    Taro.showToast({
      title: '已删除',
      icon: 'success'
    })
  } catch (error) {
    console.error('删除绩点备份失败:', error)
  } finally {
    isBackupLoading.value = false
    Taro.hideLoading()
  }
}

const restoreBackupItem = async (backupId, { overwriteLocal = false } = {}) => {
  if (!backupId || isBackupLoading.value) {
    return
  }

  isBackupLoading.value = true
  Taro.showLoading({
    title: '恢复中...',
    mask: true
  })

  try {
    const backup = await gpaAPI.getBackupDetail(backupId)
    const backupCourses = extractCoursesFromBackupData(backup?.data)
    const backupUpdatedAt = formatBackupTime(backup?.updated_at || backup?.created_at)
    const backupTitle = backup?.title || backupList.value.find(item => item.id === backupId)?.title || `云端存档 ${backupId}`

    selectedTermFilter.value = ''

    if (overwriteLocal) {
      const normalizedCourses = persistLocalCourseList(backupCourses)
      courses.value = cloneCourseList(normalizedCourses)
      activeDataSource.value = 'local'
      activeBackupId.value = null
      activeBackupTitle.value = ''
      activeBackupUpdatedAt.value = ''
    } else {
      courses.value = backupCourses
      activeDataSource.value = 'backup'
      activeBackupId.value = backup?.id ?? backupId
      activeBackupTitle.value = backupTitle
      activeBackupUpdatedAt.value = backupUpdatedAt
    }

    closeBackupModal()

    Taro.showToast({
      title: overwriteLocal ? '已覆盖' : '已切换',
      icon: 'success'
    })
  } catch (error) {
    console.error('恢复绩点备份失败:', error)
  } finally {
    isBackupLoading.value = false
    Taro.hideLoading()
  }
}

const editCourse = (index) => {
  if (!isLocalDataView.value) {
    showReadonlyPreviewToast()
    return
  }

  const target = courses.value[index]
  if (!target) return

  editCourseIndex.value = index
  editCourseData.value = {
    courseName: target.courseName,
    credits: String(target.credits ?? ''),
    score: String(target.score ?? ''),
    term: target.term || ''
  }
  showEditModal.value = true
}

const saveEditCourse = () => {
  const errMsg = getCourseFormError(editCourseData.value)
  if (errMsg) {
    Taro.showToast({
      title: errMsg,
      icon: 'none'
    })
    return
  }

  const originalSelected = courses.value[editCourseIndex.value]?.selected !== undefined
    ? courses.value[editCourseIndex.value].selected
    : true

  courses.value[editCourseIndex.value] = normalizeCourse({
    courseName: editCourseData.value.courseName,
    credits: editCourseData.value.credits,
    score: editCourseData.value.score,
    term: editCourseData.value.term,
    selected: originalSelected
  })

  saveToLocalStorage()
  closeEditModal()
}

const closeEditModal = () => {
  showEditModal.value = false
  editCourseIndex.value = -1
  editCourseData.value = {
    courseName: '',
    credits: '',
    score: '',
    term: ''
  }
}

const removeCourse = (index) => {
  if (!isLocalDataView.value) {
    showReadonlyPreviewToast()
    return
  }

  showNativeModal({
    title: '提示',
    destructive: true,
    content: '确定要删除这条课程记录吗？',
    success: (res) => {
      if (res.confirm) {
        courses.value.splice(index, 1)
        if (selectedTermFilter.value && !availableTerms.value.includes(selectedTermFilter.value)) {
          selectedTermFilter.value = ''
        }
        saveToLocalStorage()
      }
    }
  })
}

const loadGraduateData = async (force = false) => {
  if (!force && cachedGraduateConfig) {
    if (cachedGraduateConfig.year) {
      graduateYear.value = cachedGraduateConfig.year
    }
    if (Array.isArray(cachedGraduateConfig.data)) {
      graduateMajorData.value = cachedGraduateConfig.data
    }
    graduateLoadError.value = false
    return
  }

  isGraduateLoading.value = true
  graduateLoadError.value = false
  try {
    const response = await configAPI.getConfig('bygpa', { silent: true })
    if (response && response.value) {
      const configData = JSON.parse(response.value)
      cachedGraduateConfig = configData
      if (configData.year) {
        graduateYear.value = configData.year
      }
      if (Array.isArray(configData.data)) {
        graduateMajorData.value = configData.data
      }
    } else {
      graduateLoadError.value = true
    }
  } catch (error) {
    console.error('加载保研专业数据失败:', error)
    graduateLoadError.value = true
  } finally {
    isGraduateLoading.value = false
  }
}

onMounted(() => {
  loadFromLocalStorage()
})

Taro.useDidShow(() => {
  if (authStore.isLoggedIn && showBackupModal.value && backupList.value.length === 0 && !isBackupLoading.value) {
    loadBackupList()
  }
  if (authStore.isLoggedIn && showScheduleImportModal.value && scheduleImportItems.value.length === 0 && !scheduleImportLoading.value) {
    openScheduleImportModal()
  }
})

Taro.useShareAppMessage(() => {
  return {
    title: '绩点计算 - 江理一起来学',
    path: '/pages/gpa-calculator/index',
  }
})

Taro.useShareTimeline(() => {
  return {
    title: '绩点计算 - 江理一起来学',
  }
})
</script>

<style scoped></style>
