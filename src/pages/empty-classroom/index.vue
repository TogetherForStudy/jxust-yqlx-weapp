<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <!-- 未登录引导（从分享链接直达时避免报错） -->
    <view v-if="!authStore.isLoggedIn" class="flex-1 flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-door-open w-12 h-12 text-brand block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-base block">登录后查看空教室</text>
        <text class="text-fg-subtle text-xs mt-1.5 block">支持实时查空、跨节连空与全天排课时间轴</text>
        <view
          @tap="goToLogin"
          class="mt-5 bg-brand text-white rounded-xl py-2.5 px-6 inline-flex items-center justify-center active:opacity-90"
        >
          <text class="i-lucide-log-in w-4 h-4 mr-1.5"></text>
          <text class="text-sm font-medium">立即登录</text>
        </view>
      </view>
    </view>

    <!-- 首次初始化加载 -->
    <view v-else-if="initialLoading" class="flex-1 flex flex-col items-center justify-center gap-2.5">
      <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin"></view>
      <text class="text-fg-muted text-sm">正在加载课表信息...</text>
    </view>

    <!-- 学期未开放 -->
    <schedule-not-open
      v-else-if="!isSemesterOpen"
      description="当前时间不在学期运行时间内，空教室查询暂未开放"
    />

    <!-- 首次初始化失败（带重试） -->
    <view v-else-if="pageError" class="flex-1 flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-alert-circle w-11 h-11 text-danger block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-sm block">{{ pageError }}</text>
        <text class="text-fg-subtle text-xs mt-1.5 block">请检查网络后重试</text>
        <view
          @tap="reloadPage"
          class="mt-5 inline-flex items-center gap-1.5 bg-brand text-white px-5 py-2 rounded-xl text-xs font-medium active:opacity-90"
        >
          <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
          <text>重新加载</text>
        </view>
      </view>
    </view>

    <!-- 主内容 -->
    <template v-else>
      <!-- 顶部筛选与楼栋速切区（常驻不闪烁） -->
      <view class="relative z-10 bg-surface px-3.5 pt-2.5 pb-2 border-b border-line shadow-xs shrink-0 flex flex-col gap-2">
        <!-- 时间筛选：周次 / 星期 / 节次范围 -->
        <view class="grid grid-cols-3 gap-1.5">
          <picker :value="weekIndex" :range="weekLabels" @change="handleWeekChange">
            <view class="bg-surface-muted rounded-lg px-2.5 py-1.5 active:opacity-75">
              <view class="flex items-center justify-between">
                <text class="text-fg-subtle text-xs leading-none">周次</text>
                <text class="i-lucide-chevron-down text-fg-subtle w-3 h-3 shrink-0"></text>
              </view>
              <text class="mt-1 block truncate text-fg text-sm font-medium leading-tight">{{ weekDisplay }}</text>
            </view>
          </picker>

          <picker :value="weekdayIndex" :range="weekdayLabels" @change="handleWeekdayChange">
            <view class="bg-surface-muted rounded-lg px-2.5 py-1.5 active:opacity-75">
              <view class="flex items-center justify-between">
                <text class="text-fg-subtle text-xs leading-none">星期</text>
                <text class="i-lucide-chevron-down text-fg-subtle w-3 h-3 shrink-0"></text>
              </view>
              <text class="mt-1 block truncate text-fg text-sm font-medium leading-tight">{{ weekdayDisplay }}</text>
            </view>
          </picker>

          <view
            class="bg-surface-muted rounded-lg px-2.5 py-1.5 active:opacity-75"
            @tap="openPeriodModal"
          >
            <view class="flex items-center justify-between">
              <text class="text-fg-subtle text-xs leading-none">节次范围</text>
              <text class="i-lucide-chevrons-up-down text-fg-subtle w-3 h-3 shrink-0"></text>
            </view>
            <text class="mt-1 block truncate text-fg text-sm font-medium leading-tight">{{ periodDisplay }}</text>
          </view>
        </view>

        <!-- 地点筛选：校区 / 楼栋 -->
        <view class="grid grid-cols-2 gap-1.5">
          <picker :value="campusIndex" :range="campusLabels" @change="handleCampusChange">
            <view class="bg-surface-muted rounded-lg px-2.5 py-1.5 active:opacity-75">
              <view class="flex items-center justify-between">
                <text class="text-fg-subtle text-xs leading-none">校区</text>
                <text class="i-lucide-chevron-down text-fg-subtle w-3 h-3 shrink-0"></text>
              </view>
              <text class="mt-1 block truncate text-fg text-sm font-medium leading-tight">{{ campusDisplay }}</text>
            </view>
          </picker>

          <picker :value="buildingIndex" :range="buildingLabels" @change="handleBuildingChange">
            <view class="bg-surface-muted rounded-lg px-2.5 py-1.5 active:opacity-75">
              <view class="flex items-center justify-between">
                <text class="text-fg-subtle text-xs leading-none">楼栋</text>
                <text class="i-lucide-chevron-down text-fg-subtle w-3 h-3 shrink-0"></text>
              </view>
              <text class="mt-1 block truncate text-fg text-sm font-medium leading-tight">{{ buildingDisplay }}</text>
            </view>
          </picker>
        </view>

        <!-- 状态摘要 + 回到此刻 + 只看空闲 -->
        <view class="flex items-center justify-between gap-2 pt-0.5">
          <text class="text-xs text-fg-muted min-w-0 flex-1 truncate">{{ listHint }}</text>
          <view class="flex items-center gap-2 shrink-0">
            <view
              v-if="!isAtNow"
              class="h-6 px-2 rounded-full bg-brand-soft text-brand text-xs font-medium flex items-center gap-1 active:opacity-75"
              @tap="resetToNow"
            >
              <text class="i-lucide-rotate-ccw w-3 h-3"></text>
              <text class="leading-none">此刻</text>
            </view>
            <view
              class="h-6 px-2.5 rounded-full text-xs flex items-center gap-1 transition-colors"
              :class="onlyEmpty ? 'bg-success-soft text-success font-medium' : 'bg-surface-muted text-fg-muted active:opacity-75'"
              @tap="toggleOnlyEmpty"
            >
              <text class="i-lucide-check w-3 h-3" v-if="onlyEmpty"></text>
              <text class="i-lucide-filter w-3 h-3" v-else></text>
              <text class="leading-none">只看空闲</text>
            </view>
          </view>
        </view>

        <!-- 横向楼栋快捷切换条（多栋楼时展示，一眼看清各楼空余数） -->
        <scroll-view
          v-if="!listLoading && !listError && buildings.length > 1"
          :scroll-x="true"
          :scroll-into-view="buildingChipScrollId"
          :scroll-with-animation="true"
          class="w-full whitespace-nowrap"
        >
          <view class="inline-flex items-center gap-1.5 py-0.5">
            <view
              v-for="(item, idx) in buildings"
              :id="`bchip-${idx}`"
              :key="item.key"
              @tap="selectBuildingPage(idx)"
              :class="[
                'inline-flex items-center gap-1 px-2.5 h-7 rounded-full text-xs transition-colors shrink-0',
                buildingPage === idx
                  ? 'bg-brand text-white font-medium'
                  : 'bg-surface-muted text-fg-muted active:bg-line'
              ]"
            >
              <text class="leading-none">{{ formatBuildingChipLabel(item) }}</text>
              <text
                class="leading-none tabular-nums"
                :class="buildingPage === idx
                  ? 'text-white opacity-85'
                  : (item.emptyCount > 0 ? 'text-success font-medium' : 'text-fg-subtle')"
              >
                {{ item.emptyCount }}
              </text>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 下方教室结果区 -->
      <view class="flex-1 flex flex-col min-h-0">
        <!-- 局部加载中（不销毁顶部筛选栏） -->
        <view v-if="listLoading" class="flex-1 flex flex-col items-center justify-center gap-2.5 p-6">
          <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin"></view>
          <text class="text-xs text-fg-muted">正在查询空教室...</text>
        </view>

        <!-- 列表请求失败（带重试） -->
        <view v-else-if="listError" class="flex-1 p-4">
          <view class="bg-surface rounded-2xl p-8 text-center shadow-sm">
            <text class="i-lucide-alert-circle text-danger w-10 h-10 block mx-auto mb-2.5"></text>
            <text class="text-fg font-medium text-sm block">{{ listError }}</text>
            <text class="text-fg-subtle text-xs mt-1 block">可点击下方按钮重新查询</text>
            <view
              @tap="fetchRooms"
              class="mt-4 inline-flex items-center gap-1.5 bg-brand text-white px-4 py-2 rounded-xl text-xs font-medium active:opacity-90"
            >
              <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
              <text>重新查询</text>
            </view>
          </view>
        </view>

        <!-- 无可查询教室 -->
        <view v-else-if="buildings.length === 0" class="flex-1 p-4">
          <view class="bg-surface rounded-2xl p-8 text-center shadow-sm">
            <text class="i-lucide-door-closed text-fg-subtle w-10 h-10 block mx-auto mb-3"></text>
            <text class="text-fg-muted text-sm block">这个范围没有可查询教室</text>
            <text class="text-fg-subtle text-xs mt-1 block">试试换个校区或楼栋</text>
          </view>
        </view>

        <!-- 当前楼栋精简信息条 + 左右滑动教室网格 -->
        <view v-else class="flex-1 flex flex-col min-h-0">
          <view class="px-4 pt-3 pb-1.5 flex items-center justify-between gap-2 shrink-0">
            <view class="flex items-center gap-1.5 min-w-0 flex-1">
              <text class="text-base font-semibold text-fg truncate">
                {{ currentBuilding.campus }} · {{ currentBuilding.building }}
              </text>
              <text v-if="buildings.length > 1" class="text-xs text-fg-subtle shrink-0 tabular-nums">
                {{ buildingPage + 1 }}/{{ buildings.length }}
              </text>
            </view>
            <view class="flex items-center gap-3 shrink-0">
              <view class="flex items-center gap-1">
                <view class="w-2 h-2 rounded-full bg-success"></view>
                <text class="text-xs text-fg font-medium tabular-nums">{{ currentBuilding.emptyCount }} 空闲</text>
              </view>
              <view class="flex items-center gap-1">
                <view class="w-2 h-2 rounded-full bg-fg-subtle"></view>
                <text class="text-xs text-fg-muted tabular-nums">{{ currentBuilding.occupiedCount }} 占用</text>
              </view>
            </view>
          </view>

          <view class="flex-1 h-[1px] min-h-0">
            <swiper
              class="h-full"
              style="height: 100%;"
              :current="buildingPage"
              :autoplay="false"
              @change="onBuildingSwiperChange"
            >
              <swiper-item
                v-for="(item, idx) in buildings"
                :key="item.key"
              >
                <scroll-view v-if="Math.abs(idx - buildingPage) <= 1" :scroll-y="true" class="h-full">
                  <view
                    class="px-4 pt-1.5 flex flex-col gap-3.5"
                    style="padding-bottom: calc(20px + env(safe-area-inset-bottom));"
                  >
                    <view v-if="isHoliday" class="bg-warning-soft rounded-xl px-3.5 py-2.5">
                      <text class="text-warning text-xs">当前不在学期周内，结果按所选周次显示</text>
                    </view>

                    <view v-if="onlyEmpty && item.emptyCount === 0" class="bg-surface rounded-2xl py-12 px-6 text-center shadow-sm">
                      <text class="i-lucide-door-closed text-fg-subtle w-10 h-10 block mx-auto mb-2.5"></text>
                      <text class="text-fg-muted text-sm block font-medium">该楼栋此时段暂无空闲教室</text>
                      <text class="text-fg-subtle text-xs mt-1 block">可点上方其他楼栋标签切换，或关闭“只看空闲”</text>
                    </view>

                    <template v-else>
                      <view
                        v-for="floor in item.floors"
                        :key="`${item.key}-${floor.key}`"
                        class="bg-surface rounded-2xl px-3.5 py-3 shadow-sm flex flex-col gap-2.5"
                      >
                        <view class="flex items-center justify-between">
                          <text class="text-base font-semibold text-fg">{{ floor.label }}</text>
                          <text class="text-xs text-fg-subtle tabular-nums">
                            {{ onlyEmpty ? `${floor.emptyCount} 间空闲` : `${floor.emptyCount}/${floor.totalCount} 空闲` }}
                          </text>
                        </view>

                        <view
                          v-if="onlyEmpty && floor.emptyCount === 0"
                          class="py-2.5 px-3 rounded-lg bg-surface-muted text-center"
                        >
                          <text class="text-xs text-fg-subtle">该层此时段无空闲教室</text>
                        </view>

                        <view v-else class="grid grid-cols-4 gap-2">
                          <view
                            v-for="room in (onlyEmpty ? floor.emptyRooms : floor.rooms)"
                            :key="room.id || room.name"
                            class="rounded-xl py-2 px-1 text-center active:scale-95 transition-transform flex flex-col items-center justify-center"
                            :class="room.is_empty
                              ? 'bg-success-soft text-success'
                              : 'bg-surface-muted text-fg-subtle'"
                            @tap="onRoomTap(room)"
                          >
                            <text class="block text-sm font-semibold tracking-wide truncate max-w-full tabular-nums">
                              {{ room.shortName }}
                            </text>
                          </view>
                        </view>
                      </view>
                    </template>
                  </view>
                </scroll-view>
              </swiper-item>
            </swiper>
          </view>
        </view>
      </view>

      <!-- 教室详情弹窗（含今日 1~5 节全天排课时间轴） -->
      <AppModal
        v-if="selectedRoom"
        sheet
        :title="selectedRoom.campus ? `${selectedRoom.campus} · ${selectedRoom.name}` : selectedRoom.name"
        :subtitle="timeSummary"
        @close="closeRoomModal"
      >
        <template #actions>
          <view
            class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-muted active:bg-line text-xs text-fg-muted"
            @tap="copyText(selectedRoom.name, '教室名')"
          >
            <text class="i-lucide-copy w-3.5 h-3.5"></text>
            <text>复制</text>
          </view>
        </template>

        <template #default>
          <scroll-view :scroll-y="true" style="max-height: 70vh;" :enhanced="true" :show-scrollbar="false">
            <view class="p-4 flex flex-col gap-3.5">
              <!-- 当前查询范围结论卡 -->
              <view
                class="rounded-xl p-3.5 flex items-start gap-3"
                :class="selectedRoom.is_empty ? 'bg-success-soft' : 'bg-surface-muted'"
              >
                <view
                  class="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  :class="selectedRoom.is_empty ? 'bg-surface text-success' : 'bg-surface text-fg-muted'"
                >
                  <text :class="selectedRoom.is_empty ? 'i-lucide-sparkles w-4 h-4' : 'i-lucide-book-open w-4 h-4'"></text>
                </view>
                <view class="flex-1 min-w-0">
                  <text
                    class="block text-sm font-semibold"
                    :class="selectedRoom.is_empty ? 'text-success' : 'text-fg'"
                  >
                    {{ selectedRoom.is_empty ? '当前查询范围全程空闲' : '当前查询范围有排课' }}
                  </text>
                  <text
                    v-if="roomStayHint"
                    class="block text-xs mt-1 leading-relaxed"
                    :class="roomStayHint.tone === 'warning' ? 'text-warning font-medium' : (selectedRoom.is_empty ? 'text-success' : 'text-fg-muted')"
                  >
                    {{ roomStayHint.text }}
                  </text>
                  <text
                    v-else-if="selectedRoom.is_empty"
                    class="block text-xs text-success mt-1"
                  >
                    {{ periods.length > 1 ? `连续 ${periods.length} 大节无排课，适合自习` : '当前时段无排课记录' }}
                  </text>
                </view>
              </view>

              <!-- 单节占用时的详细课程卡片（保留班级/周次等完整信息） -->
              <view
                v-if="!selectedRoom.is_empty && periods.length === 1 && selectedOfferings.length > 0"
                class="bg-page rounded-xl p-3.5 flex flex-col gap-2"
              >
                <view v-if="selectedOfferings.length > 1" class="flex flex-wrap gap-1.5 mb-1">
                  <view
                    v-for="(item, index) in selectedOfferings"
                    :key="item.id || index"
                    class="px-2.5 py-1 rounded-full text-xs"
                    :class="currentOfferingIndex === index
                      ? 'bg-brand text-white font-medium'
                      : 'bg-surface text-fg-muted'"
                    @tap="currentOfferingIndex = index"
                  >
                    {{ item.course_name || `课程${index + 1}` }}
                  </view>
                </view>

                <view v-if="currentOffering.course_name" class="flex items-start justify-between gap-2">
                  <text class="text-xs text-fg-subtle shrink-0">课程</text>
                  <text class="text-xs text-fg font-medium text-right" :user-select="true">
                    {{ currentOffering.course_name }}
                  </text>
                </view>
                <view v-if="currentOffering.teacher_text" class="flex items-start justify-between gap-2">
                  <text class="text-xs text-fg-subtle shrink-0">教师</text>
                  <text class="text-xs text-fg text-right" :user-select="true">
                    {{ currentOffering.teacher_text }}
                  </text>
                </view>
                <view v-if="currentOffering.week_text" class="flex items-start justify-between gap-2">
                  <text class="text-xs text-fg-subtle shrink-0">周次</text>
                  <text class="text-xs text-fg text-right">{{ currentOffering.week_text }}</text>
                </view>
                <view v-if="currentOffering.class_names && currentOffering.class_names.length" class="flex items-start justify-between gap-2">
                  <text class="text-xs text-fg-subtle shrink-0">班级</text>
                  <text class="text-xs text-fg text-right">{{ currentOffering.class_names.join('、') }}</text>
                </view>
              </view>

              <!-- 今日 1~5 节全天排课时间轴 -->
              <view class="flex flex-col gap-2">
                <view class="flex items-center justify-between">
                  <text class="text-xs font-semibold text-fg">
                    {{ weekdayDisplay }}全天排课（1–5大节）
                  </text>
                  <text v-if="roomDayLoading" class="text-xs text-fg-subtle">加载中...</text>
                </view>

                <view v-if="roomDayLoading" class="py-6 text-center bg-page rounded-xl">
                  <view class="w-5 h-5 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-2"></view>
                  <text class="text-xs text-fg-subtle">正在查询全天排课...</text>
                </view>

                <view v-else-if="roomDayError" class="py-5 px-4 text-center bg-page rounded-xl">
                  <text class="text-xs text-fg-muted block">{{ roomDayError }}</text>
                  <view
                    @tap="loadRoomDaySchedule(selectedRoom)"
                    class="mt-2.5 inline-block px-3 py-1 rounded-lg bg-brand-soft text-brand text-xs font-medium"
                  >
                    重试
                  </view>
                </view>

                <view v-else class="flex flex-col gap-1.5">
                  <view
                    v-for="p in [1, 2, 3, 4, 5]"
                    :key="p"
                    class="px-3 py-2.5 rounded-xl flex items-center justify-between gap-2"
                    :class="getDayRowClass(p)"
                  >
                    <view class="flex items-center gap-2.5 min-w-0 flex-1">
                      <view
                        class="w-2 h-2 rounded-full shrink-0"
                        :class="roomDaySchedule[p]?.isEmpty ? 'bg-success' : 'bg-fg-subtle'"
                      ></view>
                      <view class="min-w-0 flex-1">
                        <view class="flex items-center gap-1.5">
                          <text class="text-xs font-semibold text-fg shrink-0">第{{ p }}节</text>
                          <text class="text-xs text-fg-subtle tabular-nums shrink-0">{{ TIME_SLOTS[p] }}</text>
                          <text
                            v-if="periods.includes(p)"
                            class="text-xs text-brand font-medium shrink-0"
                          >
                            · 当前
                          </text>
                        </view>
                        <text
                          v-if="!roomDaySchedule[p]?.isEmpty && roomDaySchedule[p]?.offerings?.[0]?.course_name"
                          class="text-xs text-fg-muted mt-0.5 block truncate"
                        >
                          {{ roomDaySchedule[p].offerings[0].course_name }}
                          <text v-if="roomDaySchedule[p].offerings[0].teacher_text">
                            · {{ roomDaySchedule[p].offerings[0].teacher_text }}
                          </text>
                        </text>
                        <text
                          v-else-if="roomDaySchedule[p]?.isEmpty"
                          class="text-xs text-success mt-0.5 block"
                        >
                          空闲无课
                        </text>
                        <text v-else class="text-xs text-fg-muted mt-0.5 block">
                          有排课
                        </text>
                      </view>
                    </view>

                    <text
                      class="text-xs px-2 py-0.5 rounded-md font-medium shrink-0"
                      :class="roomDaySchedule[p]?.isEmpty
                        ? 'bg-success-soft text-success'
                        : 'bg-surface text-fg-muted'"
                    >
                      {{ roomDaySchedule[p]?.isEmpty ? '空闲' : '上课' }}
                    </text>
                  </view>
                </view>
              </view>

              <view
                class="w-full py-2.5 px-3 rounded-xl bg-surface-muted text-center active:opacity-80 flex items-center justify-center gap-1.5 text-xs text-fg-muted font-medium"
                @tap="openPeriodModalFromRoom"
              >
                <text class="i-lucide-calendar-range w-3.5 h-3.5"></text>
                <text>调整查询节次范围</text>
              </view>
            </view>
          </scroll-view>
        </template>
      </AppModal>

      <!-- 节次范围选择面板 (BottomSheet) -->
      <AppModal
        v-if="showPeriodModal"
        sheet
        title="选择节次范围"
        subtitle="支持快捷时段或跨节次连续空闲查询"
        @close="showPeriodModal = false"
      >
        <template #default>
          <scroll-view :scroll-y="true" style="max-height: 62vh;">
            <view class="px-4 py-3 flex flex-col gap-3">
              <!-- 快捷时段胶囊 -->
              <view class="flex flex-col gap-1.5">
                <text class="text-xs text-fg-subtle font-medium">快捷时段</text>
                <view class="flex flex-wrap gap-2">
                  <view
                    v-for="preset in periodPresets"
                    :key="preset.label"
                    @tap="applyPeriodPreset(preset)"
                    :class="[
                      'px-3 h-7 rounded-full text-xs flex items-center transition-colors',
                      isPresetActive(preset)
                        ? 'bg-brand text-white font-medium'
                        : 'bg-surface-muted text-fg-muted active:bg-line'
                    ]"
                  >
                    <text class="leading-none">{{ preset.label }}</text>
                  </view>
                </view>
              </view>

              <!-- 5大节可视化点选 -->
              <view class="flex flex-col gap-2">
                <view class="flex items-center justify-between gap-2">
                  <text class="text-xs text-fg-subtle font-medium">自定义起止节次</text>
                  <text class="text-xs text-brand font-medium" v-if="selectionStep === 1">
                    再点一节选结束，或直接确定
                  </text>
                  <text class="text-xs text-fg-subtle" v-else>
                    点一节查单节，点两节查连空
                  </text>
                </view>

                <view class="flex flex-col gap-1.5">
                  <view
                    v-for="p in [1, 2, 3, 4, 5]"
                    :key="p"
                    class="flex items-center justify-between px-3.5 py-2.5 rounded-xl border transition-colors"
                    :class="getPeriodItemClass(p)"
                    @tap="handlePeriodSelect(p)"
                  >
                    <view class="flex items-center gap-3">
                      <view
                        class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold tabular-nums"
                        :class="isPeriodInTempRange(p)
                          ? 'bg-brand text-white'
                          : 'bg-surface-muted text-fg-muted'"
                      >
                        {{ p }}
                      </view>
                      <view>
                        <text
                          class="text-sm font-semibold block"
                          :class="isPeriodInTempRange(p) ? 'text-brand' : 'text-fg'"
                        >
                          第{{ p }}节
                        </text>
                        <text class="text-xs block mt-0.5 text-fg-muted tabular-nums">
                          {{ TIME_SLOTS[p] }}
                        </text>
                      </view>
                    </view>

                    <view class="flex items-center">
                      <text
                        v-if="p === tempStartPeriod && selectionStep === 1"
                        class="text-xs font-medium px-2 py-0.5 rounded-md bg-brand text-white"
                      >
                        起始
                      </text>
                      <text
                        v-else-if="p === tempStartPeriod && p === tempEndPeriod"
                        class="text-xs font-medium px-2 py-0.5 rounded-md bg-brand text-white"
                      >
                        单节
                      </text>
                      <text
                        v-else-if="p === tempStartPeriod"
                        class="text-xs font-medium px-2 py-0.5 rounded-md bg-brand text-white"
                      >
                        起始
                      </text>
                      <text
                        v-else-if="p === tempEndPeriod"
                        class="text-xs font-medium px-2 py-0.5 rounded-md bg-brand text-white"
                      >
                        结束
                      </text>
                      <text
                        v-else-if="p > tempStartPeriod && p < tempEndPeriod"
                        class="text-xs text-brand font-medium px-2 py-0.5"
                      >
                        连续
                      </text>
                      <text v-else class="text-xs text-fg-subtle">
                        {{ p <= 2 ? '上午' : (p <= 4 ? '下午' : '晚上') }}
                      </text>
                    </view>
                  </view>
                </view>
              </view>
            </view>
          </scroll-view>
        </template>

        <template #footer>
          <view class="min-w-0 pr-3 flex-1">
            <text class="block text-xs text-fg-muted">已选范围</text>
            <text class="block text-sm font-semibold text-fg mt-0.5 truncate">
              {{ tempPeriodSummary }}
            </text>
          </view>
          <view
            class="px-6 py-2.5 rounded-xl bg-brand text-white text-sm font-medium shrink-0 active:opacity-90 shadow-sm"
            @tap="confirmPeriodRange"
          >
            确定查询
          </view>
        </template>
      </AppModal>
    </template>
  </view>
