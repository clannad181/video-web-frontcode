// 临时截图脚本：mock /api 响应，展示登录态下的「我的」页面（截图后可删）
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'

function pickBrowser() {
  if (process.env.BROWSER_PATH && fs.existsSync(process.env.BROWSER_PATH)) return process.env.BROWSER_PATH
  const pwRoot = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')
  if (fs.existsSync(pwRoot)) {
    for (const d of fs.readdirSync(pwRoot).filter(x => x.startsWith('chromium'))) {
      for (const sub of ['chrome-win64', 'chrome-win']) {
        const p = path.join(pwRoot, d, sub, 'chrome.exe')
        if (fs.existsSync(p)) return p
      }
    }
  }
  return 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
}
const EDGE = pickBrowser()
const BASE = 'http://localhost:5175'
const OUT = process.argv[2] || 'D:/ai/ai_coding/video-adminster/vue-front-mobile/docs/mobile-audit/profile-new.png'

const user = {
  uid: 'u001',
  nikeName: '移动端用户',
  descript: '这个人很懒，什么都没留下',
  isVip: true,
  avatar: ''
}

const cats = [
  { id: 101, name: '动画' }, { id: 102, name: '音乐' }, { id: 103, name: '舞蹈' },
  { id: 104, name: '游戏' }, { id: 105, name: '科技' }, { id: 106, name: '生活' },
  { id: 107, name: '鬼畜' }, { id: 108, name: '时尚' }, { id: 109, name: '娱乐' },
  { id: 110, name: '影视' }, { id: 111, name: '纪录片' }, { id: 112, name: '演唱会' }
]

// 本地内联 SVG 图片（外网 picsum 不可达时验收截图也能稳定显示封面）
const PALETTES = [
  ['#FF8CB0', '#FF6699'], ['#8CB8FF', '#5B8CFF'], ['#FFD08C', '#FF9F45'],
  ['#9FE0C0', '#45B98C'], ['#C9A8FF', '#8B5CF6'], ['#FF9C9C', '#F05050']
]
const img = (seed, w = 320, h = 200, label = '') => {
  let hash = 0
  for (const ch of String(seed)) hash = (hash * 31 + ch.charCodeAt(0)) | 0
  const [c1, c2] = PALETTES[Math.abs(hash) % PALETTES.length]
  const text = label || String(seed).slice(0, 8)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${Math.round(w * 0.82)}" cy="${Math.round(h * 0.25)}" r="${Math.round(h * 0.3)}" fill="rgba(255,255,255,0.18)"/><text x="${w / 2}" y="${h / 2}" font-family="Arial" font-size="${Math.round(h / 5)}" fill="rgba(255,255,255,0.92)" text-anchor="middle" dominant-baseline="central">${text}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const mkVideos = (n, tag) => Array.from({ length: n }, (_, i) => ({
  id: `${tag}-${i}`,
  avid: `av${tag}${i}`,
  title: `${tag}示例标题 ${i + 1}：这是一段用于版式验收的较长视频标题`,
  coverUrl: img(`${tag}${i}`, 320, 200, `${i + 1}`),
  playCount: 1234 + i * 567,
  favoriteCount: 10 + i * 3,
  totalDuration: 60 + i * 37,
  needVip: i % 3 === 0,
  nickName: '移动端用户',
  createTime: '2026-11-01'
}))

const mkUsers = (n, tag) => Array.from({ length: n }, (_, i) => ({
  uid: `${tag}${i}`,
  nickName: `${tag}UP主 ${i + 1}`,
  descript: '这个人很懒，什么都没留下',
  avatarUrl: img(`up${tag}${i}`, 80, 80, 'UP')
}))

// 观看历史接口的真实字段（videoTitle / videoCover / watchTime / watchedTime）
const mkHistory = (n, tag) => Array.from({ length: n }, (_, i) => ({
  videoAvid: `av-${tag}-${i}`,
  videoTitle: `历史视频 ${i + 1}：这是一段用于版式验收的较长视频标题`,
  videoCover: img(`h${tag.replace(/-/g, '')}${i}`, 320, 200, `${i + 1}`),
  nickName: '移动端用户',
  avatarUrl: i % 2 === 0 ? img(`avatar-${tag}-${i}`, 40, 40, '') : '',
  episodeAvid: `ep-${tag}-${i}`,
  episodeTitle: '第1集',
  episodeNumber: 1,
  watchedSeconds: 60 + i * 37,
  watchedTime: `${12 + i}:${String(35 + i).padStart(2, '0')}`,
  playLink: `/client/video/av-${tag}-${i}/episode/ep-${tag}-${i}`,
  watchTime: `${tag} 10:0${i}:00`
}))

