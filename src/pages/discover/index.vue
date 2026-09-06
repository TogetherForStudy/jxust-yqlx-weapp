<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page text-fg" :class="[themeStore.rootClass]">
    <!-- 功能卡片网格 -->
     <!-- 来学 -->
    <view class="p-4">
      <view class="flex justify-between items-center mb-2">
        <text class="text-fg font-medium">江理一起来学</text>
        <text
          v-if="systemOnlineCount !== null"
          class="text-xs text-fg-muted"
        >
          {{ systemOnlineCount }} 人与你一起来学
        </text>
      </view>
      <view class="grid grid-cols-4 gap-2">
        <view @tap="goToNotice" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-indigo-300 to-indigo-500 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-bell text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">信息海洋</text>
          </view>
        </view>
        <view @tap="goToDatabase" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-green-300 to-green-500 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-folder-open text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">资料库</text>
          </view>
        </view>
        <view @tap="goToHero" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-yellow-300 to-yellow-500 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-trophy text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">英雄榜</text>
          </view>
        </view>
        <view @tap="goToGroupChat" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-blue-300 to-blue-500 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-message-circle text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">交流群</text>
          </view>
        </view>
      </view>
    </view>
    <view class="p-4 pt-0">
      <view class="flex justify-between items-center mb-2">
        <text class="text-fg font-medium">学业</text>
      </view>
      <view class="grid grid-cols-4 gap-2">
        <view
          class="bg-surface rounded-xl p-3 shadow-sm active:scale-95 transition-transform duration-200"
          @tap="goToFinalReview"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-purple-400 to-purple-600 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-list-check text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">期末刷题</text>
          </view>
        </view>
        <!-- 教师评价 -->
        <view
          class="bg-surface rounded-xl p-3 shadow-sm active:scale-95 transition-transform duration-200"
          @tap="goToTeacherReviews"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-book-open text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">选课助手</text>
          </view>
        </view>
        <view @tap="goToFailRate" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-red-300 to-red-500 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-alert-triangle text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">挂科率</text>
          </view>
        </view>
        <view
          @tap="goToGraduationPaper"
          class="bg-surface rounded-xl p-3 shadow-sm"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-green-300 to-green-500 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-file-text text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">毕业论文</text>
          </view>
        </view>

        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-violet-200 to-violet-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-book text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">复习攻略</text>
          </view>
        </view>

        <view
          @tap="goToJw"
          class="bg-surface rounded-xl p-3 shadow-sm"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-blue-300 to-blue-500 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-book-marked text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">教务指南</text>
          </view>
        </view>
        <view
          @tap="goToGpaCalculator"
          class="bg-surface rounded-xl p-3 shadow-sm"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-pink-300 to-pink-500 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-award text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">绩点计算</text>
          </view>
        </view>

        <view
          @tap="goToGraduation"
          class="bg-surface rounded-xl p-3 shadow-sm"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-yellow-300 to-yellow-500 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-check-circle text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">毕业条件</text>
          </view>
        </view>

      </view>
    </view>
    <!-- 校园 -->
    <view class="p-4 pt-0">
      <view class="flex justify-between items-center mb-2">
        <text class="text-fg font-medium">校园</text>
      </view>
      <view class="grid grid-cols-4 gap-2">
        <view @tap="goToAchievePrint" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-blue-200 to-blue-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-file-text text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">成绩打印</text>
          </view>
        </view>
        <view @tap="goToCalendar" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-green-200 to-green-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-calendar text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">校历</text>
          </view>
        </view>
        <view @tap="goToAddress" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-yellow-200 to-yellow-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-truck text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">快递地址</text>
          </view>
        </view>
        <view @tap="goToMap" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-green-200 to-green-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-map text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">地图</text>
          </view>
        </view>
        <view @tap="goToEmptyClassroom" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-teal-200 to-teal-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-door-open text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">空教室</text>
          </view>
        </view>
        <view @tap="goToAuditCourse" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-orange-200 to-orange-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-school text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">旁听</text>
          </view>
        </view>
        <view @tap="goToFindTeacher" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-indigo-200 to-indigo-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-user-search text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">寻师</text>
          </view>
        </view>
        <!-- <view @tap="goToNoticeToZLK" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-pink-200 to-pink-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-eye text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">视觉资源</text>
          </view>
        </view>
        <view @tap="goToNoticeToZLK" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-purple-200 to-purple-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-book-open text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">学生手册</text>
          </view>
        </view>
        <view @tap="goToNoticeToZLK" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-blue-100 to-blue-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-image text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">校园风光</text>
          </view>
        </view>
        <view @tap="goToNoticeToZLK" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-yellow-100 to-yellow-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-layout-template text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">模板</text>
          </view>
        </view> -->
      </view>
    </view>
    <!-- INSERT_YOUR_CODE -->

    <!-- 发展 -->
    <view class="p-4 pt-0">
      <view class="flex justify-between items-center mb-2">
        <text class="text-fg font-medium">发展</text>
      </view>
      <view class="grid grid-cols-4 gap-2">
        <view
          @tap="goToExchange"
          class="bg-surface rounded-xl p-3 shadow-sm active:scale-95 transition-transform duration-200"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-pink-200 to-pink-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-globe text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">交换生</text>
          </view>
        </view>
        <view
          @tap="goToMajorTransfer"
          class="bg-surface rounded-xl p-3 shadow-sm active:scale-95 transition-transform duration-200"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-orange-300 to-orange-500 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-repeat text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">转专业</text>
          </view>
        </view>
        <view
          @tap="goToCompetition"
          class="bg-surface rounded-xl p-3 shadow-sm active:scale-95 transition-transform duration-200"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-green-200 to-green-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-trophy text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">竞赛</text>
          </view>
        </view>
        <view
          @tap="goToQualification"
          class="bg-surface rounded-xl p-3 shadow-sm active:scale-95 transition-transform duration-200"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-purple-200 to-purple-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-badge-check text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">考级考证</text>
          </view>
        </view>
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-blue-200 to-blue-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-rocket text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">大学生涯</text>
          </view>
        </view>
        <view
          @tap="goToOrganization"
          class="bg-surface rounded-xl p-3 shadow-sm active:scale-95 transition-transform duration-200"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-cyan-200 to-cyan-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-users text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">组织</text>
          </view>
        </view>

        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-cyan-200 to-cyan-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-scroll text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">科研</text>
          </view>
        </view>
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-emerald-200 to-emerald-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-flask-conical text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">项目</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 认可
    <view class="p-4 pt-0">
      <view class="flex justify-between items-center mb-2">
        <text class="text-fg font-medium">认可</text>
      </view>
      <view class="grid grid-cols-4 gap-2">
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-pink-100 to-pink-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-star text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">综合测评</text>
          </view>
        </view>
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-yellow-100 to-yellow-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-award text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">荣誉奖励</text>
          </view>
        </view>
      </view>
    </view> -->

    <!-- 未来 -->
    <view class="p-4 pt-0">
      <view class="flex justify-between items-center mb-2">
        <text class="text-fg font-medium">未来</text>
      </view>
      <view class="grid grid-cols-4 gap-2">
        <view @tap="goToBaoYan" class="bg-surface rounded-xl p-3 shadow-sm">
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-blue-100 to-blue-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-graduation-cap text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">保研</text>
          </view>
        </view>
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-green-200 to-green-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-book text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">考研</text>
          </view>
        </view>
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-orange-200 to-orange-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-clipboard-list text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">实习</text>
          </view>
        </view>
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-amber-200 to-amber-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-briefcase text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">就业</text>
          </view>
        </view>
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-purple-200 to-purple-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-banknote text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">考公考编</text>
          </view>
        </view>
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-pink-200 to-pink-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-globe-2 text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">出国留学</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 生活 -->
    <!-- <view class="p-4 pt-0">
      <view class="flex justify-between items-center">
        <text class="text-fg font-medium">生活</text>
      </view>
      <view class="grid grid-cols-4 gap-2 mb-2">
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-green-200 to-green-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-bolt text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">电费查询</text>
          </view>
        </view>
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-red-200 to-red-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-search text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">失物招领</text>
          </view>
        </view>
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-blue-200 to-blue-400 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-users text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">社团空间</text>
          </view>
        </view>
        <view
          @tap="goToCoding"
          class="bg-surface rounded-xl p-3 shadow-sm opacity-60"
        >
          <view class="flex flex-col items-center text-center">
            <view
              class="w-8 h-8 bg-gradient-to-br from-blue-100 to-blue-300 rounded-full flex items-center justify-center mb-2"
            >
              <text class="i-lucide-book-user text-white w-4 h-4"></text>
            </view>
            <text class="text-fg font-medium text-sm">通讯录</text>
          </view>
        </view>
      </view>
    </view> -->
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { ref, onMounted, onBeforeUnmount } from "vue";
import { useAuthStore } from "../../stores/auth";
import Taro from "@tarojs/taro";
import { configAPI, statAPI } from "../../api";