</template>

<script setup>
import AppModal from '../../components/AppModal.vue'
import { useThemePage } from '../../composables/useThemePage'
import { useAuthStore } from '../../stores/auth'
import ScheduleNotOpen from '../../components/ScheduleNotOpen.vue'
import {
  copyText,
  groupBuildingFloors,
  inferCurrentPeriod,
  mergeMultiPeriodRooms,
  roomIsEmpty,
  toSlot,
  useScheduleIndex,
} from '../../composables/useScheduleIndex'
import { TIME_SLOTS } from '../../utils/constants'
import { computed, onMounted, ref, shallowRef } from 'vue'
import Taro from '@tarojs/taro'
import { scheduleIndexAPI } from '../../api'

const themeStore = useThemePage()
const authStore = useAuthStore()

const STORAGE_LAST_CAMPUS = 'empty_classroom_last_campus'
const STORAGE_ONLY_EMPTY = 'empty_classroom_only_empty'

const CAMPUS_SHORT_NAMES = {
  三江东园: '东园',
  三江西园: '西园',
  红旗校区: '红旗',
  南昌校区: '南昌',
  黄金校区: '黄金',
}

const {
  isSemesterOpen,
  checkSemesterStatus,
  semester,
  isHoliday,
  campuses,
  weekDisplay,
  weekdayDisplay,
  periodDisplay,
  campusDisplay,
  buildingDisplay,
  weekIndex,
  weekdayIndex,
  campusIndex,
  buildingIndex,
  weekLabels,
  weekdayLabels,
  campusLabels,
  buildingLabels,
  timeSummary,
  isAtNow,
  week,
  weekday,
  period,
  startPeriod,
  endPeriod,
  periods,
  setPeriodRange,
  campus,
  building,
  loadMeta,
  applyNow,
  onWeekChange,
  onWeekdayChange,
  onCampusChange,
  onBuildingChange,
} = useScheduleIndex({ requireSlot: true })

