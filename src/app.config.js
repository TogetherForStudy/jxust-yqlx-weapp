export default {
  darkmode: true,
  themeLocation: 'theme.json',
  lazyCodeLoading: 'requiredComponents',
  pages: [
    'pages/home/index',
    'pages/schedule/index',
    'pages/schedule/schedule-bind/index',
    'pages/discover/index',
    'pages/profile/index',
    'pages/login/index',
    'pages/meal-history/index',
    'pages/map/index',
    'pages/hero/index',
    'pages/address/index',
    'pages/webview/index',
    'pages/calendar/index',
    'pages/achieveprint/index',
    'pages/graduation/index',
    'pages/failrate/index',
    'pages/exchange/index',
  ],
  subPackages: [
    { root: 'pages/notifications', pages: ['index', 'detail/index'] },
    { root: 'pages/final-review', pages: ['index', 'detail/index', 'session/index'] },
    { root: 'pages/materials', pages: ['index', 'detail/index'] },
    { root: 'pages/organization', pages: ['index', 'detail/index'] },
    { root: 'pages/gpa-calculator', pages: ['index'] },
    { root: 'pages/major-transfer', pages: ['index'] },
    { root: 'pages/empty-classroom', pages: ['index'] },
    { root: 'pages/terms-of-service', pages: ['index'] },
    { root: 'pages/audit-course', pages: ['index'] },
    { root: 'pages/find-teacher', pages: ['index'] },
    { root: 'pages/teacher-reviews', pages: ['index'] },
    { root: 'pages/mcp', pages: ['index'] },
    { root: 'pages/points', pages: ['index'] },
    { root: 'pages/qualification', pages: ['index'] },
    { root: 'pages/competition', pages: ['index'] },
  ],
  preloadRule: {
    'pages/home/index': {
      network: 'all',
      packages: ['pages/notifications']
    },
    'pages/discover/index': {
      network: 'all',
      packages: ['pages/final-review', 'pages/materials', 'pages/empty-classroom']
    }
  },
  window: {
    backgroundTextStyle: '@backgroundTextStyle',
    backgroundColor: '@pageBgColor',
    backgroundColorTop: '@pageBgColorTop',
    backgroundColorBottom: '@pageBgColorBottom',
    navigationBarBackgroundColor: '@navBgColor',
    navigationBarTitleText: '江理一起来学',
    navigationBarTextStyle: '@navTxtStyle'
  },
  tabBar: {
    color: '@tabFontColor',
    selectedColor: '@tabSelectedColor',
    backgroundColor: '@tabBgColor',
    borderStyle: '@tabBorderStyle',
    list: [
      {
        pagePath: 'pages/home/index',
        text: '首页',
        iconPath: '@tabHomeIcon',
        selectedIconPath: '@tabHomeSelectedIcon'
      },
      {
        pagePath: 'pages/schedule/index',
        text: '课表',
        iconPath: '@tabScheduleIcon',
        selectedIconPath: '@tabScheduleSelectedIcon'
      },
      {
        pagePath: 'pages/discover/index',
        text: '发现',
        iconPath: '@tabDiscoverIcon',
        selectedIconPath: '@tabDiscoverSelectedIcon'
      },
      {
        pagePath: 'pages/profile/index',
        text: '我的',
        iconPath: '@tabProfileIcon',
        selectedIconPath: '@tabProfileSelectedIcon'
      }
    ]
  }
}
