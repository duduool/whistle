# whistle

Whistle 是一个足球比分应用。2016 年版本是基于 Python 2、Tkinter/ttk 的桌面应用；本仓库现在保留了 Liquid Glass 设计语言的 **手机端 Web 版**，用于快速浏览每天的赛程、实时比分和比赛详情。

> 当前 Web 版默认使用明确标识的本地模拟数据。真实数据层已经做成可插拔后端，但 500.com 的可用接口与访问凭证尚未确认，因此没有把未经确认、可能随时失效的地址硬编码进页面。

## 新版效果

| 手机首页 | 手机比赛详情 | 桌面首页 |
| --- | --- | --- |
| ![手机首页](docs/mobile-home.png) | ![手机比赛详情](docs/mobile-detail.png) | ![桌面首页](docs/desktop-home.png) |

## 功能

- 移动端优先：390px 手机尺寸下完整可用，桌面端自动切换为双列比赛列表。
- Liquid Glass 视觉：半透明毛玻璃、柔和高光、折射式渐变、悬浮圆角卡片和胶囊导航。
- 按日期浏览：支持前天、昨天、今天、明天、后天五个比赛日。
- 比分信息：显示联赛、开赛时间、主客队名称与队徽、实时比分、比赛分钟和状态。
- 状态覆盖：未开始、上半场、中场休息、下半场、已结束、取消、延期、腰斩、中断、待定、加时赛和点球阶段。
- 筛选：可按“进行中 / 未开始 / 已结束”和联赛筛选，无需刷新页面。
- 无闪烁刷新：每 30 秒静默更新；保留上一帧数据，并按比赛 ID 增量更新卡片。
- 友好状态：首屏骨架屏、空数据、接口失败、离线恢复和重试均有独立反馈。
- 比赛详情：底部抽屉展示比分、技术统计、比赛进程、阵容、评论和历史交锋。
- 可访问性：语义化按钮、键盘操作、`aria-live` 更新提示、减少动态效果偏好和深色高对比文字。

## 技术选型

### 原生 Web + Node.js，不引入前端框架

新版没有选择 React/Vue，也没有打包器和第三方运行时依赖：

- `public/index.html`、`public/styles.css`、`public/app.js` 直接组成可部署的静态前端。
- 浏览器只调用同源 `/api/*`，因此真实数据接入时不会遇到跨域限制；CORS 转发由 Node 服务端完成。
- `server/data/` 是插件式数据层。页面不感知数据来自本地模拟还是真实上游，后续可以增加新的 provider，而不用重写 UI。
- Node 内置 `http` 模块同时承担静态文件服务和 API 服务，部署只需要 Node.js 18+，不需要安装依赖。

选择原生实现的原因是本项目规模较小、交互集中，零构建步骤更利于长期维护和部署。Liquid Glass 效果主要由 `backdrop-filter`、多层渐变和 `cubic-bezier` 弹性曲线实现，不依赖图片或设计框架。

### 静默轮询，而不是整页重绘

- 浏览器每 30 秒请求一次当前日期的比赛。
- 服务端对同一日期的请求缓存 10 秒，避免并发请求直接压到上游。
- 前端以比赛 ID 为键更新已有卡片，不重新创建整份列表，因此刷新时不会闪烁或丢失滚动位置。
- 切换到后台后不继续轮询；回到页面且数据超过 20 秒时再同步。

## 快速开始

要求：Node.js 18 或更高版本。

```bash
npm start
```

打开 <http://localhost:3000>。

本项目没有第三方运行时依赖，`npm install` 不是必需步骤；如需使用开发模式，可运行：

```bash
npm run dev
```

运行自动化测试：

```bash
npm test
```

默认端口为 `3000`，可以通过环境变量修改：

```bash
PORT=8080 npm start
```

## 数据来源与插件

### 当前默认：本地模拟数据

默认 provider 是 `server/data/providers/mock.js`。它提供确定性的模拟赛程，用于在真实接口确认前完整验证日期切换、状态筛选、实时刷新、详情、评论、历史交锋以及异常状态。

页面右上角和首页摘要会明确显示“演示数据 / 模拟数据”，不会把模拟赛程伪装成真实比分。

### 已准备的上游 provider

`server/data/providers/upstream.js` 提供服务端转发入口。启用方式：

```bash
SCORE_PROVIDER=upstream \
SCORE_API_BASE_URL=https://your-authorized-score-service.example \
SCORE_API_TOKEN=your-token \
npm start
```

上游约定：

- `GET {SCORE_API_BASE_URL}/matches?date=YYYY-MM-DD`
- `GET {SCORE_API_BASE_URL}/matches/{date}/{id}`
- 比赛列表返回 `{ "matches": [...] }`；也可以放在 `{ "data": { "matches": [...] } }` 中。
- `SCORE_API_TOKEN` 可选；设置后会以 `Authorization: Bearer ...` 发送。

该 provider 负责超时、HTTP 状态检查和凭证隔离。500.com 的原始字段若与上述结构不同，应新增一个专用 provider 做字段映射，而不是让前端直接理解上游的私有格式。