const themeStore = useThemePage()

const authStore = useAuthStore();

const systemOnlineCount = ref(null);
const systemOnlineCountTimer = ref(null);

const fetchSystemOnline = async () => {
  // 未登录时不请求
  if (!authStore.isLoggedIn) {
    return;
  }
  try {
    const res = await statAPI.getSystemOnline();
    if (typeof res === "object" && res !== null) {
      systemOnlineCount.value = res.online_count ?? res.onlineCount ?? null;
    } else if (typeof res === "number") {
      systemOnlineCount.value = res;
    }
  } catch (error) {
    console.error("fetchSystemOnline error", error);
  }
};

onMounted(() => {
  fetchSystemOnline();
  // 每 60 秒轮询一次在线人数
  if (authStore.isLoggedIn && !systemOnlineCountTimer.value) {
    systemOnlineCountTimer.value = setInterval(() => {
      fetchSystemOnline();
    }, 60000);
  }
});

onBeforeUnmount(() => {
  if (systemOnlineCountTimer.value) {
    clearInterval(systemOnlineCountTimer.value);
    systemOnlineCountTimer.value = null;
  }
});

// 导航方法
const goToTeacherReviews = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/teacher-reviews/index" });
};

const goToFinalReview = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/final-review/index" });
};

const goToCoding = () => {
  Taro.showToast({
    title: "敬请期待",
    icon: "none",
  });
};