const initialLoading = ref(true)
const listLoading = ref(false)
const pageError = ref('')
const listError = ref('')
const rooms = shallowRef([])
const emptyCount = ref(0)
const occupiedCount = ref(0)
const buildingPage = ref(0)
const selectedRoom = ref(null)
const currentOfferingIndex = ref(0)
const onlyEmpty = ref(false)
const roomDayLoading = ref(false)
const roomDayError = ref('')
const roomDaySchedule = ref({})

let fetchSeq = 0
let roomDaySeq = 0
let initialLoaded = false

// 短期内存缓存（3分钟），加速多节次跨度查询、往返切换与单教室全天排课查询
const roomQueryCache = new Map()
const ROOM_CACHE_TTL = 3 * 60 * 1000

const buildCacheKey = (params) => (
  `${params.semester}|${params.week}|${params.slot}|${params.campus || ''}|${params.building || ''}`
)

const getFreshCache = (params) => {
  const cached = roomQueryCache.get(buildCacheKey(params))
  if (cached && Date.now() - cached.time < ROOM_CACHE_TTL) {
    return cached.data
  }
  return null
}

const getCachedOrFetchSlot = async (params, p) => {
  const cachedData = getFreshCache(params)
  if (cachedData) {
    return { ...cachedData, period: p }
  }

  const res = await scheduleIndexAPI.getEmptyClassrooms(params)
  roomQueryCache.set(buildCacheKey(params), {
    data: res,
    time: Date.now(),
  })
  return { ...res, period: p }
}

