<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <config-image-view
    :field="PAGE_IMAGE_FIELD.graduation"
    title="一图看懂（2025年修订）"
    icon="i-lucide-image"
    login-title="登录后查看毕业条件"
    footnote="依据《江西理工大学学士学位授予工作办法（2025年修订）》及第二课堂说明整理，具体以官方文件为准"
  >
    <template #header>
      <!-- 毕业证条件 -->
      <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-3">
        <view class="flex items-center justify-between gap-2">
          <view class="flex items-center gap-1.5 min-w-0">
            <text class="i-lucide-award w-4 h-4 text-brand shrink-0"></text>
            <text class="text-sm font-semibold text-fg">毕业证条件</text>
          </view>
          <view class="h-6 px-2.5 rounded-full bg-brand-soft text-brand text-xs font-medium shrink-0 flex items-center">
            <text class="leading-none">无学分积欠</text>
          </view>
        </view>

        <view class="grid grid-cols-2 gap-2">
          <view
            v-for="item in creditItems"
            :key="item.label"
            class="bg-surface-muted rounded-xl px-3 py-2 flex flex-col gap-0.5"
          >
            <text class="text-xs text-fg-subtle">{{ item.label }}</text>
            <text class="text-sm font-medium text-fg">{{ item.value }}</text>
          </view>
        </view>

        <view class="bg-brand-soft rounded-xl px-3.5 py-2.5 flex flex-col gap-1">
          <view class="flex items-center gap-1.5">
            <text class="i-lucide-info w-3.5 h-3.5 text-brand shrink-0"></text>
            <text class="text-xs font-medium text-brand">不同年级素质 / 实践学分对照</text>
          </view>
          <text class="text-xs text-fg-muted leading-relaxed">
            • 2025 级及以后：须修满第二课堂 6 学分（六大必修模块各 1 分，每学期至少 1 分，详见下方指南）。
          </text>
          <text class="text-xs text-fg-muted leading-relaxed">
            • 2024 级及以前：按原培养方案修满综合素质 3 分 + 创新创业实践 2 分（超出要求的双创学分可认定为综素学分）。
          </text>
          <text class="text-xs text-fg-subtle leading-relaxed">
            具体学分要求均以本年级专业培养方案为准。
          </text>
        </view>

        <view class="bg-warning-soft rounded-xl px-3.5 py-2.5 flex flex-col gap-1">
          <view class="flex items-center gap-1.5">
            <text class="i-lucide-alert-triangle w-3.5 h-3.5 text-warning shrink-0"></text>
            <text class="text-xs font-medium text-warning">有学分积欠 → 仅发结业证</text>
          </view>
          <text class="text-xs text-fg-muted leading-relaxed">
            结业后一年内，通过返校重修部分课程满足要求后，可申请换发毕业证、学位证。
          </text>
        </view>
      </view>

      <!-- 学士学位证条件 -->
      <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-3">
        <view class="flex items-center justify-between gap-2">
          <view class="flex items-center gap-1.5 min-w-0">
            <text class="i-lucide-graduation-cap w-4 h-4 text-success shrink-0"></text>
            <text class="text-sm font-semibold text-fg">学士学位证条件</text>
          </view>
          <view class="h-6 px-2.5 rounded-full bg-success-soft text-success text-xs font-medium shrink-0 flex items-center">
            <text class="leading-none">平均绩点分 ≥ 70</text>
          </view>
        </view>

        <text class="text-xs text-fg-muted leading-relaxed">
          须先满足无学分积欠（取得毕业资格），且课程平均绩点分达到 70 分及以上（适用 2021 级及之后培养方案全日制本科生）。
        </text>

        <view class="bg-danger-soft rounded-xl px-3.5 py-2.5 flex flex-col gap-2">
          <view class="flex items-center gap-1.5">
            <text class="i-lucide-ban w-3.5 h-3.5 text-danger shrink-0"></text>
            <text class="text-xs font-medium text-danger">以下 4 项不计入学位绩点计算范围</text>
          </view>
          <view class="flex flex-wrap gap-1.5">
            <view
              v-for="item in excludedCourses"
              :key="item"
              class="px-2.5 py-1 rounded-lg bg-surface text-fg text-xs font-medium"
            >
              {{ item }}
            </view>
          </view>
        </view>

        <view class="bg-warning-soft rounded-xl px-3.5 py-2.5 flex flex-col gap-1">
          <view class="flex items-center gap-1.5">
            <text class="i-lucide-alert-triangle w-3.5 h-3.5 text-warning shrink-0"></text>
            <text class="text-xs font-medium text-warning">未满 70 分 → 仅发毕业证</text>
          </view>
          <text class="text-xs text-fg-muted leading-relaxed">
            毕业后一年内返校重修部分课程达标后可申请学位证；或符合下方“低于 70 分替代条件”直接申请。
          </text>
        </view>
      </view>

      <!-- 快捷自查工具 -->
      <view class="grid grid-cols-2 gap-2.5">
        <view
          @tap="goToGpa"
          class="bg-surface rounded-2xl px-3.5 py-3 shadow-sm flex items-center gap-2.5 active:opacity-80"
        >
          <view class="w-9 h-9 rounded-xl bg-brand-soft text-brand flex items-center justify-center shrink-0">
            <text class="i-lucide-calculator w-4 h-4"></text>
          </view>
          <view class="flex-1 min-w-0 flex flex-col gap-0.5">
            <text class="text-sm font-medium text-fg truncate">算平均绩点</text>
            <text class="text-xs text-fg-subtle truncate">核对是否满 70 分</text>
          </view>
        </view>

        <view
          @tap="goToCompetition"
          class="bg-surface rounded-2xl px-3.5 py-3 shadow-sm flex items-center gap-2.5 active:opacity-80"
        >
          <view class="w-9 h-9 rounded-xl bg-warning-soft text-warning flex items-center justify-center shrink-0">
            <text class="i-lucide-trophy w-4 h-4"></text>
          </view>
          <view class="flex-1 min-w-0 flex flex-col gap-0.5">
            <text class="text-sm font-medium text-fg truncate">查学科竞赛</text>
            <text class="text-xs text-fg-subtle truncate">A/B 类竞赛目录</text>
          </view>
        </view>
      </view>

      <!-- 第二课堂 6 学分指南（2025 级起，可折叠） -->
      <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm">
        <view
          @tap="showSecondClass = !showSecondClass"
          class="flex items-center justify-between gap-2 active:opacity-75"
        >
          <view class="flex items-center gap-2.5 min-w-0 flex-1">
            <view class="w-8 h-8 rounded-xl bg-success-soft text-success flex items-center justify-center shrink-0">
              <text class="i-lucide-compass w-4 h-4"></text>
            </view>
            <view class="min-w-0 flex-1 flex flex-col gap-0.5">
              <text class="text-sm font-semibold text-fg">第二课堂 6 学分指南（2025 级起）</text>
              <text class="text-xs text-fg-subtle">六大必修模块 · 入口及打卡避坑</text>
            </view>
          </view>
          <text
            :class="[
              showSecondClass ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down',
              'w-4 h-4 text-fg-subtle shrink-0'
            ]"
          ></text>
        </view>

        <view v-if="showSecondClass" class="mt-3 pt-3 border-t border-line flex flex-col gap-3">
          <!-- 核心指标 -->
          <view class="flex flex-col gap-1">
            <text class="text-xs font-semibold text-fg">毕业硬指标与用途</text>
            <text class="text-xs text-fg-muted leading-relaxed">
              自 2025 级本科生开始，须修满 6 学分（1 学分 = 100 绩点）方可毕业，每学期至少 1 学分（100 绩点），进度差距较大时学院定期预警。
            </text>
            <text class="text-xs text-fg-muted leading-relaxed">
              成绩单采用 1–5 星金属等级评价（1 星达标），由学校统一存入毕业生档案，是综测、评奖评优、推优入党、研究生推免的重要依据。
            </text>
          </view>

          <!-- 六维能力地图 -->
          <view class="flex flex-col gap-2">
            <text class="text-xs font-semibold text-fg">六大必修模块（每个模块 1 学分）</text>
            <view class="grid grid-cols-2 gap-2">
              <view
                v-for="mod in secondClassModules"
                :key="mod.name"
                class="bg-surface-muted rounded-xl px-3 py-2 flex flex-col gap-0.5"
              >
                <view class="flex items-center justify-between gap-1">
                  <text class="text-xs font-semibold text-fg">{{ mod.name }}</text>
                  <text class="text-xs text-brand font-medium shrink-0">{{ mod.tag }}</text>
                </view>
                <text class="text-xs text-fg-subtle">{{ mod.focus }}</text>
              </view>
            </view>
          </view>

          <!-- 两个隐藏通道 -->
          <view class="bg-success-soft rounded-xl px-3.5 py-2.5 flex flex-col gap-1.5">
            <text class="text-xs font-semibold text-success">学分认定特殊通道</text>
            <text class="text-xs text-fg-muted leading-relaxed">
              • 卓越学分直通车：在高水准竞赛中获国奖，或为校园文化作出显著贡献，可予满学分认定。
            </text>
            <text class="text-xs text-fg-muted leading-relaxed">
              • 学分互认：第二课堂高水平实践成果，经规范认定后可换算为第一课堂课程学分与成绩。
            </text>
          </view>

          <!-- 系统入口与打卡避坑 -->
          <view class="bg-surface-muted rounded-xl px-3.5 py-2.5 flex flex-col gap-1.5">
            <view class="flex items-center justify-between gap-2">
              <text class="text-xs font-semibold text-fg">系统入口与使用提醒</text>
              <view
                @tap="copySecondClassUrl"
                class="h-6 px-2 rounded-md bg-surface text-brand text-xs font-medium flex items-center gap-1 active:opacity-75 shrink-0"
              >
                <text class="i-lucide-copy w-3 h-3"></text>
                <text class="leading-none">复制网址</text>
              </view>
            </view>
            <text
              v-for="(tip, idx) in secondClassTips"
              :key="idx"
              class="text-xs text-fg-muted leading-relaxed"
            >
              {{ tip }}
            </text>
          </view>
        </view>
      </view>

      <!-- 绩点低于 70 分仍可申请学位条件（可折叠） -->
      <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm">
        <view
          @tap="showAltRules = !showAltRules"
          class="flex items-center justify-between gap-2 active:opacity-75"
        >
          <view class="flex items-center gap-2.5 min-w-0 flex-1">
            <view class="w-8 h-8 rounded-xl bg-brand-soft text-brand flex items-center justify-center shrink-0">
              <text class="i-lucide-shield-check w-4 h-4"></text>
            </view>
            <view class="min-w-0 flex-1 flex flex-col gap-0.5">
              <text class="text-sm font-semibold text-fg">绩点低于 70 分仍可申请学位条件</text>
              <text class="text-xs text-fg-subtle">考研 / 外语成绩 / 学科竞赛三选一</text>
            </view>
          </view>
          <text
            :class="[
              showAltRules ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down',
              'w-4 h-4 text-fg-subtle shrink-0'
            ]"
          ></text>
        </view>

        <view v-if="showAltRules" class="mt-3 pt-3 border-t border-line flex flex-col gap-3">
          <view
            v-for="rule in altRules"
            :key="rule.title"
            class="flex flex-col gap-1"
          >
            <text class="text-xs font-semibold text-fg">{{ rule.title }}</text>
            <text
              v-for="(line, idx) in rule.lines"
              :key="idx"
              class="text-xs text-fg-muted leading-relaxed"
            >
              {{ line }}
            </text>
          </view>

          <view class="bg-surface-muted rounded-xl px-3 py-2 text-xs text-fg-subtle leading-relaxed">
            满足以上任一条件者，需提供相应证书或其他证明材料，由学院审核并报教务处复核。
          </view>
        </view>
      </view>

      <!-- 辅修学士学位说明（可折叠） -->
      <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm">
        <view
          @tap="showMinorRules = !showMinorRules"
          class="flex items-center justify-between gap-2 active:opacity-75"
        >
          <view class="flex items-center gap-2.5 min-w-0 flex-1">
            <view class="w-8 h-8 rounded-xl bg-surface-muted text-fg-muted flex items-center justify-center shrink-0">
              <text class="i-lucide-layers w-4 h-4"></text>
            </view>
            <view class="min-w-0 flex-1 flex flex-col gap-0.5">
              <text class="text-sm font-semibold text-fg">辅修学士学位关键规定</text>
              <text class="text-xs text-fg-subtle">第八条、第九条 · 不可单授及结业注意</text>
            </view>
          </view>
          <text
            :class="[
              showMinorRules ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down',
              'w-4 h-4 text-fg-subtle shrink-0'
            ]"
          ></text>
        </view>

        <view v-if="showMinorRules" class="mt-3 pt-3 border-t border-line flex flex-col gap-2.5">
          <view
            v-for="rule in minorRules"
            :key="rule.title"
            class="flex flex-col gap-1"
          >
            <text class="text-xs font-semibold text-fg">{{ rule.title }}</text>
            <text class="text-xs text-fg-muted leading-relaxed">{{ rule.desc }}</text>
          </view>
        </view>
      </view>
    </template>
  </config-image-view>
