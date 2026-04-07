function getApiBase(): string {
  const app = getApp();
  const raw = app.globalData.apiBase || 'http://82.156.118.66:3847';
  return raw.replace(/\/$/, '');
}

export class ApiError extends Error {
  status: number;
  body: string;

  constructor(status: number, body: string) {
    super(`API ${status}`);
    this.status = status;
    this.body = body;
  }
}

/** JSON 请求 */
export function requestJson<T>(
  path: string,
  /** 含 PATCH 等；部分 typings 未列出但实际支持 */
  method: string = 'GET',
  data?: WechatMiniprogram.IAnyObject | string | ArrayBuffer,
): Promise<T> {
  const url = `${getApiBase()}${path.startsWith('/') ? path : `/${path}`}`;
  const upper = method.toUpperCase();
  const withBody = upper === 'POST' || upper === 'PUT' || upper === 'PATCH';
  return new Promise((resolve, reject) => {
    wx.request({
      url,
      method: method as WechatMiniprogram.RequestOption['method'],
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
          resolve(undefined as T);
          return;
        }
        if (sc >= 200 && sc < 300) {
          resolve(res.data as T);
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

export function apiHealth(): Promise<boolean> {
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
