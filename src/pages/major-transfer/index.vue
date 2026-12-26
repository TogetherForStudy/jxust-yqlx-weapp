<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <!-- 未登录引导 -->
    <view v-if="!authStore.isLoggedIn" class="flex-1 flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-arrow-left-right w-12 h-12 text-brand block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-base block">登录后查看转专业信息</text>
        <text class="text-fg-subtle text-xs mt-1.5 block">支持通知政策、可转专业名额、历年流向与常见问题</text>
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
      <!-- 顶部主 Tab 栏（数据分析页含 Canvas 时随页自然滚动，避免与吸顶栏层级重叠） -->
      <view
        class="bg-surface px-4 py-2.5 shadow-sm"
        :class="activeSection === 'data' ? '' : 'sticky top-0 z-20'"
      >
        <view class="grid grid-cols-4 gap-1 bg-surface-muted p-1 rounded-xl">
          <view
            v-for="tab in topTabs"
            :key="tab.key"
            @tap="switchSection(tab.key)"
            :class="[
              'h-8 rounded-lg flex items-center justify-center text-xs transition-colors',
              activeSection === tab.key
                ? 'bg-surface text-brand font-semibold shadow-xs'
                : 'text-fg-muted font-medium'
            ]"
          >
            <text class="leading-none">{{ tab.label }}</text>
          </view>
        </view>
      </view>

      <!-- 主内容区 -->
      <view
        class="p-4 flex flex-col gap-3.5"
        style="padding-bottom: calc(20px + env(safe-area-inset-bottom));"
      >
          <!-- 加载中 -->
          <view v-if="sectionLoading[activeSection]" class="bg-surface rounded-2xl py-16 text-center shadow-sm">
            <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-2.5"></view>
            <text class="text-fg-muted text-sm block">正在加载转专业数据...</text>
          </view>

          <!-- Tab 1: 通知文件 & 情况说明（拆分为两张独立清晰卡片） -->
          <template v-else-if="activeSection === 'notice'">
            <!-- 通知文件卡片 -->
            <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-3">
              <view class="flex items-center justify-between gap-2">
                <view class="min-w-0">
                  <text class="text-base font-semibold text-fg block">通知文件</text>
                  <text class="text-xs text-fg-subtle mt-0.5 block">点击通知展开附件与下载链接</text>
                </view>
                <view class="flex items-center bg-surface-muted rounded-lg p-0.5 shrink-0">
                  <view
                    v-for="tab in yearTabs"
                    :key="tab.key"
                    @tap="noticeYearTab = tab.key"
                    :class="[
                      'px-2.5 h-7 rounded-md text-xs flex items-center transition-colors',
                      noticeYearTab === tab.key
                        ? 'bg-surface text-brand font-semibold shadow-xs'
                        : 'text-fg-muted'
                    ]"
                  >
                    <text class="leading-none">{{ tab.label }}</text>
                  </view>
                </view>
              </view>

              <view v-if="sectionErrors.notice" class="py-6 text-center">
                <text class="text-danger text-xs block">{{ sectionErrors.notice }}</text>
                <view
                  @tap="retrySection('notice')"
                  class="mt-3 inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-brand text-white text-xs font-medium"
                >
                  <text class="i-lucide-refresh-cw w-3 h-3"></text>
                  <text>重试</text>
                </view>
              </view>

              <view v-else class="flex flex-col gap-3">
                <view
                  v-for="season in currentNoticeSeasons"
                  :key="season.key"
                  class="flex flex-col gap-2"
                >
                  <view class="flex items-center gap-1.5">
                    <view class="w-1 h-3.5 rounded-full bg-brand"></view>
                    <text class="text-xs font-semibold text-fg-muted">{{ season.label }}</text>
                  </view>

                  <view v-if="season.items.length === 0" class="rounded-xl bg-page px-3.5 py-3 text-xs text-fg-subtle">
                    暂无通知
                  </view>

                  <view v-else class="flex flex-col gap-2">
                    <view
                      v-for="(notice, noticeIndex) in season.items"
                      :key="`${noticeYearTab}-${season.key}-${noticeIndex}`"
                      class="rounded-xl bg-page overflow-hidden"
                    >
                      <view
                        class="flex items-start gap-2.5 px-3.5 py-3 active:opacity-80"
                        @tap="toggleNotice(`${noticeYearTab}-${season.key}-${noticeIndex}`)"
                      >
                        <text class="i-lucide-file-text mt-0.5 h-4 w-4 shrink-0 text-brand"></text>
                        <view class="flex-1 min-w-0">
                          <view class="flex items-start justify-between gap-2">
                            <text class="flex-1 text-base font-medium leading-snug text-fg">
                              {{ notice.name || '未命名通知' }}
                            </text>
                            <view
                              class="px-2 py-0.5 rounded-md text-xs font-medium shrink-0"
                              :class="Number(notice.status) === 1
                                ? 'bg-success-soft text-success'
                                : 'bg-surface-muted text-fg-subtle'"
                            >
                              {{ Number(notice.status) === 1 ? '已发布' : '未发布' }}
                            </view>
                          </view>
                          <view class="mt-1.5 flex items-center justify-between text-xs text-fg-subtle">
                            <text class="tabular-nums">{{ notice.publishDate || '发布时间待定' }}</text>
                            <view class="flex items-center gap-1">
                              <text v-if="notice.attachmentCount > 0">附件 {{ notice.attachmentCount }}</text>
                              <text
                                :class="[
                                  'i-lucide-chevron-down h-3.5 w-3.5 transform transition-transform duration-200',
                                  isNoticeExpanded(`${noticeYearTab}-${season.key}-${noticeIndex}`) ? 'rotate-180 text-brand' : 'rotate-0'
                                ]"
                              ></text>
                            </view>
                          </view>
                        </view>
                      </view>

                      <view
                        v-if="isNoticeExpanded(`${noticeYearTab}-${season.key}-${noticeIndex}`)"
                        class="border-t border-line px-3.5 py-2.5 flex flex-col gap-2 bg-surface"
                      >
                        <view v-if="notice.normalizedAttachments.length > 0" class="flex flex-col gap-1.5">
                          <view
                            v-for="(attachment, attachmentIndex) in notice.normalizedAttachments"
                            :key="`${noticeYearTab}-${season.key}-${noticeIndex}-${attachmentIndex}`"
                            class="flex items-center gap-2 text-fg-muted"
                            @tap.stop="attachment.url && copyDirectUrl(attachment.url)"
                          >
                            <text class="i-lucide-paperclip h-3.5 w-3.5 shrink-0 text-fg-subtle"></text>
                            <text class="min-w-0 flex-1 text-xs leading-snug">{{ attachment.name }}</text>
                            <text v-if="attachment.url" class="i-lucide-copy h-3 w-3 text-brand shrink-0"></text>
                          </view>
                        </view>
                        <view class="flex items-center justify-between pt-1">
                          <text class="text-xs text-fg-subtle">共 {{ notice.attachmentCount }} 个附件</text>
                          <view
                            @tap.stop="handleAttachmentTap(notice)"
                            :class="[
                              'inline-flex items-center gap-1 px-2.5 h-7 rounded-full text-xs font-medium',
                              Number(notice.status) === 1
                                ? 'bg-brand-soft text-brand active:opacity-75'
                                : 'bg-surface-muted text-fg-subtle'
                            ]"
                          >
                            <text v-if="Number(notice.status) === 1" class="i-lucide-copy w-3 h-3"></text>
                            <text class="leading-none">{{ Number(notice.status) === 1 ? '复制下载链接' : '暂未发布' }}</text>
                          </view>
                        </view>
                      </view>
                    </view>
                  </view>
                </view>
              </view>
            </view>

            <!-- 情况说明卡片 -->
            <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-3">
              <view class="flex flex-col gap-2.5">
                <view>
                  <text class="text-base font-semibold text-fg block">情况说明</text>
                  <text class="text-xs text-fg-subtle mt-0.5 block">常规机会、特殊情形和禁止转专业情况</text>
                </view>
                <view class="grid grid-cols-3 gap-1 bg-surface-muted p-1 rounded-xl">
                  <view
                    v-for="tab in explainTabs"
                    :key="tab.key"
                    @tap="explainTab = tab.key"
                    :class="[
                      'h-7 rounded-lg flex items-center justify-center text-xs transition-colors',
                      explainTab === tab.key
                        ? 'bg-surface text-brand font-semibold shadow-xs'
                        : 'text-fg-muted'
                    ]"
                  >
                    <text class="leading-none">{{ tab.label }}</text>
                  </view>
                </view>
              </view>

              <view v-if="sectionErrors.explain" class="py-6 text-center">
                <text class="text-danger text-xs block">{{ sectionErrors.explain }}</text>
                <view
                  @tap="retrySection('notice')"
                  class="mt-3 inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-brand text-white text-xs font-medium"
                >
                  <text class="i-lucide-refresh-cw w-3 h-3"></text>
                  <text>重试</text>
                </view>
              </view>

              <template v-else>
                <!-- 常规机会 -->
                <view v-if="explainTab === 'regular'" class="flex flex-col gap-2.5">
                  <view v-if="majorExplain.regularChances.length === 0" class="py-4 text-center text-xs text-fg-subtle">
                    暂无说明
                  </view>
                  <view
                    v-for="(chance, index) in majorExplain.regularChances"
                    :key="`${chance.name}-${index}`"
                    class="rounded-xl bg-page p-3.5 flex flex-col gap-2.5"
                  >
                    <view class="flex items-center justify-between gap-2">
                      <text class="text-base font-semibold text-fg" :user-select="true">
                        {{ chance.name || `机会 ${index + 1}` }}
                      </text>
                      <view class="px-2 py-0.5 rounded-md bg-brand-soft text-brand text-xs font-medium">
                        常规批次
                      </view>
                    </view>

                    <view class="grid grid-cols-2 gap-2">
                      <view class="bg-surface rounded-lg px-2.5 py-2">
                        <text class="text-xs text-fg-subtle block">咨询时间</text>
                        <text class="text-sm font-medium text-fg mt-0.5 block leading-snug" :user-select="true">
                          {{ chance.consultTime || '未说明' }}
                        </text>
                      </view>
                      <view class="bg-surface rounded-lg px-2.5 py-2">
                        <text class="text-xs text-fg-subtle block">申请时间</text>
                        <text class="text-sm font-medium text-fg mt-0.5 block leading-snug" :user-select="true">
                          {{ chance.applyTime || '未说明' }}
                        </text>
                      </view>
                      <view class="bg-surface rounded-lg px-2.5 py-2">
                        <text class="text-xs text-fg-subtle block">考核时间</text>
                        <text class="text-sm font-medium text-fg mt-0.5 block leading-snug" :user-select="true">
                          {{ chance.assessmentTime || '未说明' }}
                        </text>
                      </view>
                      <view class="bg-surface rounded-lg px-2.5 py-2">
                        <text class="text-xs text-fg-subtle block">转入时间</text>
                        <text class="text-sm font-medium text-fg mt-0.5 block leading-snug" :user-select="true">
                          {{ chance.transferTime || '未说明' }}
                        </text>
                      </view>
                      <view v-if="chance.approvalTime" class="col-span-2 bg-surface rounded-lg px-2.5 py-2">
                        <text class="text-xs text-fg-subtle block">审批时间</text>
                        <text class="text-sm font-medium text-fg mt-0.5 block leading-snug" :user-select="true">
                          {{ chance.approvalTime }}
                        </text>
                      </view>
                    </view>

                    <text
                      v-if="chance.principle"
                      class="text-sm leading-relaxed text-fg-muted block"
                      :user-select="true"
                    >
                      {{ chance.principle }}
                    </text>
                  </view>
                </view>

                <!-- 特殊情况 -->
                <view v-else-if="explainTab === 'special'" class="flex flex-col gap-2.5">
                  <view v-if="majorExplain.specialCases.length === 0" class="py-4 text-center text-xs text-fg-subtle">
                    暂无特殊情况说明
                  </view>
                  <view
                    v-for="(item, index) in majorExplain.specialCases"
                    :key="`${item.title}-${index}`"
                    class="rounded-xl bg-page p-3.5 flex flex-col gap-1.5"
                  >
                    <text class="text-base font-semibold text-fg" :user-select="true">
                      {{ item.title || `特殊情况 ${index + 1}` }}
                    </text>
                    <text class="text-sm leading-relaxed text-fg-muted block" :user-select="true">
                      {{ item.content || '暂无说明' }}
                    </text>
                  </view>
                </view>

                <!-- 禁止情形 -->
                <view v-else class="flex flex-col gap-2">
                  <view v-if="majorExplain.prohibited.length === 0" class="py-4 text-center text-xs text-fg-subtle">
                    暂无限制说明
                  </view>
                  <view
                    v-for="(item, index) in majorExplain.prohibited"
                    :key="`${index}-${item}`"
                    class="flex items-start gap-2.5 rounded-xl bg-page px-3.5 py-2.5"
                  >
                    <view class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger"></view>
                    <text class="text-sm leading-relaxed text-fg flex-1" :user-select="true">{{ item }}</text>
                  </view>
                </view>
              </template>
            </view>
          </template>

          <!-- Tab 2: 学院专业（按学院分组清爽卡片 + 搜索 + 只看有名额，告别三列窄表格拆字） -->
          <template v-else-if="activeSection === 'major'">
            <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-3">
              <view class="flex items-center justify-between gap-2">
                <view class="min-w-0">
                  <text class="text-base font-semibold text-fg block">学院与可转专业</text>
                  <text class="text-xs text-fg-subtle mt-0.5 block">
                    共 {{ filteredMajorRowCount }} 个专业条目
                  </text>
                </view>
                <view class="flex items-center bg-surface-muted rounded-lg p-0.5 shrink-0">
                  <view
                    v-for="tab in yearTabs"
                    :key="tab.key"
                    @tap="majorListTab = tab.key"
                    :class="[
                      'px-2.5 h-7 rounded-md text-xs flex items-center transition-colors',
                      majorListTab === tab.key
                        ? 'bg-surface text-brand font-semibold shadow-xs'
                        : 'text-fg-muted'
                    ]"
                  >
                    <text class="leading-none">{{ tab.label }}</text>
                  </view>
                </view>
              </view>

              <!-- 搜索 + 只看有名额 -->
              <view class="flex items-center gap-2">
                <view class="flex-1 flex items-center gap-2 bg-surface-muted rounded-lg px-3 h-9">
                  <text class="i-lucide-search text-fg-subtle w-4 h-4 shrink-0"></text>
                  <input
                    v-model="majorKeyword"
                    placeholder="搜学院或专业名"
                    class="flex-1 bg-transparent text-sm outline-none h-full"
                    confirm-type="search"
                  />
                  <view
                    v-if="majorKeyword"
                    @tap="majorKeyword = ''"
                    class="flex h-full items-center px-1 active:opacity-60"
                  >
                    <text class="i-lucide-x text-fg-subtle w-4 h-4"></text>
                  </view>
                </view>
                <view
                  @tap="onlyAvailableMajor = !onlyAvailableMajor"
                  :class="[
                    'h-9 px-3 rounded-lg text-xs flex items-center gap-1 shrink-0 transition-colors',
                    onlyAvailableMajor
                      ? 'bg-success-soft text-success font-medium'
                      : 'bg-surface-muted text-fg-muted active:bg-line'
                  ]"
                >
                  <text :class="onlyAvailableMajor ? 'i-lucide-check w-3.5 h-3.5' : 'i-lucide-filter w-3.5 h-3.5'"></text>
                  <text class="leading-none">有名额</text>
                </view>
              </view>
            </view>

            <view v-if="sectionErrors.majorList" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
              <text class="text-danger text-sm block">{{ sectionErrors.majorList }}</text>
              <view
                @tap="retrySection('major')"
                class="mt-4 inline-flex items-center gap-1.5 bg-brand text-white px-4 py-2 rounded-xl text-xs font-medium"
              >
                <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
                <text>重新加载</text>
              </view>
            </view>

            <view v-else-if="filteredMajorGroups.length === 0" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
              <text class="i-lucide-search-x w-10 h-10 text-fg-subtle block mx-auto mb-2.5"></text>
              <text class="text-fg-muted text-sm block">暂无匹配专业</text>
              <view
                v-if="majorKeyword.trim() || onlyAvailableMajor"
                @tap="resetMajorFilters"
                class="mt-4 inline-block px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium"
              >
                重置筛选
              </view>
            </view>

            <template v-else>
              <view
                v-for="(group, groupIndex) in filteredMajorGroups"
                :key="`${group.college}-${groupIndex}`"
                class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-2.5"
              >
                <view class="flex items-center justify-between gap-2">
                  <view class="flex items-center gap-2 min-w-0">
                    <view class="w-1 h-4 rounded-full bg-brand shrink-0"></view>
                    <text class="text-base font-semibold text-fg" :user-select="true">{{ group.college }}</text>
                  </view>
                  <text class="text-xs text-fg-subtle shrink-0 tabular-nums">{{ group.rows.length }} 项</text>
                </view>

                <view class="flex flex-col">
                  <view
                    v-for="(row, rowIndex) in group.rows"
                    :key="`${group.college}-${row.name}-${rowIndex}`"
                    class="py-2.5 flex flex-col gap-1"
                    :class="rowIndex > 0 ? 'border-t border-line' : ''"
                  >
                    <view class="flex items-start justify-between gap-2">
                      <text class="text-sm font-medium text-fg leading-snug flex-1" :user-select="true">
                        {{ row.name }}
                      </text>
                      <view
                        v-if="row.isUnavailable"
                        class="px-2 py-0.5 rounded-md bg-surface-muted text-fg-subtle text-xs shrink-0"
                      >
                        暂满/不收
                      </view>
                    </view>
                    <text
                      v-if="row.note"
                      class="text-xs leading-relaxed whitespace-pre-line block"
                      :class="row.isUnavailable ? 'text-fg-subtle' : 'text-fg-muted'"
                      :user-select="true"
                    >
                      {{ row.note }}
                    </text>
                  </view>
                </view>
              </view>
            </template>
          </template>

          <!-- Tab 3: 数据分析（自动切换至有数据视角 + 修正桑基图点击坐标） -->
          <template v-else-if="activeSection === 'data'">
            <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-3">
              <view class="flex items-start justify-between gap-3">
                <view class="min-w-0">
                  <text class="text-base font-semibold text-fg block">转专业流向分析</text>
                  <text class="text-xs text-fg-subtle mt-0.5 block">点击桑基图节点或连线可高亮查看</text>
                </view>
                <view class="px-2.5 py-0.5 rounded-full bg-brand-soft text-brand text-xs font-medium shrink-0 tabular-nums">
                  {{ majorDataSourceYear }}级数据
                </view>
              </view>

              <view class="grid grid-cols-2 gap-1 bg-surface-muted p-1 rounded-xl">
                <view
                  v-for="tab in dataTabs"
                  :key="tab.key"
                  @tap="switchDataMode(tab.key)"
                  :class="[
                    'h-7 rounded-lg flex items-center justify-center gap-1 text-xs transition-colors',
                    dataTab === tab.key
                      ? 'bg-surface text-brand font-semibold shadow-xs'
                      : 'text-fg-muted'
                  ]"
                >
                  <text class="leading-none">{{ tab.label }}</text>
                  <text
                    class="leading-none tabular-nums"
                    :class="dataTab === tab.key ? 'text-brand opacity-80' : 'text-fg-subtle'"
                  >
                    {{ (majorData[tab.key] || []).length }}
                  </text>
                </view>
              </view>

              <view v-if="sectionErrors.majorData" class="py-6 text-center">
                <text class="text-danger text-xs block">{{ sectionErrors.majorData }}</text>
                <view
                  @tap="retrySection('data')"
                  class="mt-3 inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-brand text-white text-xs font-medium"
                >
                  <text class="i-lucide-refresh-cw w-3 h-3"></text>
                  <text>重试</text>
                </view>
              </view>

              <view v-else-if="currentFlowData.length === 0" class="py-8 text-center">
                <text class="text-fg-subtle text-sm block">当前视图暂无数据</text>
                <view
                  v-if="otherDataTabHasData"
                  @tap="switchDataMode(otherDataTabKey)"
                  class="mt-3 inline-block px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium"
                >
                  切换到「{{ otherDataTabLabel }}」
                </view>
              </view>

              <template v-else>
                <view class="grid grid-cols-2 gap-2">
                  <view class="rounded-xl bg-page px-3.5 py-2.5">
                    <text class="text-xs text-fg-subtle block">统计人次</text>
                    <text class="text-lg font-bold text-fg tabular-nums mt-0.5 block">{{ totalFlowCount }}</text>
                  </view>
                  <view class="rounded-xl bg-page px-3.5 py-2.5">
                    <text class="text-xs text-fg-subtle block">涉及流向</text>
                    <text class="text-lg font-bold text-fg tabular-nums mt-0.5 block">{{ currentFlowData.length }}</text>
                  </view>
                </view>

                <view class="flex items-center justify-between pt-1">
                  <text class="text-xs font-semibold text-fg">学院流向桑基图</text>
                  <text class="text-xs text-fg-subtle">左侧来源 · 右侧目标</text>
                </view>

                <view id="major-sankey-wrapper" class="overflow-hidden rounded-xl border border-line">
                  <canvas
                    type="2d"
                    id="major-sankey-canvas"
                    class="block"
                    :style="{ width: `${chartWidth}px`, height: `${chartHeight}px` }"
                    @tap="handleChartTap"
                  />
                </view>

                <!-- 选中详情提示条 -->
                <view class="rounded-xl bg-page px-3.5 py-3 flex flex-col gap-1">
                  <view class="flex items-center justify-between gap-2">
                    <text class="text-sm font-semibold text-brand" :user-select="true">{{ selectionTitle }}</text>
                    <view
                      v-if="selectedChartItem"
                      @tap="selectedChartItem = null"
                      class="px-2 py-0.5 rounded-md bg-surface text-xs text-fg-muted active:bg-line shrink-0"
                    >
                      重置高亮
                    </view>
                  </view>
                  <text class="text-xs leading-relaxed text-fg-muted block" :user-select="true">
                    {{ selectionDescription }}
                  </text>
                </view>

                <!-- 主要流向排行 -->
                <view class="flex flex-col gap-1 pt-1">
                  <view class="flex items-center justify-between mb-1">
                    <text class="text-xs font-semibold text-fg">主要流向 Top {{ topFlows.length }}</text>
                    <text class="text-xs text-fg-subtle">点击在图中高亮</text>
                  </view>
                  <view
                    v-for="(flow, index) in topFlows"
                    :key="`${flow.source}-${flow.target}-${index}`"
                    @tap="selectFlow(flow)"
                    :class="[
                      'flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors',
                      isSelectedFlow(flow)
                        ? 'bg-brand-soft text-brand font-medium'
                        : 'text-fg-muted active:bg-page'
                    ]"
                  >
                    <text>{{ flow.source }} → {{ flow.target }}</text>
                    <text class="tabular-nums font-medium">{{ flow.count }} 人</text>
                  </view>
                </view>
              </template>
            </view>
          </template>

          <!-- Tab 4: 常见问题（新增本地搜索） -->
          <template v-else>
            <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-3">
              <view class="flex items-center justify-between gap-2">
                <text class="text-base font-semibold text-fg">常见问题</text>
                <text class="text-xs text-fg-subtle tabular-nums">{{ filteredQA.length }} 问</text>
              </view>
              <view class="flex items-center gap-2 bg-surface-muted rounded-lg px-3 h-9">
                <text class="i-lucide-search text-fg-subtle w-4 h-4 shrink-0"></text>
                <input
                  v-model="qaKeyword"
                  placeholder="搜索关键词（如绩点、学分、降级）"
                  class="flex-1 bg-transparent text-sm outline-none h-full"
                  confirm-type="search"
                />
                <view
                  v-if="qaKeyword"
                  @tap="qaKeyword = ''"
                  class="flex h-full items-center px-1 active:opacity-60"
                >
                  <text class="i-lucide-x text-fg-subtle w-4 h-4"></text>
                </view>
              </view>
            </view>

            <view v-if="sectionErrors.majorQA" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
              <text class="text-danger text-sm block">{{ sectionErrors.majorQA }}</text>
              <view
                @tap="retrySection('qa')"
                class="mt-4 inline-flex items-center gap-1.5 bg-brand text-white px-4 py-2 rounded-xl text-xs font-medium"
              >
                <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
                <text>重新加载</text>
              </view>
            </view>

            <view v-else-if="filteredQA.length === 0" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
              <text class="text-fg-muted text-sm block">
                {{ qaKeyword.trim() ? `未找到与「${qaKeyword.trim()}」相关的问题` : '暂无常见问题' }}
              </text>
            </view>

            <view v-else class="bg-surface rounded-2xl px-4 shadow-sm">
              <view
                v-for="(item, idx) in filteredQA"
                :key="item.id || item.title"
                :class="idx > 0 ? 'border-t border-line' : ''"
              >
                <view class="flex items-center gap-2.5 py-3.5 active:opacity-75" @tap="toggleQA(item.id)">
                  <view
                    class="w-6 h-6 rounded-md text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums"
                    :class="activeQuestionId === item.id ? 'bg-brand text-white' : 'bg-brand-soft text-brand'"
                  >
                    {{ item.id || idx + 1 }}
                  </view>
                  <text class="min-w-0 flex-1 text-base font-medium leading-snug text-fg" :user-select="true">
                    {{ item.title || '未命名问题' }}
                  </text>
                  <text
                    :class="[
                      'i-lucide-chevron-down h-4 w-4 shrink-0 transform text-fg-subtle transition-transform duration-200',
                      activeQuestionId === item.id ? 'rotate-180 text-brand' : 'rotate-0'
                    ]"
                  ></text>
                </view>
                <view v-if="activeQuestionId === item.id" class="pb-3.5 pl-8.5">
                  <text class="text-sm leading-relaxed text-fg-muted whitespace-pre-line block" :user-select="true">
                    {{ item.content || '内容待补充' }}
                  </text>
                </view>
              </view>
            </view>
          </template>
      </view>
    </template>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { useAuthStore } from '../../stores/auth'