</template>

<script setup>
import { ref } from 'vue'
import Taro from '@tarojs/taro'
import { useThemePage } from '../../composables/useThemePage'
import ConfigImageView from '../../components/ConfigImageView.vue'
import { PAGE_IMAGE_FIELD } from '../../utils/pageImages.js'

const themeStore = useThemePage()
const showSecondClass = ref(false)
const showAltRules = ref(false)
const showMinorRules = ref(false)

const SECOND_CLASS_URL = 'https://ekta.jxust.edu.cn'

const creditItems = [
  { label: '必修课', value: '学分无积欠' },
  { label: '选修课', value: '学分数量达标' },
  { label: '校级公选课', value: '3 学分' },
  { label: '第二课堂（2025 级起）', value: '6 学分（600 绩点）' },
]

const secondClassModules = [
  { name: '明理正心', tag: '德育', focus: '思想引领 · 1 学分' },
  { name: '格理求真', tag: '智育', focus: '学术创新 · 1 学分' },
  { name: '健理力行', tag: '体育', focus: '体育健康 · 1 学分' },
  { name: '艺理浸润', tag: '美育', focus: '美育艺术 · 1 学分' },
  { name: '行理悟知', tag: '劳育', focus: '劳动实践 · 1 学分' },
  { name: '通理达用', tag: '综合', focus: '综合应用 · 1 学分' },
]