const findRoomInResult = (res, targetRoom) => {
  const list = Array.isArray(res?.list) ? res.list : []
  return list.find((item) => (
    (targetRoom.id && item.id === targetRoom.id)
    || (item.campus === targetRoom.campus && item.building === targetRoom.building && item.name === targetRoom.name)
  )) || null
}

// 节次范围选择面板状态
const showPeriodModal = ref(false)
const tempStartPeriod = ref(1)
const tempEndPeriod = ref(1)
const selectionStep = ref(0)

const periodPresets = computed(() => {
  const nowP = inferCurrentPeriod()
  const presets = [
    { label: '上午 1–2节', start: 1, end: 2 },
    { label: '下午 3–4节', start: 3, end: 4 },
    { label: nowP === 5 ? '晚上 5节(当前)' : '晚上 5节', start: 5, end: 5 },
    { label: '全天 1–5节', start: 1, end: 5 },
  ]
  if (nowP !== 5) {
    presets.unshift({ label: `当前第${nowP}节`, start: nowP, end: nowP })
  }
  return presets
})

const isPresetActive = (preset) => (
  tempStartPeriod.value === preset.start && tempEndPeriod.value === preset.end
)

const applyPeriodPreset = (preset) => {
  tempStartPeriod.value = preset.start
  tempEndPeriod.value = preset.end
  selectionStep.value = 0
}