// 收藏接口的真实字段（videoTitle / videoCover / duration / episodeAvid）
const mkFavVideos = (n, tag) => Array.from({ length: n }, (_, i) => ({
  episodeAvid: `ep-${tag}-${i}`,
  videoAvid: `av-${tag}-${i}`,
  videoTitle: `${tag}收藏的视频 ${i + 1}：这是一段用于版式验收的较长视频标题`,
  videoCover: img(`f${tag}${i}`, 320, 200, `${i + 1}`),
  duration: 60 + i * 37,
  playCount: 1234 + i * 567,
  favoriteCount: 10 + i * 3,
  needVip: i % 3 === 0,
  nickName: '移动端用户',
  favoriteTime: '2026-11-01'
}))

// 播放页 /client/video/:uid/episode/:eid
const mkPlayVideo = () => ({
  id: 1,
  avid: 'av1',
  uid: 1001,
  title: '播放页验收示例视频：这是一段用于版式验收的较长视频标题',
  coverUrl: img('play', 640, 360, 'PLAY'),
  desc: '这是一段用于版式验收的视频简介，用于确认播放页的信息排版。',
  playCount: 12345,
  favoriteCount: 999,
  coinCount: 120,
  nickName: '移动端用户',
  avatarUrl: '',
  createTime: '2026-11-01',
  duration: 300,
  needVip: false,
  episodes: [
    { id: 1, avid: 'ep1', episodeNumber: 1, title: '第1集', playUrl: 'http://localhost:5175/demo.webm' },
    { id: 2, avid: 'ep2', episodeNumber: 2, title: '第2集', playUrl: 'http://localhost:5175/demo.webm' }
  ],
  currentEpisode: { id: 1, avid: 'ep1', episodeNumber: 1, title: '第1集', playUrl: 'http://localhost:5175/demo.webm' }
})

