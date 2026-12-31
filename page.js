// Trang vẫn đọc được khi tắt JavaScript: hai cách làm khi đó hiện nối tiếp nhau.
const { copy, copied, none } = document.body.dataset
const all = (query, from = document) => [...from.querySelectorAll(query)]
const recall = () => { try { return localStorage.getItem('miw.guide.way') } catch { return null } }

// Hai cách làm đứng cạnh nhau thành hai tab. Chọn một lần, mọi bài theo cách đó.
const groups = []
for (const first of all('.way')) {
  if (first.closest('.ways')) continue
  const second = first.nextElementSibling?.matches('.way') ? first.nextElementSibling : null
  if (!second) continue
  const box = document.createElement('div')
  box.className = 'ways'
  const tabs = document.createElement('div')
  tabs.className = 'tabs'
  tabs.setAttribute('role', 'tablist')
  first.before(box)
  box.append(tabs, first, second)
  const buttons = [first, second].map((panel, i) => {
    const button = document.createElement('button')
    panel.id = `cach-${groups.length}-${i}`
    panel.setAttribute('role', 'tabpanel')
    Object.assign(button, { type: 'button', textContent: panel.querySelector('.way-name').textContent })
    button.setAttribute('role', 'tab')
    button.setAttribute('aria-controls', panel.id)
    button.onclick = () => {
      const top = button.getBoundingClientRect().top
      choose(panel.dataset.way)
      scrollBy({ top: button.getBoundingClientRect().top - top, behavior: 'instant' })
      try { localStorage.setItem('miw.guide.way', panel.dataset.way) } catch { /* Không nhớ được thì thôi. */ }
    }
    button.onkeydown = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const next = buttons[1 - i]; next.click(); next.focus() } }
    tabs.append(button)
    return button
  })
  groups.push({ buttons, panels: [first, second] })
}
function choose(way) {
  for (const { buttons, panels } of groups) {
    const at = Math.max(0, panels.findIndex((p) => p.dataset.way === way))
    panels.forEach((p, i) => { p.hidden = i !== at; buttons[i].setAttribute('aria-selected', String(i === at)); buttons[i].tabIndex = i === at ? 0 : -1 })
  }
}
choose(recall())

for (const box of all('.code:not(.ask .code)')) {
  const button = document.createElement('button')
  Object.assign(button, { type: 'button', className: 'copy', textContent: copy })
  button.onclick = async () => {
    await navigator.clipboard.writeText(box.querySelector('code').textContent)
    button.textContent = copied
    setTimeout(() => (button.textContent = copy), 1500)
  }
  box.append(button)
}

// Hình bấm vào thì phóng to ngay tại trang.
const viewer = document.createElement('dialog')
viewer.className = 'viewer'
viewer.onclick = () => viewer.close()
document.body.append(viewer)
for (const link of all('.shot')) link.onclick = (e) => {
  if (e.ctrlKey || e.metaKey) return
  e.preventDefault()
  const big = document.createElement('img')
  Object.assign(big, { src: link.href, alt: link.firstElementChild.alt })
  viewer.replaceChildren(big)
  viewer.showModal()
}

const menu = document.querySelector('.menu')
menu.onclick = () => menu.setAttribute('aria-expanded', String(document.body.classList.toggle('open')))
document.querySelector('#muc-luc [aria-current]')?.scrollIntoView({ block: 'center' })

// Tìm không cần gõ dấu.
const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
const input = document.querySelector('.find input')
const list = document.querySelector('.find ul')
let pages
const load = () => (pages ??= fetch('../tim.json').then((r) => r.json()).then((rows) => rows.map((r) => ({ ...r, title: plain(r.t), head: plain(r.h), text: plain(r.x) }))))
input.onfocus = () => void load()
input.oninput = async () => {
  const words = plain(input.value).split(/\s+/).filter(Boolean)
  const rows = await load()
  const score = (r) => words.reduce((sum, w) => sum + (r.title.includes(w) ? 5 : 0) + (r.head.includes(w) ? 4 : 0) + (r.text.includes(w) ? 1 : 0), 0)
  const found = words.length ? rows.filter((r) => words.every((w) => r.title.includes(w) || r.head.includes(w) || r.text.includes(w))).map((r) => [score(r), r]).sort((a, b) => b[0] - a[0]).slice(0, 8) : []
  list.replaceChildren(...found.map(([, r]) => {
    const item = document.createElement('li')
    const link = document.createElement('a')
    link.href = `../${r.u}`
    link.append(Object.assign(document.createElement('b'), { textContent: r.h || r.t }), Object.assign(document.createElement('small'), { textContent: r.h ? r.t : r.x.slice(0, 90) }))
    link.onclick = () => (list.hidden = true)
    item.append(link)
    return item
  }), ...(words.length && !found.length ? [Object.assign(document.createElement('li'), { textContent: none })] : []))
  list.hidden = !words.length
}
document.querySelector('.find').onkeydown = (e) => {
  const links = all('a', list)
  const at = links.indexOf(document.activeElement)
  if (e.key === 'Escape') { list.hidden = true; input.focus() }
  if (e.key === 'Enter' && document.activeElement === input) links[0]?.click()
  if (e.key === 'ArrowDown') { e.preventDefault(); links[at + 1]?.focus() }
  if (e.key === 'ArrowUp') { e.preventDefault(); (links[at - 1] ?? input).focus() }
}
document.addEventListener('click', (e) => { if (!e.target.closest('.find')) list.hidden = true })
document.addEventListener('keydown', (e) => { if (e.key === '/' && !e.target.closest('input')) { e.preventDefault(); input.focus() } })

const links = new Map(all('.inside a').map((a) => [a.hash.slice(1), a]))
const seen = new IntersectionObserver((rows) => {
  for (const { target, isIntersecting } of rows) if (isIntersecting) for (const [id, a] of links) a.toggleAttribute('aria-current', id === target.id)
}, { rootMargin: '-70px 0px -70% 0px' })
all('main :is(h2, h3)').forEach((h) => seen.observe(h))