const secondClassTips = [
  '• 入口：关注微信公众号「江小理」→ 底部菜单栏点「第二课堂」（ekta.jxust.edu.cn）。',
  '• 首次登录：先经统一身份认证（一卡通号 + 智慧校园密码）；进入系统后选“江西理工大学”，学工号默认密码为“学号&Zhtx”（& 为英文符号），首次须改密并绑定手机号。',
  '• 打卡与取消：活动须完成“签到 + 签退”绩点才到账；活动开始前 1 小时内不可取消报名，取消后须在【我的-已取消】删除记录才可重新报名。',
]

const excludedCourses = [
  '校级公选课成绩',
  '毕业论文（设计）成绩',
  '综合素质学分',
  '创新创业学分成绩',
]

const altRules = [
  {
    title: '一、考研升学',
    lines: ['毕业时或毕业离校后一年内参加全国硕士研究生统一入学考试取得入学资格。'],
  },
  {
    title: '二、外语成绩达标（满足其一）',
    lines: [
      '• 非英语专业：毕业前 CET-4 ≥ 600 分，或 CET-6 ≥ 425 分（体育、艺术类学生 CET-4 ≥ 425 分）；',
      '• 英语专业：毕业前 CET-6 ≥ 600 分，或毕业前/毕业后一年内取得专八合格证书（其他语种参照执行）；',
      '• 托福 / 雅思：毕业前网考托福（iBT）≥ 72 分（满分 120）、纸质托福 ≥ 520 分（满分 677）、或雅思（IELTS）≥ 6.0 分（满分 9.0）。',
    ],
  },
  {
    title: '三、学科竞赛获奖或省级表彰',
    lines: [
      '毕业前参加 A 类学科竞赛获省级一等奖、国家级二等奖及以上，或 B 类学科竞赛获国家级一等奖（分层分类按《江西理工大学大学生学科竞赛管理办法》执行，团体赛须为获奖证书排名前三）；或因其他方面业绩突出，受到省级以上表彰。',
    ],
  },
]