import { computed, nextTick, ref, watch } from 'vue'
import Taro from '@tarojs/taro'
import { configAPI } from '../../api/index'

const themeStore = useThemePage()
const authStore = useAuthStore()

const topTabs = [
  { key: 'notice', label: '通知文件' },
  { key: 'major', label: '学院专业' },
  { key: 'data', label: '数据分析' },
  { key: 'qa', label: '常见问题' },
]

const yearTabs = [
  { key: 'thisYear', label: '今年' },
  { key: 'lastYear', label: '去年' },
]

const explainTabs = [
  { key: 'regular', label: '常规机会' },
  { key: 'special', label: '特殊情况' },
  { key: 'prohibited', label: '禁止情形' },
]

const dataTabs = [
  { key: 'apply', label: '申请情况' },
  { key: 'accept', label: '拟转入情况' },
]

const seasonLabels = {
  spring: '春季通知',
  autumn: '秋季通知',
}

const nodePalette = [
  '#f97316',
  '#0ea5e9',
  '#14b8a6',
  '#8b5cf6',
  '#ef4444',
  '#f59e0b',
  '#10b981',
  '#3b82f6',
  '#ec4899',
  '#6366f1',
  '#84cc16',
  '#06b6d4',
]

const activeSection = ref('notice')
const noticeYearTab = ref('thisYear')
const majorListTab = ref('thisYear')
const dataTab = ref('apply')
const explainTab = ref('regular')
const activeQuestionId = ref(null)
const expandedNoticeMap = ref({})
const majorKeyword = ref('')
const onlyAvailableMajor = ref(false)
const qaKeyword = ref('')