// 收藏夹 mock 支持新建/重命名/删除，验证页面交互后的状态联动
const mockFavoriteFolders = [
  { folderUid: 'f1', name: '默认收藏夹', mediaCount: 6, isDefault: true, isPrivate: false },
  { folderUid: 'f2', name: '稍后再看', mediaCount: 4, isDefault: false, isPrivate: false },
  { folderUid: 'f3', name: '学习资料', mediaCount: 3, isDefault: false, isPrivate: true }
]
let mockFolderSeq = 0

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
})
const page = await browser.newPage()
const [vpW, vpH] = (process.env.VIEWPORT || '390x844').split('x').map(Number)
await page.setViewport({ width: vpW || 390, height: vpH || 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await page.evaluateOnNewDocument(({ noAuth, cachedAvatar }) => {
  if (!noAuth) {
    localStorage.setItem('frontAccessToken', 'mock-token')
    localStorage.setItem('frontUser', JSON.stringify({ uid: 'u001', nickname: '移动端用户', avatarUrl: cachedAvatar || '' }))
  }
  localStorage.setItem('frontSearchHistory', JSON.stringify(['年度动画混剪', '演唱会现场', '科技数码评测', '纪录片解说']))
  // 记录出现过的 toast / 续播提示（提示2秒后消失，probe 可能来不及看到）
  const startObserver = () => {
    if (window.__toasts) return
    window.__toasts = []
    new MutationObserver(() => {
      document.querySelectorAll('.van-toast, .resume-tip').forEach((el) => {
        const t = (el.innerText || '').trim()
        if (!t) return
        const r = el.getBoundingClientRect()
        const box = el.closest('.player-box')?.getBoundingClientRect()
        const rec = box
          ? `${t} @left=${Math.round(r.left - box.left)}px,bottom=${Math.round(box.bottom - r.bottom)}px(in-player)`
          : `${t} @${Math.round(r.left)},${Math.round(r.top)}`
        if (!window.__toasts.includes(rec)) window.__toasts.push(rec)
      })
    }).observe(document.documentElement, { childList: true, subtree: true })
  }
  if (document.documentElement) startObserver()
  else document.addEventListener('DOMContentLoaded', startObserver)
}, {
  noAuth: process.env.MOCK_NO_AUTH === '1',
  cachedAvatar: process.env.MOCK_CACHED_AVATAR ? img('cached-avatar', 80, 80, 'C') : ''
})
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 160)))
page.on('console', (m) => { if (m.type() === 'error') errors.push('console:' + m.text().slice(0, 160)) })
page.on('requestfailed', (r) => errors.push('reqfail:' + r.url().slice(0, 120) + ' ' + (r.failure()?.errorText || '')))
await page.setRequestInterception(true)
page.on('request', async (req) => {
  const url = req.url()
  const isApi = new URL(url).pathname.startsWith('/api/')
  if (isApi) {
    if (process.env.MOCK_LOG) console.log('[REQ]', req.method(), url, '| body:', (req.postData() || '').slice(0, 100))
    const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' }
    if (req.method() === 'OPTIONS') {
      return req.respond({ status: 204, headers: CORS, body: '' })
    }
    let data = { records: [], total: 0, list: [] }
    if (url.includes('/client/category/list')) {
      data = cats
    } else if (url.includes('/client/favorite/folder/list')) {
      data = mockFavoriteFolders
    } else if (url.includes('/client/favorite/folder/create')) {
      const body = JSON.parse(req.postData() || '{}')
      mockFavoriteFolders.push({
        folderUid: `f-new-${++mockFolderSeq}`,
        name: body.name || '新收藏夹',
        mediaCount: 0,
        isDefault: false,
        isPrivate: !!body.isPrivate
      })
      data = '创建成功'
    } else if (url.includes('/client/favorite/folder/update')) {
      const body = JSON.parse(req.postData() || '{}')
      const folder = mockFavoriteFolders.find(f => f.folderUid === body.folderUid)
      if (folder) {
        if (body.name !== undefined) folder.name = body.name
        if (body.isPrivate !== undefined) folder.isPrivate = !!body.isPrivate
      }
      data = '修改成功'
    } else if (url.includes('/client/favorite/folder/delete')) {
      const body = JSON.parse(req.postData() || '{}')
      const idx = mockFavoriteFolders.findIndex(f => f.folderUid === body.folderUid)
      if (idx >= 0) mockFavoriteFolders.splice(idx, 1)
      data = '删除成功'
    } else if (url.includes('/client/favorite/detail')) {
      const body = JSON.parse(req.postData() || '{}')
      const folder = mockFavoriteFolders.find(f => f.folderUid === body.folderUid)
      const n = folder ? folder.mediaCount || 0 : 0
      data = { list: { records: n ? mkFavVideos(n, body.folderUid || 'fav') : [], total: n } }
    } else if (url.includes('/client/favorite/search')) {
      data = { records: mkFavVideos(3, '搜索'), total: 3 }
    } else if (url.includes('/client/watch-history/list')) {
      // 续播验证：与路由 /client/video/1/episode/1 对应的历史记录（已看42秒）
      data = {
        records: [
          { videoAvid: '1', episodeAvid: '1', videoTitle: '历史视频', videoCover: '', watchedSeconds: 5, watchTime: '2026-11-13 10:00:00', playLink: '/client/video/1/episode/1' }
        ],
        total: 1
      }
    } else if (url.includes('/client/watch-history/search')) {
      // MOCK_HISTORY_EMPTY=1 模拟空历史（空状态验收）
      if (process.env.MOCK_HISTORY_EMPTY) {
        data = { records: [], total: 0, size: 20, current: 1 }
      } else {
      // 分页 mock：第1页 2026-11（5条），第2页 2026-10（4条），total=月数
      const hPage = JSON.parse(req.postData() || '{}').page || 1
      data = hPage === 1
        ? {
            records: [
              { month: '2026-11', days: [
                { date: '2026-11-11', items: mkHistory(4, '2026-11-11') },
                { date: '2026-11-10', items: mkHistory(4, '2026-11-10') },
                { date: '2026-11-09', items: mkHistory(4, '2026-11-09') }
              ] }
            ],
            total: 2,
            size: 20,
            current: 1
          }
        : {
            records: [
              { month: '2026-10', days: [
                { date: '2026-10-30', items: mkHistory(4, '2026-10-30') }
              ] }
            ],
            total: 2,
            size: 20,
            current: 2
          }
      }
    } else if (url.includes('/client/search')) {
      const st = new URL(url).searchParams.get('type')
      data = st === 'up'
        ? { records: mkUsers(6, '搜索'), total: 6 }
        : { records: mkVideos(6, '搜索'), total: 6 }
    } else if (url.includes('/client/video/list')) {
      data = { records: mkVideos(8, 'cat'), total: 8 }
    } else if (/\/client\/video\/[^/]+\/episode\/[^/]+/.test(url)) {
      // MOCK_PLAY_FAIL=1 模拟视频信息接口失败（报错占位验收）
      if (process.env.MOCK_PLAY_FAIL) {
        return req.respond({ status: 500, headers: CORS, body: JSON.stringify({ code: 500, message: 'server error' }) })
      }
      // MOCK_PLAY_VIP=1 模拟 VIP 剧集无播放地址（VIP 占位验收）
      if (process.env.MOCK_PLAY_VIP) {
        const v = mkPlayVideo()
        v.needVip = true
        v.episodes = v.episodes.map((e) => ({ ...e, needVip: true, playUrl: '', playLink: '' }))
        v.currentEpisode = { ...v.currentEpisode, needVip: true, playUrl: '', playLink: '' }
        data = v
      } else {
        data = mkPlayVideo()
      }
    } else if (url.includes('/client/video/recommend')) {
      data = { banner: mkVideos(2, 'banner'), cards: mkVideos(4, 'card') }
    } else if (url.includes('/client/user/register')) {
      data = { accessToken: 'mock-register-token', refreshToken: 'mock-refresh-token' }
    } else if (url.includes('/client/user/login')) {
      data = { accessToken: 'mock-login-token', refreshToken: 'mock-refresh-token' }
    } else if (url.includes('/client/user/captcha')) {
      data = { captcha: img('captcha', 100, 36, 'AB12'), key: 'mock-captcha-key' }
    } else if (url.toLowerCase().includes('/client/user/userinfo')) {
      data = process.env.MOCK_AVATAR
        ? { ...user, avatar: img('avatar', 80, 80, 'M'), avatarUrl: img('avatar', 80, 80, 'M') }
        : user
    } else if (url.includes('/client/user') && !url.includes('refresh')) {
      data = user
    } else if (url.includes('/client/follow/fans')) {
      data = { records: mkUsers(3, '粉丝'), total: 356 }
    } else if (url.includes('follow')) {
      data = { records: mkUsers(3, '关注'), total: 128 }
    }
    // MOCK_SLOW=毫秒：延迟首页数据接口，便于截取骨架屏
    if (process.env.MOCK_SLOW && (url.includes('/client/video/list') || url.includes('/client/video/recommend') || url.includes('/client/watch-history/search') || url.toLowerCase().includes('/client/user/userinfo'))) {
      await new Promise((r) => setTimeout(r, Number(process.env.MOCK_SLOW) || 5000))
    }
    return req.respond({
      status: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 200, data, message: 'ok' })
    }).then(() => { if (process.env.MOCK_LOG) console.log('[RES ]', url.slice(0, 90)) })
      .catch((e) => console.log('[RES ERR]', url.slice(0, 90), e.message))
  }
  return req.continue()
})
const ROUTE = process.argv[3] || '/#/profile'
await page.goto(`${BASE}${ROUTE}`, { waitUntil: process.env.MOCK_SLOW ? 'domcontentloaded' : 'networkidle2', timeout: 20000 }).catch(() => {})
if (process.env.TIP_SHOT) {
  // 续播提示仅存在2.5秒：轮询到就立刻截图
  let tip = null
  for (let i = 0; i < 60 && !tip; i++) {
    tip = await page.$('.resume-tip').catch(() => null)
    if (!tip) await new Promise((r) => setTimeout(r, 100))
  }
  const rect = tip
    ? await page.evaluate(() => {
        const el = document.querySelector('.resume-tip')
        const r = el.getBoundingClientRect()
        const b = el.closest('.player-box')?.getBoundingClientRect()
        return {
          text: el.innerText,
          left: Math.round(r.left - (b?.left || 0)),
          bottom: Math.round((b?.bottom || 0) - r.bottom),
          tipH: Math.round(r.height),
          boxH: b ? Math.round(b.height) : 0
        }
      })
    : null
  console.log('TIP', JSON.stringify(rect))
  await page.screenshot({ path: OUT })
  await browser.close()
  process.exit(0)
}
await new Promise((r) => setTimeout(r, 2500))
// MEASURE_LOGIN=1：输出登录页输入框真实盒模型，排查高度问题
if (process.env.MEASURE_LOGIN) {
  const measure = await page.evaluate(() => {
    const pick = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      return {
        h: +r.height.toFixed(1),
        w: +r.width.toFixed(1),
        top: +r.top.toFixed(1),
        padding: cs.padding,
        lineHeight: cs.lineHeight,
        display: cs.display,
        alignItems: cs.alignItems,
        boxSizing: cs.boxSizing
      }
    }
    return {
      card: pick(document.querySelector('.login-card')),
      fields: [...document.querySelectorAll('.login-field')].map((f) => ({
        field: pick(f),
        body: pick(f.querySelector('.van-field__body')),
        control: pick(f.querySelector('.van-field__control'))
      }))
    }
  })
  console.log('MEASURE_LOGIN', JSON.stringify(measure))
}
// CHECK_AVATAR=1：配合 MOCK_CACHED_AVATAR + MOCK_SLOW，验证刷新后不依赖接口返回即可显示缓存头像
if (process.env.CHECK_AVATAR) {
  const state = await page.evaluate(() => ({
    hasAvatarImg: !!document.querySelector('.m-header__avatar img'),
    avatarSrc: (document.querySelector('.m-header__avatar img')?.getAttribute('src') || '').slice(0, 46),
    user: (localStorage.getItem('frontUser') || '').slice(0, 60)
  }))
  console.log('AVATAR', JSON.stringify(state))
}
// LOGIN_FLOW=1：未登录进入受保护页面 → 登录 → 验证回跳目标与头像即时显示
if (process.env.LOGIN_FLOW) {
  await page.waitForSelector('.login-page', { timeout: 5000 }).catch(() => {})
  const inputs = await page.$$('.login-card .van-field input')
  const values = ['testuser', 'password123', 'AB12']
  for (let i = 0; i < inputs.length && i < values.length; i++) {
    await inputs[i].click().catch(() => {})
    await inputs[i].type(values[i], { delay: 20 }).catch(() => {})
  }
  await page.click('.login-btn').catch(() => {})
  await new Promise((r) => setTimeout(r, 2500))
  const flow = await page.evaluate(() => ({
    hash: location.hash,
    token: localStorage.getItem('frontAccessToken'),
    user: localStorage.getItem('frontUser'),
    hasAvatarImg: !!document.querySelector('.m-header__avatar img'),
    avatarSrc: (document.querySelector('.m-header__avatar img')?.getAttribute('src') || '').slice(0, 46)
  }))
  console.log('LOGIN_FLOW', JSON.stringify(flow))
}
// REGISTER_FLOW=1：验证验证码发送、表单填写与注册提交
if (process.env.REGISTER_FLOW) {
  await page.waitForSelector('.register-page', { timeout: 5000 }).catch(() => {})
  const emailInput = await page.$('.register-card .van-field:nth-child(3) input')
  if (emailInput) {
    await emailInput.click().catch(() => {})
    await emailInput.type('test@example.com', { delay: 15 }).catch(() => {})
  }
  await page.click('.code-btn').catch(() => {})
  await new Promise((r) => setTimeout(r, 500))
  const inputs = await page.$$('.register-card .van-field input')
  const values = ['testuser', '小测试', 'test@example.com', 'AB12', 'password123', 'password123']
  for (let i = 0; i < inputs.length && i < values.length; i++) {
    if (i === 2) continue // 邮箱已在上方填写并发过验证码
    await inputs[i].click({ clickCount: 3 }).catch(() => {})
    await page.keyboard.press('Backspace').catch(() => {})
    await inputs[i].type(values[i], { delay: 15 }).catch(() => {})
  }
  await new Promise((r) => setTimeout(r, 300))
  await page.click('.register-btn').catch(() => {})
  await new Promise((r) => setTimeout(r, 2500))
  const debug = await page.evaluate(() => ({
    values: [...document.querySelectorAll('.register-card .van-field input')].map((i) => i.value),
    btnDisabled: document.querySelector('.register-btn')?.disabled,
    btnClass: document.querySelector('.register-btn')?.className,
    codeText: document.querySelector('.code-btn')?.innerText
  }))
  console.log('REGISTER_DEBUG', JSON.stringify(debug))
  const flow = await page.evaluate(() => ({
    hash: location.hash,
    token: localStorage.getItem('frontAccessToken'),
    user: (localStorage.getItem('frontUser') || '').slice(0, 60)
  }))
  console.log('REGISTER_FLOW', JSON.stringify(flow))
}
// PULL_TEST=1：模拟手指下拉，验证背景不位移、指示器与刷新状态
if (process.env.PULL_TEST) {
  await page.evaluate(() => {
    document.querySelectorAll('vue-devtools, [id*="devtools"], [class*="devtools"]').forEach((el) => { if (el.tagName !== 'MAIN') el.remove() })
  })
  const cdp = await page.createCDPSession()
  const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: type === 'touchEnd' ? [] : [{ x: 195, y }]
  })
  const snapshot = () => page.evaluate(() => ({
    scrollY: window.scrollY,
    spacer: document.querySelector('.pull-spacer')?.style.height || '0px',
    text: (document.querySelector('.pull-indicator')?.innerText || '').trim(),
    opacity: getComputedStyle(document.querySelector('.pull-indicator')).opacity,
    ambientTop: Math.round(document.querySelector('.home-ambient')?.getBoundingClientRect().top || 0),
    barTop: Math.round(document.querySelector('.channel-bar')?.getBoundingClientRect().top || 0)
  }))
  await touch('touchStart', 260)
  for (let y = 280; y <= 560; y += 40) {
    await touch('touchMove', y)
    await new Promise((r) => setTimeout(r, 30))
  }
  console.log('PULL_MID', JSON.stringify(await snapshot()))
  if (process.env.PULL_SHOT_MID) await page.screenshot({ path: OUT.replace(/\.png$/, '-mid.png') })
  await touch('touchEnd')
  await new Promise((r) => setTimeout(r, 250))
  console.log('PULL_REFRESH', JSON.stringify(await snapshot()))
  if (process.env.PULL_SHOT_REFRESH) await page.screenshot({ path: OUT.replace(/\.png$/, '-refresh.png') })
  await new Promise((r) => setTimeout(r, 1600))
  console.log('PULL_DONE', JSON.stringify(await snapshot()))
}
// 隐藏 vite Vue DevTools 悬浮按钮，避免遮挡底部栏
await page.evaluate(() => {
  const kill = () => document.querySelectorAll('vue-devtools, [id*="devtools"], [class*="devtools"]').forEach((el) => { if (el.tagName !== 'MAIN') el.remove() })
  kill()
  setTimeout(kill, 500)
})
await new Promise((r) => setTimeout(r, 600))
const waitImages = async () => {
  await page.evaluate(async () => {
    const imgs = Array.from(document.images)
    await Promise.race([
      Promise.all(imgs.map((img) => (img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = r })))),
      new Promise((r) => setTimeout(r, 8000))
    ])
  }).catch(() => {})
}
await waitImages()
const CLICKS = process.argv[4] ? process.argv[4].split('|').filter(Boolean) : []
for (const sel of CLICKS) {
  if (sel === 'scroll') {
    const y = Number(process.env.SCROLL_Y)
    await page.evaluate((targetY) => window.scrollTo(0, targetY || document.body.scrollHeight), Number.isFinite(y) ? y : 0)
  } else {
    await page.click(sel).catch(() => {})
  }
  await new Promise((r) => setTimeout(r, 2000))
}
const TYPE = process.argv[5]
if (TYPE) {
  const typeSelector = process.env.TYPE_SELECTOR || '.van-search input'
  await page.click(typeSelector).catch(() => {})
  if (process.env.TYPE_CLEAR) {
    await page.keyboard.down('Control')
    await page.keyboard.press('KeyA')
    await page.keyboard.up('Control')
    await page.keyboard.press('Backspace')
  }
  await page.type(typeSelector, TYPE, { delay: 40 }).catch(() => {})
  if (!process.env.TYPE_SELECTOR) await page.keyboard.press('Enter')
  await new Promise((r) => setTimeout(r, 600))
  if (process.env.AFTER_TYPE_CLICK) {
    await page.click(process.env.AFTER_TYPE_CLICK).catch(() => {})
  }
  await new Promise((r) => setTimeout(r, 2000))
}
await waitImages()
await page.screenshot({ path: OUT, fullPage: !CLICKS.length })
const probe = await page.evaluate(() => ({
  app: (document.getElementById('app')?.innerHTML || '').slice(0, 200),
  text: (document.body.innerText || '').slice(0, 400),
  card: !!document.querySelector('.profile-card'),
  imgs: (() => { const a = [...document.images]; return `loaded=${a.filter((i) => i.complete && i.naturalWidth > 0).length}/${a.length}` })(),
  imgStates: [...document.images].slice(0, 3).map((i) => ({ src: (i.getAttribute('src') || '').slice(0, 80), complete: i.complete, nw: i.naturalWidth })),
  title0: document.querySelector('.history-title')?.textContent || 'none',
  boxes: (() => {
    const box = document.querySelector('.player-box')
    const xg = document.querySelector('.xgplayer')
    const start = document.querySelector('.xgplayer-start')
    const r = (el) => el ? `${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}@${Math.round(el.getBoundingClientRect().left)}` : 'null'
    return `box=${r(box)} xg=${r(xg)} start=${r(start)} vw=${innerWidth}`
  })(),
  structure: (() => {
    const box = document.querySelector('.player-box')
    if (!box) return 'no-box'
    const walk = (el, d) => {
      if (d > 3) return ''
      const cls = typeof el.className === 'string' ? el.className.slice(0, 60) : ''
      const st = el.getAttribute && el.getAttribute('style')
      return '  '.repeat(d) + el.tagName + (cls ? '.' + cls.split(' ').join('.') : '') + (st ? ' {' + st.slice(0, 120) + '}' : '') + '\n' +
        Array.from(el.children).map(c => walk(c, d + 1)).join('')
    }
    return walk(box, 0)
  })(),
  toasts: window.__toasts || [],
  vid: (() => {
    const v = document.querySelector('video')
    return v
      ? `ct=${v.currentTime.toFixed(1)} rs=${v.readyState} dur=${Number.isFinite(v.duration) ? v.duration.toFixed(1) : '?'} err=${v.error?.code || 0} src=${v.getAttribute('src') || v.currentSrc}`
      : 'none'
  })(),
  items: document.querySelectorAll('.history-item').length,
  hasLoadMoreBtn: document.body.innerText.includes('加载更多'),
  finished: document.body.innerText.includes('没有更多了'),
  header: !!document.querySelector('.mobile-header, header'),
  tabbar: (() => {
    const el = document.querySelector('.van-tabbar')
    if (!el) return 'none'
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return `rect=${Math.round(r.top)}-${Math.round(r.bottom)} pos=${cs.position} display=${cs.display} z=${cs.zIndex} bg=${cs.backgroundColor}`
  })(),
  scrollY: Math.round(window.scrollY),
  tabbarActiveBg: (() => {
    const el = document.querySelector('.van-tabbar-item--active')
    return el ? getComputedStyle(el).backgroundColor : 'none'
  })(),
  scroll: `${document.documentElement.scrollHeight}/${document.documentElement.clientHeight}`,
  mc: (() => {
    const el = document.querySelector('.main-content')
    if (!el) return 'none'
    return `${el.className} h=${Math.round(el.getBoundingClientRect().height)} minH=${getComputedStyle(el).minHeight}`
  })(),
  kids: [...document.querySelectorAll('#app > *')].map(e => `${e.tagName}.${(e.className || '').toString().split(' ').slice(0, 2).join('.')}:${Math.round(e.getBoundingClientRect().height)}`)
}))
console.log('url=', page.url(), JSON.stringify(probe), 'errors=', errors.join(' ; ') || 'none')
fs.writeFileSync('probe-latest.json', JSON.stringify(probe, null, 2))
await browser.close()