const minorRules = [
  {
    title: '第八条 · 同本标注',
    desc: '毕业时主修专业符合学士学位申请条件且辅修专业修读合格的，可同时申请授予辅修学士学位，主辅修学位在同一本学士学位证书上进行标注。',
  },
  {
    title: '第九条 · 不可单独授予',
    desc: '辅修学士学位只能与主修学士学位同时取得，不可单独授予。毕业时主修专业未获得学士学位的，即使辅修专业修读合格也不授予辅修学士学位。',
  },
  {
    title: '第九条 · 主修结业不再补授',
    desc: '毕业时主修专业结业、事后按第七条重修取得主修学士学位的，即使毕业时辅修合格也不再授予辅修学士学位；毕业时辅修不合格的亦不授予辅修学士学位。',
  },
]

const goToGpa = () => {
  Taro.navigateTo({ url: '/pages/gpa-calculator/index' })
}

const goToCompetition = () => {
  Taro.navigateTo({ url: '/pages/competition/index' })
}

const copySecondClassUrl = () => {
  Taro.setClipboardData({
    data: SECOND_CLASS_URL,
    success: () => {
      Taro.showToast({
        title: '已复制第二课堂网址',
        icon: 'none',
      })
    },
  })
}

Taro.useShareAppMessage(() => ({
  title: '江西理工大学毕业条件速查 - 江理一起来学',
  path: '/pages/graduation/index',
}))

Taro.useShareTimeline(() => ({
  title: '江西理工大学毕业条件速查 - 江理一起来学',
}))
</script>