const sectionErrors = ref({
  notice: '',
  explain: '',
  majorList: '',
  majorData: '',
  majorQA: '',
})

const majorNotice = ref({
  lastYear: { spring: [], autumn: [] },
  thisYear: { spring: [], autumn: [] },
})

const majorExplain = ref({
  regularChances: [],
  specialCases: [],
  prohibited: [],
})

const majorList = ref({
  lastYear: [],
  thisYear: [],
})

const majorData = ref({
  year: '',
  apply: [],
  accept: [],
})

const majorQA = ref([])

const chartWidth = ref(320)
const chartHeight = ref(620)
let chartRenderState = { nodes: [], links: [] }
const selectedChartItem = ref(null)

const sectionLoading = ref({
  notice: false,
  major: false,
  data: false,
  qa: false,
})
const sectionLoaded = ref({
  notice: false,
  major: false,
  data: false,
  qa: false,
})
const configCache = new Map()

const showToast = (title) => {
  Taro.showToast({
    title,
    icon: 'none',
    duration: 2000,
  })
}

const parseConfigValue = (payload, fallback) => {
  if (payload === null || payload === undefined || payload === '') return fallback
  if (typeof payload === 'string') {
    try {
      return JSON.parse(payload)
    } catch (error) {
      console.warn('parseConfigValue error', error)
      return fallback
    }
  }
  return payload
}

