// AWS Lambda 入口（Function URL / payload v2）：复用 server/app.js 的请求处理逻辑
import { createApp } from './app.js';

let app;

export async function handler(event) {
  app ??= createApp();
  const rawPath = event.rawPath || '/';
  const query = event.rawQueryString ? `?${event.rawQueryString}` : '';
  const req = {
    method: event.requestContext?.http?.method || 'GET',
    url: `${rawPath}${query}`,
    headers: { ...(event.headers || {}) }
  };

  return new Promise((resolve, reject) => {
    const res = {
      status: 200,
      headers: {},
      writeHead(status, headers = {}) {
        this.status = status;
        this.headers = { ...this.headers, ...headers };
      },
      setHeader(name, value) {
        this.headers[name] = value;
      },
      end(body = '') {
        const headers = {};
        for (const [key, value] of Object.entries(this.headers)) {
          if (key.toLowerCase() !== 'content-length') headers[key] = String(value);
        }
        resolve({ statusCode: this.status, headers, body: body.toString() });
      }
    };
    app.handler(req, res).catch(reject);
  });
}
