"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestJson = requestJson;
exports.apiHealth = apiHealth;
function getApiBase() {
  const app = getApp();
  const raw = app.globalData.apiBase || 'http://82.156.118.66:3847';
  return raw.replace(/\/$/, '');
}
class ApiError extends Error {
  constructor(status, body) {
    super(`API ${status}`);
    this.status = status;
    this.body = body;
  }
}
exports.ApiError = ApiError;
/** JSON 请求 */
function requestJson(path, method = 'GET', data) {
  const url = `${getApiBase()}${path.startsWith('/') ? path : `/${path}`}`;
  const upper = method.toUpperCase();
  const withBody = upper === 'POST' || upper === 'PUT' || upper === 'PATCH';
  return new Promise((resolve, reject) => {
    wx.request({
      url,
      method: method,
      data: withBody ? data ?? {} : undefined,
      header: {
        Accept: 'application/json',
        ...(withBody ? { 'Content-Type': 'application/json' } : {}),
      },
      success(res) {
        const sc = res.statusCode ?? 0;
        const text =
          typeof res.data === 'string'
            ? res.data
            : JSON.stringify(res.data ?? '');
        if (sc === 204 || text === '' || text === 'null') {
          resolve(undefined);
          return;
        }
        if (sc >= 200 && sc < 300) {
          resolve(res.data);
          return;
        }
        reject(new ApiError(sc, text));
      },
      fail(err) {
        reject(err);
      },
    });
  });
}
function apiHealth() {
  return new Promise(resolve => {
    wx.request({
      url: `${getApiBase()}/api/health`,
      method: 'GET',
      success(res) {
        resolve((res.statusCode ?? 0) >= 200 && (res.statusCode ?? 0) < 300);
      },
      fail() {
        resolve(false);
      },
    });
  });
}