const normalizeNoticeData = (value) => ({
  lastYear: {
    spring: Array.isArray(value?.lastYear?.spring) ? value.lastYear.spring : [],
    autumn: Array.isArray(value?.lastYear?.autumn) ? value.lastYear.autumn : [],
  },
  thisYear: {
    spring: Array.isArray(value?.thisYear?.spring) ? value.thisYear.spring : [],
    autumn: Array.isArray(value?.thisYear?.autumn) ? value.thisYear.autumn : [],
  },
})

const normalizeExplainData = (value) => ({
  regularChances: Array.isArray(value?.regularChances) ? value.regularChances : [],
  specialCases: Array.isArray(value?.specialCases) ? value.specialCases : [],
  prohibited: Array.isArray(value?.prohibited) ? value.prohibited : [],
})

const normalizeMajorList = (value) => ({
  lastYear: Array.isArray(value?.lastYear) ? value.lastYear : [],
  thisYear: Array.isArray(value?.thisYear) ? value.thisYear : [],
})

const normalizeFlowList = (value) => {
  if (!Array.isArray(value)) return []
  return value
    .filter((item) => item?.source && item?.target && Number(item?.count) > 0)
    .map((item) => ({
      source: item.source,
      target: item.target,
      count: Number(item.count),
    }))
}