const goToNotice = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({
    url: "/pages/notifications/index"
  });
};

const goToDatabase = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({
    url: "/pages/materials/index",
  });
};

const goToGraduationPaper = () => {
  Taro.navigateTo({
    url: "/pages/webview/index?url=https://mp.weixin.qq.com/s/8lXrMp0ro3Z7flxHpAdq0A",
  });
};

const goToBaoYan = () => {
  Taro.navigateTo({
    url: "/pages/webview/index?url=https://mp.weixin.qq.com/s/beDH82F7Vgh_eADTofcVAA",
  });
};

const goToMajorTransfer = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/major-transfer/index" });
};

const goToCompetition = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/competition/index" });
};

const goToOrganization = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/organization/index" });
};

const goToQualification = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/qualification/index" });
};

const goToExchange = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/exchange/index" });
};

const goToCollegeJourney = () => {
  Taro.navigateTo({ url: "/pages/college-journey/index" });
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

const goToGroupChat = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/groupchat/index" });
};

const JWXT_NOTICE_CONFIG_KEY = "JWXT_NOTICE_ID";
let jwNavigating = false;

const goToJw = async () => {
  if (!authStore.requireAuth()) return;
  if (jwNavigating) return;
  jwNavigating = true;
  try {
    Taro.showLoading({ title: "加载中", mask: true });
    const response = await configAPI.getConfig(JWXT_NOTICE_CONFIG_KEY);
    const id = Number.parseInt(String(response?.value ?? "").trim(), 10);
    Taro.hideLoading();
    if (!Number.isFinite(id) || id <= 0) {
      Taro.showToast({ title: "教务指南暂未配置", icon: "none" });
      return;
    }
    await Taro.navigateTo({
      url: `/pages/notifications/detail/index?id=${id}`,
    });
  } catch (error) {
    Taro.hideLoading();
    console.error("goToJw error", error);
    Taro.showToast({ title: "加载失败，请稍后重试", icon: "none" });
  } finally {
    jwNavigating = false;
  }
};

const goToGpaCalculator = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/gpa-calculator/index" });
};

const goToGraduation = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({ url: "/pages/graduation/index" });
};

Taro.useShareAppMessage((res) => {
    if (res.from === 'button') {
    }
    return {
      title: '江理一起来学发现',
      path: '/pages/discover/index',
    }
  })

Taro.useShareTimeline((res) => {
    if (res.from === 'button') {
    }
    return {
      title: '江理一起来学发现',
      path: '/pages/discover/index',
    }
  })
</script>

<style scoped></style>