const openPeriodModal = () => {
  tempStartPeriod.value = startPeriod.value || period.value || 1
  tempEndPeriod.value = endPeriod.value || tempStartPeriod.value
  selectionStep.value = 0
  showPeriodModal.value = true
}

const openPeriodModalFromRoom = () => {
  closeRoomModal()
  openPeriodModal()
}

const handlePeriodSelect = (p) => {
  if (selectionStep.value === 0) {
    tempStartPeriod.value = p
    tempEndPeriod.value = p
    selectionStep.value = 1
  } else {
    if (p >= tempStartPeriod.value) {
      tempEndPeriod.value = p
    } else {
      tempEndPeriod.value = tempStartPeriod.value
      tempStartPeriod.value = p
    }
    selectionStep.value = 0
  }
}

const isPeriodInTempRange = (p) => (
  p >= tempStartPeriod.value && p <= tempEndPeriod.value
)

const getPeriodItemClass = (p) => {
  if (p === tempStartPeriod.value || p === tempEndPeriod.value) {
    return 'bg-brand-soft border-brand'
  }
  if (p > tempStartPeriod.value && p < tempEndPeriod.value) {
    return 'bg-brand-soft border-line'
  }
  return 'bg-surface border-line'
}

const tempPeriodSummary = computed(() => {
  const s = tempStartPeriod.value
  const e = tempEndPeriod.value
  if (s === e) {
    return `第${s}节 (${TIME_SLOTS[s]})`
  }
  const startT = TIME_SLOTS[s]?.split('-')[0]
  const endT = TIME_SLOTS[e]?.split('-')[1]
  return `第${s}–${e}节 (${startT}–${endT} · 共${e - s + 1}节课)`
})

