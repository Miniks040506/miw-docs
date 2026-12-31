// Chấm câu đố ngay trên trang. Tắt JavaScript thì vẫn đọc được câu hỏi và mở được đáp án.
{
  const vi = document.documentElement.lang === 'vi'
  const say = (a, b) => (vi ? a : b)
  const KEY = 'miw.guide.practice'
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }
  const solved = read()
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(solved)) } catch { /* Không nhớ được thì thôi. */ } }
  const make = (tag, props) => Object.assign(document.createElement(tag), props)
  const has = (ask) => !!solved[ask.dataset.lesson]?.includes(Number(ask.dataset.n))

  function progress() {
    for (const link of document.querySelectorAll('#muc-luc [data-asks]')) {
      const done = (solved[link.dataset.page]?.length ?? 0) >= Number(link.dataset.asks)
      link.classList.toggle('done', done)
      if (done) link.title = document.body.dataset.done
      else link.removeAttribute('title')
    }
    for (const part of document.querySelectorAll('.drill')) {
      const score = part.querySelector('.score')
      if (!score) continue
      const asks = [...part.querySelectorAll('.ask')]
      score.hidden = false
      score.textContent = `${asks.filter(has).length}/${asks.length}`
    }
    for (const ask of document.querySelectorAll('.ask')) ask.classList.toggle('solved', has(ask))
  }

  for (const ask of document.querySelectorAll('.ask')) {
    const { lesson, n, kind } = ask.dataset
    const details = ask.querySelector('details')
    const verdict = make('p', { className: 'verdict' })
    verdict.setAttribute('role', 'status')
    const check = make('button', { type: 'button', className: 'check', textContent: say('Kiểm tra', 'Check') })
    const row = make('div', { className: 'row' })
    row.append(check, verdict)
    details.before(row)
    const tell = (right, text) => {
      ask.classList.toggle('right', right === true)
      ask.classList.toggle('wrong', right === false)
      verdict.textContent = text
    }
    const win = () => {
      tell(true, say('Đúng rồi.', 'Correct.'))
      details.open = true
      if (!has(ask)) { (solved[lesson] ??= []).push(Number(n)); keep() }
      progress()
    }
    ask.addEventListener('input', () => tell(null, ''))
    if (kind === 'quiz') check.onclick = () => {
      const picked = ask.querySelector('input:checked')
      if (!picked) return tell(null, say('Chọn một câu trả lời trước đã.', 'Choose an answer first.'))
      if ('right' in picked.dataset) win()
      else tell(false, say('Chưa đúng. Thử câu khác nhé.', 'Not quite. Try another one.'))
    }
    else {
      const blanks = [...ask.querySelectorAll('input')]
      const tidy = (text) => text.trim().replace(/\s+/g, ' ').replace(/^["“”](.*)["“”]$/, '$1')
      check.onclick = () => {
        let near = false
        const good = blanks.map((blank) => {
          const typed = tidy(blank.value)
          const wanted = blank.dataset.answer.split('|')
          const right = wanted.includes(typed)
          if (!right && wanted.some((w) => w.toLowerCase() === typed.toLowerCase())) near = true
          blank.setAttribute('aria-invalid', String(!right))
          return right
        })
        if (good.every(Boolean)) return win()
        tell(false, near ? say('Gần đúng. Xem lại chữ hoa và chữ thường.', 'Almost. Check capital and lowercase letters.')
          : blanks.length > 1 ? say(`Đúng ${good.filter(Boolean).length}/${blanks.length} chỗ. Sửa ô có viền đỏ.`, `${good.filter(Boolean).length} of ${blanks.length} right. Fix the boxes outlined in red.`)
            : say('Chưa đúng. Thử lại nhé.', 'Not quite. Try again.'))
      }
      for (const blank of blanks) {
        blank.oninput = () => blank.removeAttribute('aria-invalid')
        blank.onkeydown = (e) => { if (e.key === 'Enter') check.click() }
      }
    }
  }

  const lead = document.querySelector('body:is([data-page=quiz], [data-page=exercises]) main > p:not(.lead)')
  if (lead) {
    const again = make('button', { type: 'button', className: 'again', textContent: say('Làm lại từ đầu', 'Start over') })
    again.onclick = () => {
      for (const ask of document.querySelectorAll('.ask')) if (has(ask)) solved[ask.dataset.lesson] = solved[ask.dataset.lesson].filter((x) => x !== Number(ask.dataset.n))
      keep()
      location.reload()
    }
    lead.append(' ', again)
  }
  progress()
}
