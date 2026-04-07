import { pullProfileFromServer } from './utils/profileSync';

/**
 * 微信小程序全局入口。
 * 与 StudyRoomApp（RN）、server（后端）同级：…/study-room-wx
 * API：globalData.apiBase；正式版需 HTTPS 合法域名，开发可关域名校验。
 */
App({
  globalData: {
    /** 与 RN 端 app.json extra.apiUrl 保持一致；正式版需在小程序后台配置 request 合法域名 */
    apiBase: 'http://82.156.118.66:3847',
  },
  onLaunch() {
    /** 拉取 MySQL 中保存的昵称与番茄设置等到本地 */
    void pullProfileFromServer();
  },
});