const confirmPeriodRange = async () => {
  setPeriodRange(tempStartPeriod.value, tempEndPeriod.value)
  showPeriodModal.value = false
  await fetchRooms({ preserveBuilding: true })
}

const toggleOnlyEmpty = () => {
  onlyEmpty.value = !onlyEmpty.value
  try {
    Taro.setStorageSync(STORAGE_ONLY_EMPTY, onlyEmpty.value)
  } catch (err) {
    console.warn('保存只看空闲偏好失败:', err)
  }
}

// 按空闲教室数降序、总教室数降序排序，避免边缘单间楼排在首屏第一位
const buildings = computed(() => {
  const grouped = groupBuildingFloors(rooms.value)
  return grouped.sort((a, b) => {
    if (b.emptyCount !== a.emptyCount) return b.emptyCount - a.emptyCount
    const totalDiff = (b.emptyCount + b.occupiedCount) - (a.emptyCount + a.occupiedCount)
    if (totalDiff !== 0) return totalDiff
    return String(a.key).localeCompare(String(b.key), 'zh')
  })
})

const currentBuilding = computed(() => (
  buildings.value[buildingPage.value] || { campus: '', building: '', emptyCount: 0, occupiedCount: 0, floors: [] }
))

const buildingChipScrollId = computed(() => `bchip-${buildingPage.value}`)