const normalizeMajorData = (value) => ({
  year: value?.year || value?.sourceYear || value?.dataYear || value?.source_year || '',
  apply: normalizeFlowList(value?.apply),
  accept: normalizeFlowList(value?.accept),
})

const normalizeMajorQA = (value) => {
  if (!Array.isArray(value)) return []
  return value.map((item, index) => ({
    id: item?.id ?? index + 1,
    title: item?.title || `问题 ${index + 1}`,
    content: item?.content || '',
  }))
}

const normalizeAttachments = (attachments) => {
  if (!Array.isArray(attachments)) return []
  return attachments.map((item) => {
    if (typeof item === 'string') {
      return { name: item, url: '' }
    }
    return {
      name: item?.name || item?.title || item?.url || '未命名附件',
      url: item?.url || item?.link || item?.path || item?.downloadUrl || '',
    }
  })
}

const isMajorNoteUnavailable = (note = '') => {
  const text = String(note || '').trim()
  if (!text) return false
  return /不接收|不招收|剩余名额\s*[:：]?\s*0(?!\d)|名额\s*[:：]?\s*0(?!\d)/.test(text)
}

const currentMajorList = computed(() => majorList.value[majorListTab.value] || [])
const currentMajorGroups = computed(() => currentMajorList.value.map((college) => ({
  college: college?.college || '未命名学院',
  rows: Array.isArray(college?.majors) && college.majors.length > 0
    ? college.majors.map((major) => {
        const note = major?.note || ''
        return {
          name: major?.name || '未命名专业',
          note,
          isUnavailable: isMajorNoteUnavailable(note),
        }
      })
    : [{ name: '-', note: '无', isUnavailable: true }],
})))

const filteredMajorGroups = computed(() => {
  const kw = majorKeyword.value.trim().toLowerCase()
  return currentMajorGroups.value
    .map((group) => {
      const collegeMatched = kw && group.college.toLowerCase().includes(kw)
      const rows = group.rows.filter((row) => {
        if (onlyAvailableMajor.value && row.isUnavailable) return false
        if (!kw || collegeMatched) return true
        return row.name.toLowerCase().includes(kw) || row.note.toLowerCase().includes(kw)
      })
      return { ...group, rows }
    })
    .filter((group) => group.rows.length > 0)
})

const filteredMajorRowCount = computed(() => filteredMajorGroups.value.reduce(
  (sum, group) => sum + group.rows.length,
  0,
))

const resetMajorFilters = () => {
  majorKeyword.value = ''
  onlyAvailableMajor.value = false
}

const filteredQA = computed(() => {
  const kw = qaKeyword.value.trim().toLowerCase()
  if (!kw) return majorQA.value
  return majorQA.value.filter((item) => (
    String(item.title || '').toLowerCase().includes(kw)
    || String(item.content || '').toLowerCase().includes(kw)
  ))
})

const currentFlowData = computed(() => majorData.value[dataTab.value] || [])
const totalFlowCount = computed(() => currentFlowData.value.reduce((sum, item) => sum + Number(item.count || 0), 0))
const otherDataTabKey = computed(() => (dataTab.value === 'apply' ? 'accept' : 'apply'))
const otherDataTabLabel = computed(() => (otherDataTabKey.value === 'apply' ? '申请情况' : '拟转入情况'))
const otherDataTabHasData = computed(() => (majorData.value[otherDataTabKey.value] || []).length > 0)

const currentNoticeSeasons = computed(() => {
  const value = majorNotice.value[noticeYearTab.value] || { spring: [], autumn: [] }
  return ['spring', 'autumn'].map((seasonKey) => ({
    key: seasonKey,
    label: seasonLabels[seasonKey],
    items: (Array.isArray(value[seasonKey]) ? value[seasonKey] : []).map((notice) => {
      const normalizedAttachments = normalizeAttachments(notice.attachments)
      return {
        ...notice,
        normalizedAttachments,
        attachmentCount: normalizedAttachments.length,
      }
    }),
  }))
})

const inferMajorDataYear = () => {
  const now = new Date()
  const month = now.getMonth() + 1
  return month < 7 ? `${now.getFullYear() - 1}` : `${now.getFullYear()}`
}

const majorDataSourceYear = computed(() => majorData.value.year || inferMajorDataYear())

const topFlows = computed(() => [...currentFlowData.value]
  .sort((left, right) => right.count - left.count)
  .slice(0, 8))

const selectionTitle = computed(() => {
  if (!selectedChartItem.value) {
    return dataTab.value === 'apply' ? '申请总览' : '拟转入总览'
  }
  if (selectedChartItem.value.type === 'node') {
    return `${selectedChartItem.value.name}`
  }
  return `${selectedChartItem.value.source} → ${selectedChartItem.value.target}`
})

