describe('typing-effect', function () {
  describe('element creation', function () {
    it('creates from document.createElement', function () {
      const el = document.createElement('typing-effect')
      assert.equal('TYPING-EFFECT', el.nodeName)
    })

    it('creates from constructor', function () {
      const el = new window.TypingEffectElement()
      assert.equal('TYPING-EFFECT', el.nodeName)
    })
  })

  describe('after tree insertion', function () {
    beforeEach(function () {
      document.body.innerHTML = `
        <typing-effect></typing-effect>
      `
    })

    afterEach(function () {
      document.body.innerHTML = ''
    })

    it('initiates', function () {
      const ce = document.querySelector('typing-effect')
      assert.equal(ce.textContent, '')
    })
  })

  describe('content typing', function () {
    it('preserves existing nodes and types a supplementary character in one step', async function () {
      const element = document.createElement('typing-effect')
      element.setAttribute('data-lines', JSON.stringify(['\u{1f680}']))
      element.setAttribute('data-character-delay', '1')
      const content = document.createElement('span')
      content.setAttribute('data-target', 'typing-effect.content')
      const prefix = document.createElement('strong')
      prefix.textContent = 'Go'
      content.append(prefix)
      element.append(content)
      const frames = []
      const observer = new MutationObserver(() => frames.push(content.textContent))
      observer.observe(content, {childList: true, characterData: true, subtree: true})
      const complete = once(element, 'typing:complete')
      document.body.append(element)
      await complete
      observer.disconnect()
      element.remove()

      assert.deepEqual(frames, ['Go\u{1f680}'])
      assert.strictEqual(content.firstChild, prefix)
    })

    it('types a single line', async function () {
      const line = 'Welcome to GitHub!'
      const container = document.createElement('div')
      container.innerHTML = `
        <typing-effect data-lines='["${line}"]'>
          <span data-target="typing-effect.content"></span>
          <span data-target="typing-effect.cursor">|</span>
        </typing-effect>
      `
      const typingEffectElement = container.querySelector('typing-effect')
      const contentSpan = container.querySelector('span[data-target="typing-effect.content"]')
      document.body.append(container)

      await once(typingEffectElement, 'typing:complete')

      assert.equal(contentSpan.innerHTML, line)
    })

    it('types multiple lines', async function () {
      const lineOne = 'Welcome!'
      const lineTwo = 'Let‘s begin'
      const container = document.createElement('div')
      container.innerHTML = `
        <typing-effect data-lines='["${lineOne}", "${lineTwo}"]'>
          <span data-target="typing-effect.content"></span>
          <span data-target="typing-effect.cursor">|</span>
        </typing-effect>
      `
      const typingEffectElement = container.querySelector('typing-effect')
      const contentSpan = container.querySelector('span[data-target="typing-effect.content"]')
      document.body.append(container)

      await once(typingEffectElement, 'typing:complete')

      assert.equal(contentSpan.innerHTML, `${lineOne}<br>${lineTwo}`)
    })
  })

  describe('delay attributes', function () {
    let realMatchMedia
    before(() => {
      realMatchMedia = window.matchMedia
      window.matchMedia = mediaString => {
        if (mediaString === '(prefers-reduced-motion)') {
          return {matches: false}
        }
        return realMatchMedia(mediaString)
      }
    })

    after(() => {
      window.matchMedia = realMatchMedia
    })

    it('uses defaults when no delays specified', function () {
      const typingEffectElement = document.createElement('typing-effect')
      document.body.append(typingEffectElement)

      assert.equal(typingEffectElement.characterDelay, 40)
      assert.equal(typingEffectElement.lineDelay, 40)
    })

    it('preserves zero delay attributes and property values', function () {
      const element = document.createElement('typing-effect')
      element.setAttribute('data-character-delay', '0')
      element.setAttribute('data-line-delay', '0')
      assert.strictEqual(element.characterDelay, 0)
      assert.strictEqual(element.lineDelay, 0)

      element.characterDelay = 20
      element.lineDelay = 20
      element.characterDelay = 0
      element.lineDelay = 0
      assert.strictEqual(element.characterDelay, 0)
      assert.strictEqual(element.lineDelay, 0)

      for (const value of ['', ' ', '\n', '0.5']) {
        element.setAttribute('data-character-delay', value)
        element.setAttribute('data-line-delay', value)
        assert.strictEqual(element.characterDelay, 40)
        assert.strictEqual(element.lineDelay, 40)
      }
    })

    it('uses specified delay attributes instead of using defaults', function () {
      const characterDelay = 20
      const lineDelay = 20
      document.body.innerHTML = `
        <typing-effect data-character-delay="${characterDelay}" data-line-delay="${lineDelay}">
        </typing-effect>
      `
      const typingEffectElement = document.querySelector('typing-effect')

      assert.equal(typingEffectElement.characterDelay, characterDelay)
      assert.equal(typingEffectElement.lineDelay, lineDelay)
    })
  })

  describe('a11y considerations', function () {
    let realMatchMedia
    before(() => {
      realMatchMedia = window.matchMedia
      window.matchMedia = mediaString => {
        if (mediaString === '(prefers-reduced-motion)') {
          return {matches: true}
        }
        return realMatchMedia(mediaString)
      }
    })

    after(() => {
      window.matchMedia = realMatchMedia
    })

    it('sets delay to 0 when media query matches (prefers-reduced-motion)', function () {
      const typingEffectElement = document.createElement('typing-effect')
      document.body.append(typingEffectElement)

      assert.equal(window.matchMedia('(prefers-reduced-motion)').matches, true)
      assert.equal(typingEffectElement.characterDelay, 0)
      assert.equal(typingEffectElement.lineDelay, 0)
    })
  })
})

function once(element, eventName) {
  return new Promise(resolve => {
    element.addEventListener(eventName, resolve, {once: true})
  })
}