const formatBuildingChipLabel = (item) => {
  if (campus.value) return item.building
  const shortCampus = CAMPUS_SHORT_NAMES[item.campus] || item.campus
  return shortCampus ? `${shortCampus}·${item.building}` : item.building
}

const selectedOfferings = computed(() => {
  const list = selectedRoom.value?.offerings
  return Array.isArray(list) ? list : []
})

const currentOffering = computed(() => (
  selectedOfferings.value[currentOfferingIndex.value] || {}
))

const clockRangeText = computed(() => {
  const s = startPeriod.value || period.value
  const e = endPeriod.value || s
  if (!s) return ''
  if (s === e) return TIME_SLOTS[s] || ''
  const startT = TIME_SLOTS[s]?.split('-')[0]
  const endT = TIME_SLOTS[e]?.split('-')[1]
  return startT && endT ? `${startT}–${endT}` : ''
})

const listHint = computed(() => {
  if (listLoading.value) return '正在查询教室...'
  const countLabel = periods.value.length > 1
    ? `共 ${emptyCount.value} 间连空`
    : `共 ${emptyCount.value} 间空闲`
  return clockRangeText.value ? `${clockRangeText.value} · ${countLabel}` : countLabel
})

// 基于全天 1~5 节排课生成“接下来能否继续自习”提示
const roomStayHint = computed(() => {
  if (!selectedRoom.value || roomDayLoading.value || roomDayError.value) return null
  const schedule = roomDaySchedule.value
  if (!schedule || Object.keys(schedule).length === 0) return null

  const lastQueried = periods.value[periods.value.length - 1] || 1
  if (!selectedRoom.value.is_empty) {
    const freePeriods = [1, 2, 3, 4, 5].filter((p) => schedule[p]?.isEmpty)
    if (freePeriods.length === 0) {
      return { tone: 'muted', text: `${weekdayDisplay.value}全天 1–5 节均有排课` }
    }
    return {
      tone: 'muted',
      text: `${weekdayDisplay.value}空闲节次：第 ${freePeriods.join('、')} 节`,
    }
  }

  if (lastQueried >= 5) {
    return { tone: 'success', text: '今日最后一节，可安心自习至 20:35' }
  }

  const nextP = lastQueried + 1
  if (!schedule[nextP]?.isEmpty) {
    const nextStart = TIME_SLOTS[nextP]?.split('-')[0] || ''
    return {
      tone: 'warning',
      text: `注意：下一节（第${nextP}节 ${nextStart}）有排课`,
    }
  }

  let endFree = nextP
  while (endFree < 5 && schedule[endFree + 1]?.isEmpty) {
    endFree += 1
  }
  const endClock = TIME_SLOTS[endFree]?.split('-')[1] || ''
  if (endFree === 5) {
    return {
      tone: 'success',
      text: `今日后续全天无课，可连坐至 ${endClock}`,
    }
  }
  return {
    tone: 'success',
    text: `后续第 ${nextP}–${endFree} 节也空闲，可自习至 ${endClock}`,
  }
})

const getDayRowClass = (p) => {
  const isCurrent = periods.value.includes(p)
  const isEmpty = roomDaySchedule.value[p]?.isEmpty
  if (isCurrent && isEmpty) return 'bg-success-soft border border-success'
  if (isCurrent) return 'bg-surface-muted border border-brand'
  return 'bg-page'
}

const loadRoomDaySchedule = async (targetRoom) => {
  if (!targetRoom || !semester.value || !weekday.value) return
  const seq = ++roomDaySeq
  roomDayLoading.value = true
  roomDayError.value = ''
  roomDaySchedule.value = {}

  try {
    const daySlots = [1, 2, 3, 4, 5]
    const results = await Promise.all(
      daySlots.map(async (p) => {
        const pSlot = toSlot(weekday.value, p)
        // 优先复用已命中的单楼栋 / 同校区 / 全校缓存，避免重复请求
        const candidates = [
          { semester: semester.value, week: week.value, slot: pSlot, campus: targetRoom.campus, building: targetRoom.building },
          { semester: semester.value, week: week.value, slot: pSlot, campus: targetRoom.campus, building: '' },
          { semester: semester.value, week: week.value, slot: pSlot, campus: '', building: '' },
        ]
        for (const params of candidates) {
          const cached = getFreshCache(params)
          if (cached) {
            const matched = findRoomInResult(cached, targetRoom)
            if (matched) {
              return { period: p, room: matched }
            }
          }
        }

        const fetched = await getCachedOrFetchSlot(candidates[0], p)
        return { period: p, room: findRoomInResult(fetched, targetRoom) }
      })
    )

    if (seq !== roomDaySeq) return

    const map = {}
    results.forEach(({ period: p, room }) => {
      const offerings = Array.isArray(room?.offerings) ? room.offerings : []
      map[p] = {
        period: p,
        isEmpty: room ? roomIsEmpty(room) : true,
        offerings,
      }
    })
    roomDaySchedule.value = map
  } catch (error) {
    if (seq !== roomDaySeq) return
    console.error('load room full-day schedule error', error)
    roomDayError.value = '全天排课加载失败'
  } finally {
    if (seq === roomDaySeq) {
      roomDayLoading.value = false
    }
  }
}