### 数据 provider 契约

每个 provider 实现两个方法：

```js
{
  name: 'mock',
  label: '本地演示',
  mode: 'demo',
  async getMatches(date) {},
  async getDetail(date, id) {}
}
```

`server/data/index.js` 负责注册和选择 provider。新增真实数据源时只需实现该契约，然后在 `getProvider()` 中注册即可。

## 500.com 接口分析与风险

目标页面为：

```text
GET https://live.m.500.com/home/zq/jczq/cur
```

目前确认的情况：

1. 目标地址是带前端脚本的页面，不是可确认的公开 JSON 接口。访问时触发了 EdgeOne JavaScript Cookie 挑战，并进一步出现腾讯图形验证码，因此没有拿到可复现的真实数据请求 URL、参数、Cookie 和完整返回结构。
2. 原项目使用的 `http://ews.500.com/score/zq/info?expect=` 已返回 `301/403`，不能继续作为生产数据源。
3. 原项目的评论地址 `http://ews.500.com/sns/score/commentlist` 同样依赖已经失效的旧接口。
4. TheSportsDB 测试 key `123` 可以连通，但足球赛事数量为 0，不能满足比分场景。
5. 没有绕过登录、验证码、Cookie 校验或访问限制，也没有对目标站点做高频探测。

因此，目前不能负责任地宣称已经抓到了稳定的 500.com 数据接口。真实接入仍需要以下至少一项：

- 站点提供的正式 API 文档、接口地址和授权方式；
- 可合法使用的稳定上游服务及访问凭证；
- 用户自己完成正常站点访问后确认的接口契约与所需会话信息。

### 稳定性与风险

- **接口变更风险**：页面内部接口可能随版本调整，没有公开 SLA。
- **反自动化风险**：JS Cookie 挑战和验证码会导致服务端直接请求失败。
- **访问规则风险**：高频抓取可能违反站点规则，正式接入前必须确认授权与使用范围。
- **会话风险**：Cookie 或登录态可能过期，服务端长期保存并不稳定。
- **字段风险**：真实返回结构尚未确认，需要单独编写字段映射与兼容测试。
- **可用性风险**：商业 API 可能限流、收费或改变配额。

正式接入时建议使用服务端代理、统一超时、10～30 秒服务端缓存、最小请求频率和失败退避；不自动重试验证码或登录挑战，也不采集超出页面展示所需的数据。

## API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/meta` | 返回北京时间当天日期、时区、刷新间隔和 provider 信息 |
| `GET` | `/api/matches?date=YYYY-MM-DD` | 返回指定日期的标准化比赛列表 |
| `GET` | `/api/matches/{date}/{id}` | 返回比赛详情、技术统计、评论和历史交锋 |
| `GET` | `/api/health` | 健康检查和当前 provider 信息 |

示例：

```bash
curl http://localhost:3000/api/matches?date=2026-12-14
```

## 目录结构

```text
public/
  index.html          页面骨架
  styles.css          Liquid Glass 视觉与响应式布局
  app.js              日期、筛选、静默刷新和详情交互
  assets/teams/       本地模拟队徽
server/
  app.js              HTTP 服务、静态文件、API 路由和缓存
  index.js            启动入口
  data/
    index.js          provider 注册与选择
    providers/
      mock.js         本地模拟数据
      upstream.js     真实上游的服务端转发适配器
tests/
  api.test.js         API 与页面集成测试
  provider.test.js    数据 provider 契约测试
docs/                 新版页面截图
```

根目录中的 `app.py`、`home.py`、`tools.py` 和原有 PNG 截图仍保留，作为 2016 年桌面版的源码与历史记录；新版 Web 运行时不依赖它们。

## 旧版截图

| 首页 | 启动页 |
| --- | --- |
| ![旧版首页](xhome.png) | ![旧版启动页](xstartup.png) |

| 比赛详情 | 评论 |
| --- | --- |
| ![旧版详情](xdetail.png) | ![旧版评论](xchat.png) |

## 许可

项目尚未添加开源许可证。

## 部署到 AWS（Amplify + Lambda）

前端 `public/` 托管在 AWS Amplify Hosting，API 跑在一个 Lambda（Function URL，无需 API Gateway）里，由 Amplify 的重写规则 `/api/<*>` 转发，前端代码无需改动。

```bash
# 需要已配置的 AWS CLI 凭证（aws login / aws configure）、python3、curl
bash scripts/deploy-aws.sh
```

脚本可重复执行：创建/更新 IAM 角色 `whistle-api-role`、Lambda `whistle-api`（ap-northeast-1，Node 22，256MB，日志保留 7 天）、Amplify 应用 `whistle`（默认 ap-southeast-1，可用 `AMPLIFY_REGION` 覆盖），并上传 `public/`。默认仍使用 mock 数据源；要切换到真实数据源，请给 Lambda 设置环境变量 `SCORE_PROVIDER=upstream`。