const selectionDescription = computed(() => {
  if (!selectedChartItem.value) {
    return dataTab.value === 'apply'
      ? `当前共记录 ${totalFlowCount.value} 人次申请流向，点击图中的学院节点或流向连线可查看具体人数。`
      : `当前共记录 ${totalFlowCount.value} 人次拟转入流向，点击图中的学院节点或流向连线可查看具体人数。`
  }
  if (selectedChartItem.value.type === 'node') {
    const direction = selectedChartItem.value.side === 'source' ? '流出' : '流入'
    return `${selectedChartItem.value.name} 在当前视图中的${direction}总人数为 ${selectedChartItem.value.total} 人，涉及 ${selectedChartItem.value.relatedCount} 条流向。`
  }
  return `${selectedChartItem.value.source} 转向 ${selectedChartItem.value.target} 的人数为 ${selectedChartItem.value.count} 人。`
})

const switchSection = (key) => {
  if (activeSection.value === key) return
  activeSection.value = key
  Taro.pageScrollTo({ scrollTop: 0, duration: 0 })
}

const isNoticeExpanded = (key) => Boolean(expandedNoticeMap.value[key])

const toggleNotice = (key) => {
  expandedNoticeMap.value = {
    ...expandedNoticeMap.value,
    [key]: !expandedNoticeMap.value[key],
  }
}

const toggleQA = (id) => {
  activeQuestionId.value = activeQuestionId.value === id ? null : id
}

const copyDirectUrl = async (url) => {
  const value = typeof url === 'string' ? url.trim() : ''
  if (!value) return
  try {
    await Taro.setClipboardData({ data: value })
    Taro.showToast({ title: '链接已复制', icon: 'success', duration: 1500 })
  } catch (error) {
    console.error('copy url error', error)
    showToast('复制失败')
  }
}

const handleAttachmentTap = async (notice) => {
  if (Number(notice?.status) !== 1) {
    showToast('暂未发布')
    return
  }
  const copyText = typeof notice?.url === 'string' ? notice.url.trim() : ''
  if (!copyText) {
    showToast('暂无下载链接')
    return
  }
  await copyDirectUrl(copyText)
}

const switchDataMode = (mode) => {
  if (dataTab.value === mode) return
  dataTab.value = mode
  selectedChartItem.value = null
}

const isSelectedFlow = (flow) => selectedChartItem.value?.type === 'link'
  && selectedChartItem.value.source === flow.source
  && selectedChartItem.value.target === flow.target
  && Number(selectedChartItem.value.count) === Number(flow.count)

const selectFlow = (flow) => {
  if (isSelectedFlow(flow)) {
    selectedChartItem.value = null
    return
  }
  selectedChartItem.value = {
    type: 'link',
    source: flow.source,
    target: flow.target,
    count: Number(flow.count),
  }
}

const createColorMap = (flows) => {
  const names = Array.from(new Set(flows.flatMap((item) => [item.source, item.target])))
  return names.reduce((map, name, index) => ({
    ...map,
    [name]: nodePalette[index % nodePalette.length],
  }), {})
}

const hexToRgba = (hex, alpha) => {
  if (!hex) return `rgba(148, 163, 184, ${alpha})`
  const normalized = hex.replace('#', '')
  const values = normalized.length === 3
    ? normalized.split('').map((item) => parseInt(item.repeat(2), 16))
    : [
        parseInt(normalized.slice(0, 2), 16),
        parseInt(normalized.slice(2, 4), 16),
        parseInt(normalized.slice(4, 6), 16),
      ]
  return `rgba(${values[0]}, ${values[1]}, ${values[2]}, ${alpha})`
}

const truncateText = (ctx, text, maxWidth) => {
  if (!text) return ''
  if (ctx.measureText(text).width <= maxWidth) return text
  let current = text
  while (current.length > 0 && ctx.measureText(`${current}...`).width > maxWidth) {
    current = current.slice(0, -1)
  }
  return `${current}...`
}

const getShortCollegeName = (name) => (name ? name.slice(0, 2) : '')

const cubicBezierPoint = (p0, p1, p2, p3, t) => {
  const nt = 1 - t
  return (
    nt * nt * nt * p0
    + 3 * nt * nt * t * p1
    + 3 * nt * t * t * p2
    + t * t * t * p3
  )
}

const distancePointToSegment = (pointX, pointY, x1, y1, x2, y2) => {
  const deltaX = x2 - x1
  const deltaY = y2 - y1
  if (deltaX === 0 && deltaY === 0) return Math.hypot(pointX - x1, pointY - y1)
  const projection = ((pointX - x1) * deltaX + (pointY - y1) * deltaY) / (deltaX * deltaX + deltaY * deltaY)
  const ratio = Math.max(0, Math.min(1, projection))
  return Math.hypot(pointX - (x1 + ratio * deltaX), pointY - (y1 + ratio * deltaY))
}

const isPointNearPolyline = (points, pointX, pointY, tolerance) => {
  if (!Array.isArray(points) || points.length < 2) return false
  for (let index = 0; index < points.length - 1; index += 1) {
    if (distancePointToSegment(pointX, pointY, points[index].x, points[index].y, points[index + 1].x, points[index + 1].y) <= tolerance) {
      return true
    }
  }
  return false
}