const fetchRooms = async ({ preserveBuilding = false } = {}) => {
  if (!isSemesterOpen.value) {
    rooms.value = []
    emptyCount.value = 0
    occupiedCount.value = 0
    listLoading.value = false
    return
  }

  if (!semester.value || !weekday.value || !periods.value.length) {
    rooms.value = []
    emptyCount.value = 0
    occupiedCount.value = 0
    listLoading.value = false
    listError.value = '暂无学期课表信息'
    return
  }

  const previousBuildingKey = preserveBuilding ? currentBuilding.value?.key : ''
  const seq = ++fetchSeq
  listLoading.value = true
  listError.value = ''

  try {
    const currentPeriods = [...periods.value]
    const requests = currentPeriods.map((p) => {
      const pSlot = toSlot(weekday.value, p)
      const params = {
        semester: semester.value,
        week: week.value,
        slot: pSlot,
        campus: campus.value,
        building: building.value,
      }
      return getCachedOrFetchSlot(params, p)
    })

    const results = await Promise.all(requests)
    if (seq !== fetchSeq) return

    const merged = mergeMultiPeriodRooms(results)
    rooms.value = merged.list
    emptyCount.value = merged.emptyCount
    occupiedCount.value = merged.occupiedCount

    if (previousBuildingKey) {
      const nextIdx = buildings.value.findIndex((b) => b.key === previousBuildingKey)
      buildingPage.value = nextIdx >= 0 ? nextIdx : 0
    } else {
      buildingPage.value = 0
    }
  } catch (error) {
    if (seq !== fetchSeq) return
    console.error('fetch empty classrooms error', error)
    rooms.value = []
    emptyCount.value = 0
    occupiedCount.value = 0
    listError.value = error?.statusMessage || '空教室查询失败，请稍后重试'
  } finally {
    if (seq === fetchSeq) listLoading.value = false
  }
}

const selectBuildingPage = (idx) => {
  if (idx < 0 || idx >= buildings.value.length) return
  buildingPage.value = idx
}

const onBuildingSwiperChange = (event) => {
  buildingPage.value = Number(event?.detail?.current) || 0
}

const onRoomTap = (room) => {
  if (!room) return
  selectedRoom.value = room
  currentOfferingIndex.value = 0
  loadRoomDaySchedule(room)
}

const closeRoomModal = () => {
  roomDaySeq += 1
  selectedRoom.value = null
  roomDayLoading.value = false
  roomDayError.value = ''
  roomDaySchedule.value = {}
}

const handleWeekChange = async (event) => {
  onWeekChange(event)
  await fetchRooms({ preserveBuilding: true })
}

const handleWeekdayChange = async (event) => {
  onWeekdayChange(event)
  await fetchRooms({ preserveBuilding: true })
}

const handleCampusChange = async (event) => {
  onCampusChange(event)
  try {
    Taro.setStorageSync(STORAGE_LAST_CAMPUS, campus.value)
  } catch (err) {
    console.warn('保存校区偏好失败:', err)
  }
  await fetchRooms({ preserveBuilding: false })
}

const handleBuildingChange = async (event) => {
  onBuildingChange(event)
  await fetchRooms({ preserveBuilding: false })
}

const resetToNow = async () => {
  applyNow()
  await fetchRooms({ preserveBuilding: true })
}

const restoreUserPreferences = () => {
  try {
    const savedOnlyEmpty = Taro.getStorageSync(STORAGE_ONLY_EMPTY)
    if (typeof savedOnlyEmpty === 'boolean') {
      onlyEmpty.value = savedOnlyEmpty
    }
  } catch (err) {
    console.warn('读取只看空闲偏好失败:', err)
  }

  try {
    const savedCampus = Taro.getStorageSync(STORAGE_LAST_CAMPUS)
    if (savedCampus && campuses.value.some((c) => c.campus === savedCampus)) {
      campus.value = savedCampus
    }
  } catch (err) {
    console.warn('读取上次选择校区失败:', err)
  }
}

const reloadPage = async () => {
  if (!authStore.isLoggedIn) {
    initialLoading.value = false
    return
  }
  initialLoaded = true
  initialLoading.value = true
  pageError.value = ''
  listError.value = ''
  try {
    const [status] = await Promise.all([
      checkSemesterStatus(),
      loadMeta(),
    ])
    if (!status?.isOpen) {
      initialLoading.value = false
      return
    }
    restoreUserPreferences()
    initialLoading.value = false
    await fetchRooms({ preserveBuilding: false })
  } catch (error) {
    pageError.value = error?.statusMessage || error?.message || '课表信息加载失败'
    initialLoading.value = false
  }
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

onMounted(async () => {
  await reloadPage()
})

Taro.useDidShow(() => {
  if (authStore.isLoggedIn && !initialLoaded) {
    reloadPage()
  }
})

Taro.useShareAppMessage(() => ({
  title: '空教室实时查询 - 江理一起来学',
  path: '/pages/empty-classroom/index',
}))

Taro.useShareTimeline(() => ({
  title: '空教室实时查询 - 江理一起来学',
}))
</script>
