'use strict';

class Router {
  constructor() { this.routes = []; }

  add(method, pattern, guards, handler) {
    const keys = [];
    const source = pattern.replace(/:([a-zA-Z_]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; });
    this.routes.push({ method, pattern, re: new RegExp(`^${source}/?$`), keys, guards, handler });
  }
  get(p, g, h) { this.add('GET', p, g, h); }
  post(p, g, h) { this.add('POST', p, g, h); }
  put(p, g, h) { this.add('PUT', p, g, h); }
  delete(p, g, h) { this.add('DELETE', p, g, h); }

  match(method, pathname) {
    const allowed = new Set();
    for (const route of this.routes) {
      const m = route.re.exec(pathname);
      if (!m) continue;
      if (route.method === method) {
        const params = {};
        route.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        return { route, params };
      }
      allowed.add(route.method);
    }
    return { allowed: [...allowed] };
  }
}

module.exports = { Router };