const buildChartLayout = () => {
  const flows = currentFlowData.value
  if (!Array.isArray(flows) || flows.length === 0 || chartWidth.value <= 0) {
    chartHeight.value = 620
    chartRenderState = { nodes: [], links: [] }
    return
  }

  const colorMap = createColorMap(flows)
  const leftMap = new Map()
  const rightMap = new Map()
  const minLinkWidth = 4
  const linkScale = 1.15
  const nodeGap = 10
  const topPadding = 28
  const bottomPadding = 18
  const sidePadding = 8
  const nodeWidth = 18
  const labelWidth = Math.min(44, chartWidth.value * 0.12)
  const linkStartX = sidePadding + labelWidth + nodeWidth
  const linkEndX = chartWidth.value - sidePadding - labelWidth - nodeWidth

  flows.forEach((flow) => {
    const width = Math.max(minLinkWidth, flow.count * linkScale)
    if (!leftMap.has(flow.source)) {
      leftMap.set(flow.source, {
        name: flow.source,
        side: 'source',
        total: 0,
        links: [],
        color: colorMap[flow.source],
      })
    }
    if (!rightMap.has(flow.target)) {
      rightMap.set(flow.target, {
        name: flow.target,
        side: 'target',
        total: 0,
        links: [],
        color: colorMap[flow.target],
      })
    }
    const leftNode = leftMap.get(flow.source)
    const rightNode = rightMap.get(flow.target)
    leftNode.total += flow.count
    rightNode.total += flow.count
    leftNode.links.push(width)
    rightNode.links.push(width)
  })

  const leftNodes = [...leftMap.values()]
    .map((node) => ({
      ...node,
      height: Math.max(18, node.links.reduce((sum, width) => sum + width, 0) + 6),
    }))
    .sort((left, right) => right.total - left.total)

  const rightNodes = [...rightMap.values()]
    .map((node) => ({
      ...node,
      height: Math.max(18, node.links.reduce((sum, width) => sum + width, 0) + 6),
    }))
    .sort((left, right) => right.total - left.total)

  const getSideHeight = (nodes) => nodes.reduce((sum, node) => sum + node.height, 0) + Math.max(0, nodes.length - 1) * nodeGap
  chartHeight.value = Math.max(620, topPadding + bottomPadding + getSideHeight(leftNodes), topPadding + bottomPadding + getSideHeight(rightNodes))

  let currentLeftY = topPadding
  leftNodes.forEach((node) => {
    node.x = sidePadding + labelWidth
    node.y = currentLeftY
    node.width = nodeWidth
    currentLeftY += node.height + nodeGap
  })

  let currentRightY = topPadding
  rightNodes.forEach((node) => {
    node.x = chartWidth.value - sidePadding - labelWidth - nodeWidth
    node.y = currentRightY
    node.width = nodeWidth
    currentRightY += node.height + nodeGap
  })

  const leftCursorMap = Object.fromEntries(leftNodes.map((node) => [
    node.name,
    node.y + (node.height - node.links.reduce((sum, width) => sum + width, 0)) / 2,
  ]))

  const rightCursorMap = Object.fromEntries(rightNodes.map((node) => [
    node.name,
    node.y + (node.height - node.links.reduce((sum, width) => sum + width, 0)) / 2,
  ]))

  const leftNodeMap = Object.fromEntries(leftNodes.map((node) => [node.name, node]))
  const rightNodeMap = Object.fromEntries(rightNodes.map((node) => [node.name, node]))

  const links = flows.map((flow) => {
    const width = Math.max(minLinkWidth, flow.count * linkScale)
    const sourceNode = leftNodeMap[flow.source]
    const targetNode = rightNodeMap[flow.target]
    const startY = leftCursorMap[flow.source] + width / 2
    const endY = rightCursorMap[flow.target] + width / 2
    leftCursorMap[flow.source] += width
    rightCursorMap[flow.target] += width

    const controlOffset = Math.max(80, (linkEndX - linkStartX) * 0.35)
    const points = []
    for (let index = 0; index <= 24; index += 1) {
      const t = index / 24
      points.push({
        x: cubicBezierPoint(linkStartX, linkStartX + controlOffset, linkEndX - controlOffset, linkEndX, t),
        y: cubicBezierPoint(startY, startY, endY, endY, t),
      })
    }

    return {
      ...flow,
      width,
      color: sourceNode?.color || targetNode?.color || themeStore.tokens.themeFgSubtle,
      points,
      startX: linkStartX,
      startY,
      endX: linkEndX,
      endY,
      bounds: {
        minX: Math.min(linkStartX, linkEndX),
        maxX: Math.max(linkStartX, linkEndX),
        minY: Math.min(startY, endY) - width,
        maxY: Math.max(startY, endY) + width,
      },
    }
  })

  chartRenderState = {
    nodes: [...leftNodes, ...rightNodes],
    links,
  }
}

let chartCanvas = null
let chartCtx = null

const resolveCanvas2D = () => new Promise((resolve) => {
  const query = Taro.createSelectorQuery()
  query.select('#major-sankey-canvas').fields({ node: true, size: true })
  query.exec((result) => {
    const item = result?.[0]
    if (!item?.node) {
      resolve(null)
      return
    }
    const canvas = item.node
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      resolve(null)
      return
    }
    const dpr = Math.min(3, Math.max(1, Taro.getWindowInfo().pixelRatio || 2))
    canvas.width = Math.round(chartWidth.value * dpr)
    canvas.height = Math.round(chartHeight.value * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    resolve({ canvas, ctx })
  })
})

const drawChart = () => {
  if (activeSection.value !== 'data' || chartWidth.value <= 0 || !chartCtx) return

  const { nodes, links } = chartRenderState
  const ctx = chartCtx

  ctx.clearRect(0, 0, chartWidth.value, chartHeight.value)
  ctx.fillStyle = themeStore.tokens.themeSurface
  ctx.fillRect(0, 0, chartWidth.value, chartHeight.value)

  links.forEach((link) => {
    const isSelectedNode = selectedChartItem.value?.type === 'node'
      && selectedChartItem.value.name
      && (selectedChartItem.value.name === link.source || selectedChartItem.value.name === link.target)
    const isSelectedLink = selectedChartItem.value?.type === 'link'
      && selectedChartItem.value.source === link.source
      && selectedChartItem.value.target === link.target
      && Number(selectedChartItem.value.count) === Number(link.count)
    const highlight = !selectedChartItem.value || isSelectedNode || isSelectedLink
    const opacity = highlight ? (isSelectedLink ? 0.78 : 0.42) : 0.1

    ctx.beginPath()
    ctx.moveTo(link.startX, link.startY)
    ctx.bezierCurveTo(
      link.startX + Math.max(80, (link.endX - link.startX) * 0.35),
      link.startY,
      link.endX - Math.max(80, (link.endX - link.startX) * 0.35),
      link.endY,
      link.endX,
      link.endY,
    )
    ctx.strokeStyle = hexToRgba(link.color, opacity)
    ctx.lineWidth = link.width
    ctx.lineCap = 'round'
    ctx.stroke()
  })

  ctx.textBaseline = 'middle'
  nodes.forEach((node) => {
    const isSelectedNode = selectedChartItem.value?.type === 'node' && selectedChartItem.value.name === node.name
    const isRelatedNode = selectedChartItem.value?.type === 'link'
      && (selectedChartItem.value.source === node.name || selectedChartItem.value.target === node.name)
    const highlight = !selectedChartItem.value || isSelectedNode || isRelatedNode
    const fillColor = highlight ? node.color : themeStore.tokens.themeLine

    ctx.fillStyle = fillColor
    ctx.fillRect(node.x, node.y, node.width, node.height)

    if (isSelectedNode) {
      ctx.strokeStyle = hexToRgba(themeStore.tokens.themeBrand, 0.45)
      ctx.lineWidth = 2
      ctx.strokeRect(node.x - 2, node.y - 2, node.width + 4, node.height + 4)
    }

    ctx.font = '11px sans-serif'
    ctx.fillStyle = themeStore.tokens.themeFg
    const maxWidth = Math.min(120, chartWidth.value * 0.28)
    const label = truncateText(ctx, getShortCollegeName(node.name), maxWidth)
    const labelY = node.y + node.height / 2

    if (node.side === 'source') {
      ctx.textAlign = 'right'
      ctx.fillText(label, node.x - 8, labelY)
      ctx.fillStyle = themeStore.tokens.themeFgSubtle
      ctx.font = '10px sans-serif'
      ctx.fillText(`${node.total}`, node.x - 8, labelY + 14)
    } else {
      ctx.textAlign = 'left'
      ctx.fillText(label, node.x + node.width + 8, labelY)
      ctx.fillStyle = themeStore.tokens.themeFgSubtle
      ctx.font = '10px sans-serif'
      ctx.fillText(`${node.total}`, node.x + node.width + 8, labelY + 14)
    }
  })
}

const getCanvasMetrics = () => new Promise((resolve) => {
  const query = Taro.createSelectorQuery()
  query.select('#major-sankey-canvas').boundingClientRect()
  query.selectViewport().scrollOffset()
  query.exec((result) => resolve({
    rect: result?.[0] || null,
    scroll: result?.[1] || { scrollLeft: 0, scrollTop: 0 },
  }))
})

const handleChartTap = async (event) => {
  const touch = event?.changedTouches?.[0] || event?.touches?.[0]
  const detail = event?.detail
  if (!touch && !detail) return

  const { rect, scroll } = await getCanvasMetrics()
  let x = 0
  let y = 0
  if (touch && typeof touch.clientX === 'number' && typeof touch.clientY === 'number') {
    x = rect ? touch.clientX - rect.left : touch.clientX
    y = rect ? touch.clientY - rect.top : touch.clientY
  } else if (detail) {
    const rawX = detail.x ?? 0
    const rawY = detail.y ?? 0
    x = rect ? rawX - (rect.left + (scroll?.scrollLeft || 0)) : rawX
    y = rect ? rawY - (rect.top + (scroll?.scrollTop || 0)) : rawY
  }

  const tappedNode = chartRenderState.nodes.find((node) => (
    x >= node.x - 10
    && x <= node.x + node.width + 10
    && y >= node.y - 8
    && y <= node.y + node.height + 8
  ))

  if (tappedNode) {
    const relatedLinks = currentFlowData.value.filter((item) => (
      tappedNode.side === 'source' ? item.source === tappedNode.name : item.target === tappedNode.name
    ))
    selectedChartItem.value = {
      type: 'node',
      side: tappedNode.side,
      name: tappedNode.name,
      total: tappedNode.total,
      relatedCount: relatedLinks.length,
    }
    return
  }

  const tappedLink = chartRenderState.links.find((link) => (
    x >= link.bounds.minX
    && x <= link.bounds.maxX
    && y >= link.bounds.minY
    && y <= link.bounds.maxY
    && isPointNearPolyline(link.points, x, y, Math.max(8, link.width / 2 + 2))
  ))

  if (tappedLink) {
    selectedChartItem.value = {
      type: 'link',
      source: tappedLink.source,
      target: tappedLink.target,
      count: tappedLink.count,
    }
    return
  }

  selectedChartItem.value = null
}

const measureChartWidth = () => new Promise((resolve) => {
  const query = Taro.createSelectorQuery()
  query.select('#major-sankey-wrapper').boundingClientRect()
  query.exec((result) => {
    const rect = result?.[0]
    if (rect?.width) {
      resolve(Math.floor(rect.width))
      return
    }
    const windowInfo = Taro.getWindowInfo()
    resolve(Math.max(280, Math.floor((windowInfo.windowWidth || 375) - 56)))
  })
})

const waitForLayout = async () => {
  await nextTick()
  await new Promise((resolve) => Taro.nextTick(resolve))
}

const sectionConfigs = {
  notice: [
    { key: 'majorNotice', errorKey: 'notice', assign: (value) => { majorNotice.value = normalizeNoticeData(value) } },
    { key: 'majorExplain', errorKey: 'explain', assign: (value) => { majorExplain.value = normalizeExplainData(value) } },
  ],
  major: [
    { key: 'majorList', errorKey: 'majorList', assign: (value) => { majorList.value = normalizeMajorList(value) } },
  ],
  data: [
    { key: 'majorData', errorKey: 'majorData', assign: (value) => { majorData.value = normalizeMajorData(value) } },
  ],
  qa: [
    { key: 'majorQA', errorKey: 'majorQA', assign: (value) => { majorQA.value = normalizeMajorQA(value) } },
  ],
}

const loadSectionData = async (section, { force = false } = {}) => {
  if (!authStore.isLoggedIn) return
  const configs = sectionConfigs[section]
  if (!configs || (!force && sectionLoaded.value[section]) || sectionLoading.value[section]) {
    return
  }

  sectionLoading.value[section] = true

  const results = await Promise.allSettled(
    configs.map((item) => {
      if (!force && configCache.has(item.key)) {
        return Promise.resolve({ cached: true, value: configCache.get(item.key) })
      }
      return configAPI.getConfig(item.key)
    }),
  )

  let failedCount = 0
  results.forEach((result, index) => {
    const current = configs[index]
    if (result.status === 'fulfilled' && result.value) {
      const parsed = result.value.cached
        ? result.value.value
        : parseConfigValue(result.value.value ?? result.value, null)
      if (parsed !== null) {
        configCache.set(current.key, parsed)
        current.assign(parsed)
        sectionErrors.value[current.errorKey] = ''
        return
      }
    }
    failedCount += 1
    sectionErrors.value[current.errorKey] = '数据加载失败，请重试'
  })

  if (failedCount === 0) {
    sectionLoaded.value[section] = true
  }

  // 自动选择有数据的子标签，避免默认落到空数据 Tab
  if (section === 'notice') {
    const thisCount = majorNotice.value.thisYear.spring.length + majorNotice.value.thisYear.autumn.length
    const lastCount = majorNotice.value.lastYear.spring.length + majorNotice.value.lastYear.autumn.length
    if (thisCount === 0 && lastCount > 0) noticeYearTab.value = 'lastYear'
  } else if (section === 'major') {
    if (majorList.value.thisYear.length === 0 && majorList.value.lastYear.length > 0) {
      majorListTab.value = 'lastYear'
    }
  } else if (section === 'data') {
    if (majorData.value.apply.length === 0 && majorData.value.accept.length > 0) {
      dataTab.value = 'accept'
    } else if (majorData.value.accept.length === 0 && majorData.value.apply.length > 0) {
      dataTab.value = 'apply'
    }
  } else if (section === 'qa' && majorQA.value.length > 0 && activeQuestionId.value === null) {
    activeQuestionId.value = majorQA.value[0].id
  }

  sectionLoading.value[section] = false
}

const retrySection = (section) => {
  loadSectionData(section, { force: true })
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

watch(activeSection, (sec) => loadSectionData(sec), { immediate: true })

Taro.useDidShow(() => {
  if (authStore.isLoggedIn && !sectionLoaded.value[activeSection.value] && !sectionLoading.value[activeSection.value]) {
    loadSectionData(activeSection.value)
  }
})

let chartReady = false
watch([activeSection, dataTab, () => sectionLoaded.value.data], async ([section, , loaded], previous, onCleanup) => {
  chartReady = false
  chartCanvas = null
  chartCtx = null
  if (section !== 'data' || !loaded || !currentFlowData.value.length) return

  let active = true
  onCleanup(() => { active = false })
  await waitForLayout()
  if (!active) return
  const width = await measureChartWidth()
  if (!active) return
  chartWidth.value = width
  buildChartLayout()
  await waitForLayout()
  if (!active) return
  const resolved = await resolveCanvas2D()
  if (!active || !resolved) return
  chartCanvas = resolved.canvas
  chartCtx = resolved.ctx
  chartReady = true
  drawChart()
})

watch([selectedChartItem, () => themeStore.tokens.themeSurface], () => {
  if (chartReady && chartCanvas && chartCtx) drawChart()
})

Taro.useShareAppMessage(() => ({
  title: '转专业政策与流向 - 江理一起来学',
  path: '/pages/major-transfer/index',
}))

Taro.useShareTimeline(() => ({
  title: '转专业政策与流向 - 江理一起来学',
}))
</script>
