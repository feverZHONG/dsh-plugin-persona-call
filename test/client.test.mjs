import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

let loaded
globalThis.window = {
  __ModuleLoader__: {
    load(definition) { loaded = definition },
  },
}
const clientSource = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
eval(clientSource)

const hooks = {
  useEffect() {},
  useMemo(fn) { return fn() },
  useRef(value) { return { current: value } },
  useState(initial) { return [typeof initial === 'function' ? initial() : initial, () => {}] },
  useSyncExternalStore(subscribe, getSnapshot) { return getSnapshot() },
}
const module = loaded.factory(() => ({
  createElement(type, props, ...children) { return { type, props: props ?? {}, children } },
  ...hooks,
}))
const {
  locales,
  ERROR_KEYS,
  normalizeProfile,
  DEFAULT_PROFILE,
  buildSystemPrompt,
  splitSpeechSentences,
  joinSpeechSentences,
  normalizeHistory,
  normalizePersonaAvatar,
  normalizeKeypadInput,
  callViewFor,
  trimHistory,
  encodePcm16Wav,
  rmsLevel,
  pcm16ToFloat32,
  createPcmPlayer,
  createCallApi,
  createCallController,
  formatCallText,
  describeCallError,
  readPersonaCallProfile,
  writePersonaCallProfile,
  PERSONA_CALL_GREETING_KEY,
  normalizeGreetingSettings,
  readGreetingSettings,
  writeGreetingSettings,
  greetingKeyFor,
  readSelectedWorkbenchPersonaId,
  writeSelectedWorkbenchPersonaId,
  PERSONA_CALL_SELECTED_PERSONA_KEY,
  supportedPersonaVoice,
  PERSONA_CALL_EXTENSIONS_KEY,
  KEYPAD_ROWS,
  KEYPAD_LETTERS,
  layoutFor,
  readExtensionBook,
  writeExtensionBook,
  allocateExtensions,
  resolveExtensionCode,
  extensionCodeFor,
  buildContactDirectory,
  buildT9Index,
  t9Suggestions,
  latinT9Variant,
  appendKeypadInput,
  backspaceKeypadInput,
  appendDialQuery,
  PHONE_KEY_CONFIRM_TEXT,
  PHONE_KEY_CANCEL_TEXT,
  MAX_GREETING_CHARS,
  OPENING_USER_TEXT,
  CALL_RECORDS_KEY,
  createCallRecord,
  readCallRecords,
  writeCallRecords,
  formatRecordTranscript,
  normalizeSummaryText,
  normalizeRecordTitle,
  effectiveRecordTitle,
  recordSearchText,
  filterCallRecords,
  renameCallRecord,
  saveRecordSummary,
  createRecordBackup,
  serializeRecordBackup,
  parseRecordBackup,
  mergeImportedRecords,
  CALL_RECORD_BACKUP_FORMAT,
  CALL_RECORD_BACKUP_VERSION,
  MAX_SAVED_RECORDS,
  MAX_RECORD_TITLE_CHARS,
  MAX_RECORD_BACKUP_BYTES,
  PersonaCallPage,
  ERROR_KEYS: errorKeys,
} = module.__test

test('client registers under the package id and exposes the expected plugin shape', () => {
  assert.equal(loaded.id, '@feverZHONG/dsh-plugin-persona-call')
  assert.deepEqual(module.inject, ['slots', 'locale', 'layout'])
  assert.equal(typeof module.apply, 'function')
  assert.equal(errorKeys, ERROR_KEYS)
})

test('generated version badge is injected from package.json instead of handwritten', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const target = /^>\s*\*\*v([0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?)[（(]/m.exec(readme)?.[1]
  assert.ok(target)
  assert.ok(clientSource.includes(`h('span', { className: 'pc-badge' }, \`v\${${JSON.stringify(target)}}\`)`))
  assert.equal(clientSource.includes('__PLUGIN_VERSION__'), false)
})

test('Chinese and English UI dictionaries have identical keys and readable values', () => {
  const zhKeys = Object.keys(locales.zh).sort()
  const enKeys = Object.keys(locales.en).sort()
  assert.deepEqual(zhKeys, enKeys)
  for (const key of zhKeys) {
    assert.ok(typeof locales.zh[key] === 'string' && locales.zh[key].length > 0, `zh ${key}`)
    assert.ok(typeof locales.en[key] === 'string' && locales.en[key].length > 0, `en ${key}`)
    assert.doesNotMatch(locales.en[key], /[\u3400-\u9fff]/u, `English value contains Chinese: ${key}`)
    const zhPlaceholders = [...locales.zh[key].matchAll(/\{([a-z]+)\}/g)].map(m => m[1]).sort()
    const enPlaceholders = [...locales.en[key].matchAll(/\{([a-z]+)\}/g)].map(m => m[1]).sort()
    assert.deepEqual(zhPlaceholders, enPlaceholders, `placeholder mismatch: ${key}`)
  }
  for (const key of Object.values(ERROR_KEYS)) {
    assert.ok(key in locales.zh && key in locales.en, key)
  }
  const tZh = key => locales.zh[key]
  const tEn = key => locales.en[key]
  assert.match(describeCallError(tZh, { code: 'mic-denied' }), /麦克风权限被拒绝/)
  assert.match(describeCallError(tEn, { code: 'no-such-code' }), /no-such-code/)
  assert.equal(formatCallText(tZh, 'call.context', { turns: 3, more: '' }), '本通上下文：3 轮')
})

test('workbench and contacts hints name the companion plugin and its existing entry points', () => {
  for (const lang of ['zh', 'en']) {
    for (const key of ['workbench.hint', 'workbench.unavailable', 'contacts.hint']) {
      assert.match(locales[lang][key], /dsh-plugin-persona-workbench/, `${lang} ${key} names the companion plugin`)
    }
  }
  for (const key of ['workbench.hint', 'workbench.unavailable', 'contacts.hint']) {
    assert.ok(locales.zh[key].includes('角色人设') && locales.zh[key].includes('打开工作台'), `zh ${key} points to existing entries`)
    assert.ok(locales.en[key].includes('Personas') && locales.en[key].includes('Open workbench'), `en ${key} points to existing entries`)
  }
})

test('profile storage validates data and falls back to a starter profile', () => {
  const memory = new Map()
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) }
  const fallback = readPersonaCallProfile(storage)
  assert.equal(fallback.name, '小深')
  assert.equal(writePersonaCallProfile(storage, { name: '  阿岚 ', instruction: ' 温柔 ', voice: 'tide' }), true)
  assert.deepEqual(readPersonaCallProfile(storage), { name: '阿岚', instruction: '温柔', voice: 'tide' })
  assert.equal(writePersonaCallProfile(storage, { name: '', instruction: 'x', voice: 'tide' }), false)
  memory.set('dsh.persona-call.profile.v1', '{bad json')
  assert.equal(readPersonaCallProfile(storage).voice, 'stella')
})

test('opening greeting settings migrate to v2, keep per-role lines local, and stay bounded', () => {
  const memory = new Map()
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) }
  assert.deepEqual(readGreetingSettings(storage), { version: 2, enabled: false, mode: 'preset', lines: {} })
  assert.deepEqual(normalizeGreetingSettings(null), { version: 2, enabled: false, mode: 'preset', lines: {} })
  assert.deepEqual(normalizeGreetingSettings({ enabled: 'yes', line: '  喂，是我。  ' }), { version: 2, enabled: false, mode: 'preset', lines: { local: '喂，是我。' } })
  const tooLong = '长'.repeat(MAX_GREETING_CHARS + 3)
  assert.equal(Array.from(normalizeGreetingSettings({ enabled: true, line: tooLong }).lines.local).length, MAX_GREETING_CHARS)
  const current = {
    version: 2, enabled: true, mode: 'generated',
    lines: { [greetingKeyFor('')]: '  小深的句子 ', [greetingKeyFor('persona-1')]: '莉娅的句子', 'bad key': '忽略' },
  }
  assert.equal(greetingKeyFor(''), 'local')
  assert.equal(greetingKeyFor('persona-1'), 'persona:persona-1')
  assert.deepEqual(normalizeGreetingSettings(current), {
    version: 2, enabled: true, mode: 'generated', lines: { local: '小深的句子', 'persona:persona-1': '莉娅的句子' },
  })
  assert.equal(writeGreetingSettings(storage, current), true)
  assert.ok(memory.has(PERSONA_CALL_GREETING_KEY))
  assert.deepEqual(readGreetingSettings(storage), normalizeGreetingSettings(current))
  memory.set('dsh.persona-call.greeting.v1', JSON.stringify({ enabled: true, line: '旧版的一句话' }))
  memory.delete(PERSONA_CALL_GREETING_KEY)
  assert.deepEqual(readGreetingSettings(storage), { version: 2, enabled: true, mode: 'preset', lines: { local: '旧版的一句话' } })
  memory.set(PERSONA_CALL_GREETING_KEY, '{bad')
  assert.deepEqual(readGreetingSettings(storage), { version: 2, enabled: true, mode: 'preset', lines: { local: '旧版的一句话' } })
  memory.delete('dsh.persona-call.greeting.v1')
  assert.deepEqual(readGreetingSettings(storage), { version: 2, enabled: false, mode: 'preset', lines: {} })
  const broken = { getItem() { throw new Error('denied') }, setItem() { throw new Error('quota') } }
  assert.deepEqual(readGreetingSettings(broken), { version: 2, enabled: false, mode: 'preset', lines: {} })
  assert.equal(writeGreetingSettings(broken, current), false)
})

test('the last selected workbench persona is remembered and cleared as a preference only', () => {
  const values = new Map()
  const storage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  }
  assert.equal(readSelectedWorkbenchPersonaId(storage), '')
  assert.equal(writeSelectedWorkbenchPersonaId(storage, 'persona-1'), true)
  assert.equal(values.get(PERSONA_CALL_SELECTED_PERSONA_KEY), 'persona-1')
  assert.equal(readSelectedWorkbenchPersonaId(storage), 'persona-1')
  assert.equal(writeSelectedWorkbenchPersonaId(storage, ''), true)
  assert.equal(values.has(PERSONA_CALL_SELECTED_PERSONA_KEY), false)
  assert.equal(readSelectedWorkbenchPersonaId(storage), '')

  values.set(PERSONA_CALL_SELECTED_PERSONA_KEY, 'x'.repeat(201))
  assert.equal(readSelectedWorkbenchPersonaId(storage), '', 'oversized saved ids are ignored')
  values.set(PERSONA_CALL_SELECTED_PERSONA_KEY, 'bad\nid')
  assert.equal(readSelectedWorkbenchPersonaId(storage), '', 'control characters cannot become a saved id')

  const broken = { getItem() { throw new Error('denied') }, setItem() { throw new Error('denied') }, removeItem() { throw new Error('denied') } }
  assert.equal(readSelectedWorkbenchPersonaId(broken), '')
  assert.equal(writeSelectedWorkbenchPersonaId(broken, 'persona-1'), false)
  assert.equal(writeSelectedWorkbenchPersonaId(broken, ''), false)
  assert.equal(supportedPersonaVoice({ voice: { source: 'dsh', id: 'tide' } }), 'tide')
  assert.equal(supportedPersonaVoice({ voice: { source: 'dsh', id: 'not-installed' } }), null)
  assert.equal(supportedPersonaVoice({ voice: { source: 'other', id: 'stella' } }), null)
  assert.equal(supportedPersonaVoice(null), null)
})

test('telephone extensions are assigned once, resolved exactly, and never recycled after deletion', () => {
  assert.equal(KEYPAD_ROWS.flat().join(''), '123456789*0#')
  const values = new Map()
  const storage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
  }
  let allocation = allocateExtensions({ next: 1, byId: {} }, ['p1', 'p2', 'p1'])
  assert.deepEqual(allocation.book.byId, { p1: 1, p2: 2 })
  assert.equal(allocation.changed, true)
  assert.equal(writeExtensionBook(storage, allocation.book), true)
  assert.deepEqual(readExtensionBook(storage), allocation.book)

  allocation = allocateExtensions(allocation.book, ['p1', 'p2'])
  assert.equal(allocation.changed, false, 'the same list keeps the same codes')
  allocation = allocateExtensions(allocation.book, ['p1', 'p2', 'p3'])
  assert.deepEqual(allocation.book.byId, { p1: 1, p2: 2, p3: 3 })

  allocation = allocateExtensions(allocation.book, ['p1', 'p3'])
  assert.deepEqual(allocation.book.byId, { p1: 1, p3: 3 }, 'the removed code is pruned from the current callable list')
  allocation = allocateExtensions(allocation.book, ['p1', 'p3', 'p4'])
  assert.deepEqual(allocation.book.byId, { p1: 1, p3: 3, p4: 4 }, 'a new persona does not inherit the deleted code')
  assert.equal(extensionCodeFor(allocation.book, 'p3'), '3')
  assert.equal(extensionCodeFor(allocation.book, 'missing'), '')

  const personas = [{ id: 'p1', name: '甲' }, { id: 'p3', name: '丙' }, { id: 'p4', name: '丁' }]
  assert.deepEqual(resolveExtensionCode('0', allocation.book, personas), { kind: 'local', personaId: '' })
  assert.deepEqual(resolveExtensionCode('3', allocation.book, personas), { kind: 'workbench', personaId: 'p3', persona: personas[1] })
  assert.equal(resolveExtensionCode('03', allocation.book, personas), null, 'leading zeros are not silently normalized')
  assert.equal(resolveExtensionCode('2', allocation.book, personas), null, 'deleted extensions cannot call another role')
  assert.equal(resolveExtensionCode('4', allocation.book, [{ id: 'p1' }]), null, 'a missing current persona cannot be called')
  assert.equal(resolveExtensionCode('abcd', allocation.book, personas), null)

  values.set(PERSONA_CALL_EXTENSIONS_KEY, '{broken')
  assert.deepEqual(readExtensionBook(storage), { next: 1, byId: {} })
  const broken = { getItem() { throw new Error('denied') }, setItem() { throw new Error('denied') } }
  assert.deepEqual(readExtensionBook(broken), { next: 1, byId: {} })
  assert.equal(writeExtensionBook(broken, allocation.book), false)
})

test('keypad input accepts only telephone characters, one bounded string at a time', () => {
  assert.equal(normalizeKeypadInput('123*#'), '123*#')
  assert.equal(normalizeKeypadInput(''), null)
  assert.equal(normalizeKeypadInput(' 12*# '), '12*#')
  assert.equal(normalizeKeypadInput('12a'), null)
  assert.equal(normalizeKeypadInput('１２'), null)
  assert.equal(normalizeKeypadInput('1'.repeat(32)).length, 32)
  assert.equal(normalizeKeypadInput('1'.repeat(33)), null)
  let value = ''
  for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']) {
    value = appendKeypadInput(value, key)
  }
  assert.equal(value, '123456789*0#')
  assert.equal(appendKeypadInput(value, 'a'), value)
  assert.equal(appendKeypadInput('', 'x'), '')
  assert.equal(appendKeypadInput('1'.repeat(32), '2'), '1'.repeat(32))
  assert.equal(backspaceKeypadInput('12*'), '12')
  assert.equal(backspaceKeypadInput(''), '')
  assert.equal(appendDialQuery('', '5'), '5')
  assert.equal(appendDialQuery('5492', '4'), '54924', 'a fifth digit is a T9 query, not an extension')
  assert.equal(appendDialQuery('123456789012', '3'), '123456789012', 'T9 query length stops at 12 digits')
  assert.equal(appendDialQuery('12', '*'), '12')
  assert.equal(appendDialQuery('12', 'a'), '12')
})

test('window layout uses the DSH pane box and falls back safely when it is unknown', () => {
  assert.deepEqual(layoutFor(473, 861), { compactSettings: true, narrow: true, short: true })
  assert.deepEqual(layoutFor(360, 640), { compactSettings: true, narrow: true, short: true })
  assert.deepEqual(layoutFor(320, 568), { compactSettings: true, narrow: true, short: true })
  assert.deepEqual(layoutFor(860, 700), { compactSettings: false, narrow: false, short: true })
  assert.deepEqual(layoutFor(900, 900), { compactSettings: false, narrow: false, short: true })
  assert.deepEqual(layoutFor(1100, 1000), { compactSettings: false, narrow: false, short: false })
  assert.deepEqual(layoutFor(0, 0), { compactSettings: true, narrow: true, short: true })
  assert.deepEqual(layoutFor(undefined, null), { compactSettings: true, narrow: true, short: true })
})

test('compact dialer keeps readable phone sizes instead of shrinking the whole page', () => {
  assert.match(clientSource, /\.pc-idleShell\[data-layout-height="compact"\] \.pc-dialContact \.pc-presenceDial \{ --pc-presence-size:72px; \}/)
  assert.match(clientSource, /\.pc-idleShell\[data-layout-height="compact"\] \.pc-keypadGrid-dial \.pc-keyMain \{ font-size:32px; line-height:34px; \}/)
  assert.match(clientSource, /\.pc-idleShell\[data-layout-height="compact"\] \.pc-callButton \{ --pc-call-diameter:66px;/)
})

test('contacts list stable extensions and never invents system contacts or missing avatars', () => {
  assert.deepEqual(KEYPAD_LETTERS, {
    2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ',
  })
  const allocation = allocateExtensions({ next: 1, byId: {} }, ['zeta', 'alpha', 'middle']).book
  const contacts = buildContactDirectory(allocation, [
    { id: 'zeta', name: 'Zed', revision: 4 },
    { id: 'alpha', name: 'Alpha', revision: 2 },
    { id: 'middle', name: 'Mid', revision: 1 },
    { id: 'middle', name: 'Duplicate ignored', revision: 1 },
    { id: 'no-extension', name: 'No number', revision: 8 },
  ], { name: '  Local Me  ' })
  assert.deepEqual(contacts.map(contact => [contact.name, contact.extension, contact.source]), [
    ['Local Me', '0', 'local'],
    ['Zed', '1', 'workbench'],
    ['Alpha', '2', 'workbench'],
    ['Mid', '3', 'workbench'],
    ['No number', '', 'workbench'],
  ])
  assert.equal('avatar' in contacts[1], false, 'contacts use initials instead of fetching every avatar')
  assert.equal(contacts[1].revision, 4)
  assert.equal(contacts[0].revision, null)
  assert.deepEqual(buildContactDirectory({ next: 1, byId: {} }, [], { name: ' ' }).map(contact => contact.name), [DEFAULT_PROFILE.name])
  assert.deepEqual(buildContactDirectory(allocation, null, { name: 'Local' }).map(contact => contact.id), [''])
  const offscreen = contacts.find(contact => contact.name === 'No number')
  assert.equal(offscreen.extension, '')
  assert.equal(resolveExtensionCode('', allocation, [{ id: 'no-extension' }]), null)
})

test('T9 finds Chinese full pinyin, initials, Latin names, and keeps exact extensions separate', () => {
  const contacts = [
    { key: 'a', id: '', name: '小深', extension: '0', source: 'local' },
    { key: 'b', id: 'b', name: '莉娅', extension: '1', source: 'workbench' },
    { key: 'c', id: 'c', name: 'Liya', extension: '2', source: 'workbench' },
    { key: 'd', id: 'd', name: 'Doctor Who', extension: '3', source: 'workbench' },
    { key: 'e', id: 'e', name: '小深 AI', extension: '4', source: 'workbench' },
    { key: 'f', id: 'f', name: '吕安', extension: '5', source: 'workbench' },
    { key: 'g', id: 'g', name: '曾乐', extension: '6', source: 'workbench' },
    { key: 'h', id: 'h', name: '没有分机', extension: '', source: 'workbench' },
  ]
  const index = buildT9Index(contacts)
  const names = query => t9Suggestions(index, query).map(contact => contact.name)
  assert.deepEqual(names('54'), ['莉娅', 'Liya'], '莉娅 liya and Latin Liya share the 5492/54 prefix')
  assert.deepEqual(names('59'), ['莉娅'], 'Chinese initials l-y -> 5-9')
  assert.equal(names('94267436').includes('小深'), true)
  assert.equal(names('97').includes('小深'), true)
  assert.equal(names('9426743624').includes('小深 AI'), true)
  assert.equal(names('972').includes('小深 AI'), true)
  assert.deepEqual(names('39'), ['Doctor Who'], 'Latin initials d-w -> 3-9')
  assert.equal(names('5826').includes('吕安'), true, 'ü is searchable through the v key')
  assert.equal(names('2364').includes('曾乐'), true, 'default Cheng/Le pronunciation also stays searchable')
  assert.equal(names('9364').includes('曾乐'), true, 'surname Zeng/Yue pronunciation is included')
  assert.equal(names('942674').includes('没有分机'), false, 'contacts without an extension cannot be selected from dial results')
  assert.deepEqual(names('000'), [])
  assert.deepEqual(names(''), [])
  assert.deepEqual(t9Suggestions(index, '54', 1).length, 1)
  assert.equal(t9Suggestions(index, '54', 1)[0].name, '莉娅')
  assert.equal(t9Suggestions(index, '54').length <= 8, true)
})

test('T9 degrades to exact Latin matches when pinyin is unavailable and never changes exact extension resolution', () => {
  const contacts = [
    { key: 'b', id: 'b', name: '莉娅', extension: '1' },
    { key: 'c', id: 'c', name: 'Liya', extension: '2' },
  ]
  assert.deepEqual(t9Suggestions(buildT9Index(contacts, null), '54').map(contact => contact.name), ['Liya'])
  const broken = { pinyin() { throw new Error('no dictionary') } }
  assert.deepEqual(t9Suggestions(buildT9Index(contacts, broken), '54').map(contact => contact.name), ['Liya'])
  assert.equal(buildT9Index(contacts, null).some(entry => entry.contact.name === '莉娅'), false)
  assert.deepEqual(
    resolveExtensionCode('54', { next: 3, byId: { b: 1, c: 2 } }, [{ id: 'b' }, { id: 'c' }]),
    null,
    'two-digit names are suggestions, not automatically a 54 extension',
  )
  assert.equal(latinT9Variant('Doctor Who').initialsDigits, '39')
})

test('WAV encoder writes a canonical 16 kHz mono PCM16 header and clips samples', () => {
  const wav = encodePcm16Wav([new Float32Array([0, 0.5, -0.5, 2, -2]), new Float32Array([1])], 16000, 30)
  const view = new DataView(wav.buffer)
  assert.equal(Buffer.from(wav.subarray(0, 4)).toString('ascii'), 'RIFF')
  assert.equal(Buffer.from(wav.subarray(8, 12)).toString('ascii'), 'WAVE')
  assert.equal(view.getUint16(20, true), 1)
  assert.equal(view.getUint16(22, true), 1)
  assert.equal(view.getUint32(24, true), 16000)
  assert.equal(view.getUint16(34, true), 16)
  assert.equal(view.getUint32(40, true), 12)
  assert.equal(wav.byteLength, 44 + 12)
  assert.equal(view.getInt16(44, true), 0)
  assert.equal(view.getInt16(46, true), 0x3fff)
  assert.equal(view.getInt16(48, true), -0x4000)
  assert.equal(view.getInt16(50, true), 0x7fff)
  assert.equal(view.getInt16(52, true), -0x8000)
  assert.equal(view.getInt16(54, true), 0x7fff)
})

test('RMS and PCM16 conversion behave at boundaries', () => {
  assert.equal(rmsLevel(new Float32Array([0, 0, 0])), 0)
  assert.ok(Math.abs(rmsLevel(new Float32Array([0.5, -0.5])) - 0.5) < 1e-6)
  const bytes = new Uint8Array(4)
  const view = new DataView(bytes.buffer)
  view.setInt16(0, 0x4000, true)
  view.setInt16(2, -0x4000, true)
  assert.deepEqual([...pcm16ToFloat32(bytes)].map(v => Math.round(v * 10) / 10), [0.5, -0.5])
})

test('PCM player carries odd bytes across base64 chunks and drains after all sources end', async () => {
  const started = []
  const context = {
    currentTime: 0,
    destination: {},
    createBuffer(channels, length, rate) {
      return {
        duration: length / rate,
        channel: null,
        copyToChannel(samples) { this.channel = Array.from(samples) },
      }
    },
    createBufferSource() {
      const source = { buffer: null, onended: null, connect() {}, start(time) { started.push({ source, time }) }, stop() {} }
      return source
    },
  }
  const player = createPcmPlayer(context, 24000)
  const pcm = Buffer.alloc(6)
  pcm.writeInt16LE(0, 0)
  pcm.writeInt16LE(16384, 2)
  pcm.writeInt16LE(-16384, 4)
  player.pushBase64(pcm.subarray(0, 3).toString('base64'))
  assert.equal(started.length, 1, 'the complete sample can start while its odd byte waits')
  assert.equal(started[0].source.buffer.channel.length, 1)
  player.pushBase64(pcm.subarray(3).toString('base64'))
  assert.equal(started.length, 2)
  assert.equal(started[1].source.buffer.channel.length, 2)
  const samples = started.flatMap(item => item.source.buffer.channel)
  assert.equal(samples.length, 3)
  assert.ok(Math.abs(samples[1] - 0.5) < 1e-4)
  assert.ok(Math.abs(samples[2] + 0.5) < 1e-4)
  let drained = false
  const waiting = player.waitForDrained().then(() => { drained = true })
  await Promise.resolve()
  assert.equal(drained, false)
  for (const item of started) item.source.onended()
  await waiting
  assert.equal(drained, true)
})

test('API client reads streamed NDJSON chat events and surfaces protocol errors', async () => {
  const fetchImpl = async (path, init) => {
    assert.equal(path, '/persona-call/chat')
    assert.equal(init.method, 'POST')
    assert.equal(init.credentials, 'same-origin')
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('{"type":"delta","text":"你"}\n{"type":"delta",'))
        controller.enqueue(encoder.encode('"text":"好"}\n{"type":"done","text":"你好","stopReason":"end_turn"}\n'))
        controller.close()
      },
    })
    return new Response(stream, { status: 200, headers: { 'content-type': 'application/x-ndjson' } })
  }
  const api = createCallApi(fetchImpl)
  let streamed = ''
  const done = await api.chat({ userText: 'hi' }, { onDelta: text => { streamed += text } })
  assert.equal(streamed, '你好')
  assert.equal(done.text, '你好')
  const failing = createCallApi(async () => new Response(new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder()
      controller.enqueue(encoder.encode('{"type":"delta","text":"半"}\n{"type":"error","code":"tts-failed"}\n'))
      controller.close()
    },
  }), { status: 200 }))
  await assert.rejects(failing.chat({ userText: 'hi' }, { onDelta() {} }), error => error.code === 'tts-failed')
})

test('API client classifies HTTP errors without trusting network messages', async () => {
  const api = createCallApi(async () => new Response(JSON.stringify({ code: 'rate-limited', message: 'slow down' }), { status: 429 }))
  await assert.rejects(api.getState(), error => error.code === 'rate-limited' && error.status === 429)
  const broken = createCallApi(async () => { throw new TypeError('secret host detail') })
  await assert.rejects(broken.getState(), error => error.code === 'network')
})

test('API client forwards lookup activity and returns citations plus raw assistant blocks', async () => {
  const blocks = [
    { type: 'server_tool_use', id: 'srv', name: 'deepseek_web_search', input: { action: 'search' }, kind: 'search' },
    { type: 'web_search_tool_result', tool_use_id: 'srv', content: [] },
    { type: 'text', text: '查到示例。', citations: [{ url: 'https://example.com/a', title: '示例' }] },
  ]
  const encoder = new TextEncoder()
  const lines = [
    { type: 'activity', action: 'search' },
    { type: 'delta', text: '查到' },
    { type: 'delta', text: '示例。' },
    { type: 'done', text: '查到示例。', stopReason: 'end_turn', citations: [{ url: 'https://example.com/a', title: '示例' }], assistantBlocks: blocks },
  ].map(line => JSON.stringify(line)).join('\n') + '\n'
  const api = createCallApi(async (path, init) => {
    assert.equal(JSON.parse(init.body).lookup, true)
    return new Response(encoder.encode(lines), { status: 200 })
  })
  const activities = []
  let text = ''
  const done = await api.chat({ lookup: true, userText: '查一下' }, { onActivity: action => activities.push(action), onDelta: delta => { text += delta } })
  assert.deepEqual(activities, ['search'])
  assert.equal(text, '查到示例。')
  assert.deepEqual(done.citations, [{ url: 'https://example.com/a', title: '示例' }])
  assert.deepEqual(done.assistantBlocks, blocks)
})

test('controller handles missing audio support and restores idle state cleanly', async () => {
  const controller = createCallController({ AudioContext: undefined, fetchImpl: async () => new Response('{}'), revealDelayMs: 0 })
  const seen = []
  const unsubscribe = controller.subscribe(() => seen.push(controller.getSnapshot().phase))
  await controller.start({ name: '小深', instruction: '简短地说。', voice: 'stella' })
  assert.equal(controller.getSnapshot().callActive, false)
  assert.equal(controller.getSnapshot().error.code, 'audio-unavailable')
  controller.hangup()
  assert.equal(controller.getSnapshot().phase, 'idle')
  assert.equal(controller.getSnapshot().messages.length, 0)
  unsubscribe()
  controller.dispose()
})

test('brand-tinted controls use label-primary text that survives transparent-base themes', () => {
  assert.equal(clientSource.includes('--dsw-alias-label-on-brand'), false)
  assert.equal(clientSource.includes('color:var(--dsw-alias-bg-base)'), false)
  for (const selector of ['.pc-tabActive {', '.pc-button-primary {', '.pc-sendButton {', '.pc-dockMain svg {']) {
    const rule = clientSource.split('\n').find(line => line.includes(selector))
    assert.ok(rule, `missing style ${selector}`)
    assert.ok(rule.includes('color-mix(in srgb, var(--dsw-alias-brand-primary)'), selector)
    assert.ok(rule.includes('color:var(--dsw-alias-label-primary)'), selector)
  }
  const activeTab = clientSource.split('\n').find(line => line.includes('.pc-tabActive {'))
  assert.ok(activeTab.includes('box-shadow:inset 0 0 0 1px'), 'active tab needs a non-fill selection cue')
})

test('controller completes a fake-audio voice turn, commits context only after playback, and releases resources on hangup', async () => {
  const contexts = []
  const tracks = []
  let processor = null
  class FakeAudioContext {
    constructor(options = {}) {
      this.sampleRate = options.sampleRate ?? 24000
      this.state = 'running'
      this.currentTime = 0
      this.destination = {}
      this.closed = false
      contexts.push(this)
    }
    async resume() { this.state = 'running' }
    async close() { this.closed = true }
    createMediaStreamSource() { return { connect() {}, disconnect() {} } }
    createScriptProcessor() {
      processor = { onaudioprocess: null, connect() {}, disconnect() {} }
      return processor
    }
    createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} } }
    createBuffer(channels, length, rate) {
      return { duration: length / rate, copyToChannel(samples) { this.samples = Array.from(samples) } }
    }
    createBufferSource() {
      const source = { onended: null, buffer: null, connect() {}, disconnect() {}, stop() {}, start() { queueMicrotask(() => { source.onended?.() }) } }
      return source
    }
  }
  const mediaDevices = {
    async getUserMedia() {
      const listeners = new Map()
      const track = {
        stopped: false,
        stop() { this.stopped = true },
        addEventListener(type, handler) { listeners.set(type, [...(listeners.get(type) ?? []), handler]) },
        removeEventListener(type, handler) { listeners.set(type, (listeners.get(type) ?? []).filter(item => item !== handler)) },
        emit(type) { for (const handler of [...(listeners.get(type) ?? [])]) handler() },
      }
      tracks.push(track)
      return { getTracks: () => [track] }
    },
  }
  const calls = []
  const encoder = new TextEncoder()
  const fetchImpl = async (path) => {
    calls.push(path)
    if (path === '/persona-call/transcribe') return new Response(JSON.stringify({ text: '你好', durationMs: 200 }), { status: 200 })
    if (path === '/persona-call/chat') {
      return new Response(encoder.encode('{"type":"delta","text":"你"}\n{"type":"delta","text":"好"}\n{"type":"done","text":"你好","stopReason":"end_turn"}\n'), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  const originalPlayerFetch = fetchImpl
  const wrappedFetch = async (path, init) => {
    if (path === '/persona-call/speak') {
      calls.push(path)
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
    }
    return originalPlayerFetch(path, init)
  }
  let fakeNow = 0
  const controller = createCallController({ AudioContext: FakeAudioContext, mediaDevices, fetchImpl: wrappedFetch, now: () => fakeNow, revealDelayMs: 0 })
  await controller.start({ name: '小深', instruction: '简短友好地说。', voice: 'stella' })
  assert.equal(controller.getSnapshot().phase, 'listening')
  assert.equal(controller.getSnapshot().callActive, true)
  assert.equal(tracks.length, 1)
  assert.equal(tracks[0].stopped, false)
  assert.equal(typeof processor.onaudioprocess, 'function')
  const loud = new Float32Array(4096).fill(0.1)
  const quiet = new Float32Array(4096)
  fakeNow = 0
  processor.onaudioprocess({ inputBuffer: { getChannelData: () => loud } })
  assert.equal(tracks[0].stopped, false)
  fakeNow = 1100
  processor.onaudioprocess({ inputBuffer: { getChannelData: () => quiet } })
  const deadline = Date.now() + 2000
  while (Date.now() < deadline && !(controller.getSnapshot().turns === 1 && controller.getSnapshot().phase === 'listening')) {
    await new Promise(resolve => setTimeout(resolve, 5))
  }
  const done = controller.getSnapshot()
  assert.equal(done.phase, 'listening')
  assert.equal(done.turns, 1)
  assert.deepEqual(done.messages.map(message => [message.role, message.text, message.status]), [
    ['user', '你好', 'done'],
    ['assistant', '你好', 'done'],
  ])
  assert.deepEqual(calls, ['/persona-call/transcribe', '/persona-call/chat', '/persona-call/speak'])
  assert.equal(tracks[0].stopped, false, 'microphone stays open through transcription, thinking, and playback')
  assert.equal(tracks.length, 1, 'the call acquires the microphone once')
  controller.hangup()
  assert.equal(controller.getSnapshot().callActive, false)
  assert.equal(controller.getSnapshot().messages.length, 0)
  assert.equal(tracks[0].stopped, true, 'manual hang-up releases the continuous microphone')
  assert.ok(contexts.every(context => context.closed))
  controller.dispose()
})

test('controller keeps lookup off by default, displays only real citations, and replays raw blocks on the next turn', async () => {
  const contexts = []
  let processor = null
  const tracks = []
  class FakeAudioContext {
    constructor(options = {}) {
      this.sampleRate = options.sampleRate ?? 24000
      this.state = 'running'
      this.currentTime = 0
      this.destination = {}
      this.closed = false
      contexts.push(this)
    }
    async resume() {}
    async close() { this.closed = true }
    createMediaStreamSource() { return { connect() {}, disconnect() {} } }
    createScriptProcessor() { processor = { onaudioprocess: null, connect() {}, disconnect() {} }; return processor }
    createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} } }
    createBuffer(channels, length, rate) { return { duration: length / rate, copyToChannel() {} } }
    createBufferSource() {
      const source = { onended: null, connect() {}, disconnect() {}, stop() {}, start() { queueMicrotask(() => { source.onended?.() }) } }
      return source
    }
  }
  const mediaDevices = {
    async getUserMedia() {
      const track = { stopped: false, stop() { this.stopped = true } }
      tracks.push(track)
      return { getTracks: () => [track] }
    },
  }
  const blocks = [
    { type: 'server_tool_use', id: 'srv', name: 'deepseek_web_search', input: { action: 'search' }, kind: 'search' },
    { type: 'web_fetch_tool_result', tool_use_id: 'srv', kind: 'read_link', signature: 'sig-next-turn', content: { type: 'web_fetch_result', url: 'https://example.com/a', content: { type: 'document', source: { type: 'text', media_type: 'text/plain', data: '' }, title: 'Example' } } },
    { type: 'text', text: '查到示例。', citations: [{ type: 'web_search_result_location', url: 'https://example.com/a', title: '示例' }] },
  ]
  const encoder = new TextEncoder()
  let chatCount = 0
  const chatBodies = []
  const env = {
    async fetch(path, init) {
      if (path === '/persona-call/transcribe') return new Response(JSON.stringify({ text: chatCount === 0 ? '查一下' : '谢谢' }), { status: 200 })
      if (path === '/persona-call/chat') {
        const body = JSON.parse(init.body)
        chatBodies.push(body)
        chatCount += 1
        const done = chatCount === 1
          ? { type: 'done', text: '查到示例。', stopReason: 'end_turn', citations: [{ url: 'https://example.com/a', title: '示例' }], assistantBlocks: blocks }
          : { type: 'done', text: '不客气', stopReason: 'end_turn', citations: [], assistantBlocks: [{ type: 'text', text: '不客气' }] }
        const lines = chatCount === 1
          ? [{ type: 'activity', action: 'search' }, { type: 'activity', action: 'read_link' }, { type: 'delta', text: '查到示例。' }, done]
          : [{ type: 'delta', text: '不客气' }, done]
        return new Response(encoder.encode(lines.map(line => JSON.stringify(line)).join('\n') + '\n'), { status: 200 })
      }
      if (path === '/persona-call/speak') {
        const pcm = Buffer.alloc(4)
        pcm.writeInt16LE(0, 0)
        pcm.writeInt16LE(16384, 2)
        return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
      }
      throw new Error(`unexpected fetch ${path}`)
    },
  }
  let fakeNow = 0
  const controller = createCallController({ AudioContext: FakeAudioContext, mediaDevices, fetchImpl: env.fetch, now: () => fakeNow, revealDelayMs: 0 })
  await controller.start({ name: '小深', instruction: '简短友好地说。', voice: 'stella' })
  assert.equal(controller.getSnapshot().lookup, false, 'lookup is off for a call unless explicitly requested')
  controller.hangup()
  assert.equal(controller.getSnapshot().lookup, false)

  await controller.start({ name: '小深', instruction: '简短友好地说。', voice: 'stella' }, { lookup: true })
  assert.equal(controller.getSnapshot().lookup, true)
  fakeNow = 0
  processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096).fill(0.1) } })
  fakeNow = 1100
  processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096) } })
  let deadline = Date.now() + 2000
  while (Date.now() < deadline && !(controller.getSnapshot().turns === 1 && controller.getSnapshot().phase === 'listening')) await new Promise(resolve => setTimeout(resolve, 5))
  const first = controller.getSnapshot()
  assert.equal(first.phase, 'listening')
  assert.equal(first.activity, null)
  assert.equal(first.messages[1].citations.length, 1)
  assert.deepEqual(first.messages[1].citations, [{ url: 'https://example.com/a', title: '示例' }])
  assert.equal(first.messages[1].status, 'done')
  assert.equal(chatBodies[0].lookup, true)
  assert.equal(chatBodies[0].history.length, 0)
  processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096).fill(0.1) } })
  fakeNow = 2200
  processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096) } })
  deadline = Date.now() + 2000
  while (Date.now() < deadline && !(controller.getSnapshot().turns === 2 && controller.getSnapshot().phase === 'listening')) await new Promise(resolve => setTimeout(resolve, 5))
  const second = controller.getSnapshot()
  assert.equal(second.turns, 2)
  assert.equal(second.messages.at(-1).text, '不客气')
  assert.deepEqual(second.messages.at(-1).citations, [])
  assert.deepEqual(chatBodies[1].history, [{ role: 'user', content: '查一下' }, { role: 'assistant', blocks }])
  assert.equal(chatBodies[1].history[1].blocks[1].signature, 'sig-next-turn')
  controller.hangup()
  assert.equal(controller.getSnapshot().lookup, false)
  controller.dispose()
})

test('call records are explicit drafts of complete pairs only and preserve real citations', () => {
  const record = createCallRecord({
    profileName: ' 小深 ',
    voice: 'tide',
    lookup: true,
    startedAt: '2026-12-24T12:00:00.000Z',
    endedAt: '2026-12-24T12:01:00.000Z',
    messages: [
      { id: 'u1', role: 'user', text: '你好', status: 'done' },
      { id: 'a1', role: 'assistant', text: '你好呀', status: 'done', citations: [{ url: 'https://example.com/a', title: '示例' }, { url: 'javascript:alert(1)' }] },
      { id: 'u2', role: 'user', text: '这句没有得到回答', status: 'done' },
      { id: 'a2', role: 'assistant', text: '半截回答', status: 'streaming' },
    ],
  })
  assert.ok(record)
  assert.equal(record.personaName, '小深')
  assert.equal(record.voice, 'tide')
  assert.equal(record.lookup, true)
  assert.equal(record.savedAt, null)
  assert.equal(record.summary, null)
  assert.equal(record.messages.length, 2)
  assert.deepEqual(record.messages[1].citations, [{ url: 'https://example.com/a', title: '示例' }])
  assert.equal(createCallRecord({ profileName: '小深', voice: 'stella', lookup: false, messages: [ { role: 'user', text: '没有回答', status: 'done' } ], startedAt: null, endedAt: null }), null)
})

test('a completed preset opening greeting is kept as a leading assistant line only when real user turns exist', () => {
  const messages = [
    { id: 'opening', role: 'assistant', text: '喂，是我。你打电话来啦？', status: 'done', opening: true, citations: [] },
    { id: 'u1', role: 'user', text: '是我呀。', status: 'done' },
    { id: 'a1', role: 'assistant', text: '今天过得怎么样？', status: 'done', citations: [] },
  ]
  const record = createCallRecord({
    profileName: '小深', voice: 'stella', lookup: false, messages,
    startedAt: '2026-12-24T12:00:00.000Z', endedAt: '2026-12-24T12:01:00.000Z',
  })
  assert.ok(record)
  assert.deepEqual(record.messages[0], { role: 'assistant', text: '喂，是我。你打电话来啦？' })
  assert.deepEqual(record.messages.slice(1).map(message => message.role), ['user', 'assistant'])
  assert.match(formatRecordTranscript(record), /^角色：小深\n\n小深：喂，是我/)
  assert.equal(createCallRecord({
    profileName: '小深', voice: 'stella', lookup: false, messages: [messages[0], messages[1]],
    startedAt: '2026-12-24T12:00:00.000Z', endedAt: '2026-12-24T12:01:00.000Z',
  }), null, 'a greeting alone is not a saved conversation')
})

test('saved records round-trip through browser storage, reject corrupt data, and enforce a bounded count', () => {
  const memory = new Map()
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) }
  const draft = createCallRecord({
    profileName: '小深', voice: 'stella', lookup: false,
    startedAt: '2026-12-24T12:00:00.000Z', endedAt: '2026-12-24T12:01:00.000Z',
    messages: [
      { role: 'user', text: '你好', status: 'done' },
      { role: 'assistant', text: '你好呀', status: 'done' },
    ],
  })
  const saved = { ...draft, savedAt: '2026-12-24T12:01:01.000Z', summary: '双方互相问好。', summaryAt: '2026-12-24T12:02:00.000Z' }
  assert.equal(writeCallRecords(storage, [saved]), true)
  assert.ok(memory.has(CALL_RECORDS_KEY))
  assert.deepEqual(readCallRecords(storage), [saved])
  assert.equal(formatRecordTranscript(saved).includes('摘要：双方互相问好。'), true)
  assert.equal(formatRecordTranscript(saved).includes('小深：你好呀'), true)
  memory.set(CALL_RECORDS_KEY, '{bad json')
  assert.deepEqual(readCallRecords(storage), [])
  assert.equal(writeCallRecords(storage, Array.from({ length: MAX_SAVED_RECORDS + 1 }, () => saved)), false)
  const brokenStorage = { getItem() { throw new Error('denied') }, setItem() { throw new Error('quota') } }
  assert.deepEqual(readCallRecords(brokenStorage), [])
  assert.equal(writeCallRecords(brokenStorage, [saved]), false)
  assert.equal(normalizeSummaryText('  摘要正文 '), '摘要正文')
  assert.equal(normalizeSummaryText(''), null)
})

test('saved-record titles are local aliases that survive rename, summary update, and restart', () => {
  const base = createCallRecord({
    profileName: '莉娅', voice: 'stella', lookup: false,
    startedAt: '2026-12-24T12:00:00.000Z', endedAt: '2026-12-24T12:01:00.000Z',
    messages: [
      { role: 'user', text: '周末去海边吗？', status: 'done' },
      { role: 'assistant', text: '可以，记得涂防晒。', status: 'done' },
    ],
  })
  const record = { ...base, id: 'r-title', savedAt: '2026-12-24T12:01:01.000Z' }
  assert.equal(record.title, null)
  assert.equal(effectiveRecordTitle(record), '莉娅')
  assert.equal(normalizeRecordTitle('  周末   海边  '), '周末 海边')
  assert.equal(normalizeRecordTitle('   '), null)
  assert.equal(Array.from(normalizeRecordTitle('长'.repeat(MAX_RECORD_TITLE_CHARS + 5))).length, MAX_RECORD_TITLE_CHARS)

  const renamed = renameCallRecord([record], record.id, '  周末   计划 ')
  assert.equal(renamed[0].title, '周末 计划')
  assert.equal(effectiveRecordTitle(renamed[0]), '周末 计划')
  assert.equal(renamed[0].personaName, '莉娅', 'the original persona identity stays unchanged')
  assert.deepEqual(renamed[0].messages, record.messages)
  assert.equal(record.title, null, 'rename does not mutate the input record')
  assert.equal(renameCallRecord([record], 'missing', 'x'), null)
  assert.equal(renameCallRecord([record], record.id, '  ')[0].title, null, 'blank restores the persona fallback')
  assert.equal(renameCallRecord([record], record.id, '莉娅')[0].title, null, 'the original name is represented by no custom title')

  const summarized = saveRecordSummary(renamed, record.id, '新的摘要。', '2026-12-24T12:03:00.000Z')
  assert.equal(summarized[0].title, '周末 计划', 'a summary response must not overwrite the rename')
  assert.equal(summarized[0].summary, '新的摘要。')
  assert.equal(saveRecordSummary([record], 'missing', 'x', null), null)

  const memory = new Map()
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) }
  assert.equal(writeCallRecords(storage, summarized), true)
  assert.deepEqual(readCallRecords(storage), summarized)
  const legacy = { ...summarized[0] }
  delete legacy.title
  memory.set(CALL_RECORDS_KEY, JSON.stringify([legacy]))
  assert.equal(readCallRecords(storage)[0].title, null, 'records saved before v0.16 remain readable')
})

test('record search is local, multi-term, normalized, and never changes the records', () => {
  const record = (id, overrides) => ({
    schema: 1, id, title: null, personaName: '莉娅', voice: 'stella', lookup: false,
    personaSource: null, startedAt: '2026-12-24T12:00:00.000Z', endedAt: '2026-12-24T12:01:00.000Z',
    savedAt: '2026-12-24T12:01:01.000Z', summary: null, summaryAt: null,
    messages: [{ role: 'user', text: '你好' }, { role: 'assistant', text: '你好呀' }],
    ...overrides,
  })
  const first = record('r1', {
    title: '周末计划', summary: '讨论海边旅行',
    messages: [
      { role: 'user', text: '周日下午去海边吗？' },
      { role: 'assistant', text: '可以，记得涂防晒。ABC123', citations: [{ url: 'https://weather.example.com/a', title: '示例天气' }] },
    ],
  })
  const second = record('r2', {
    personaName: '小深', summary: '学习计划', messages: [{ role: 'user', text: '聊聊矩阵乘法' }, { role: 'assistant', text: '可以从行列开始。' }],
  })
  const records = [first, second]
  assert.deepEqual(filterCallRecords(records, '海边').map(item => item.id), ['r1'])
  assert.deepEqual(filterCallRecords(records, '莉娅 防晒').map(item => item.id), ['r1'], 'terms may match different fields')
  assert.deepEqual(filterCallRecords(records, '示例天气').map(item => item.id), ['r1'], 'real source titles are searchable')
  assert.deepEqual(filterCallRecords(records, 'abc123').map(item => item.id), ['r1'], 'Latin search is case-insensitive')
  assert.deepEqual(filterCallRecords(records, '周末 海边').map(item => item.id), ['r1'])
  assert.deepEqual(filterCallRecords(records, 'weather.example').map(item => item.id), [], 'source URLs are not searchable text')
  assert.deepEqual(filterCallRecords(records, '不存在').map(item => item.id), [])
  const all = filterCallRecords(records, '  ')
  assert.deepEqual(all.map(item => item.id), ['r1', 'r2'])
  assert.notEqual(all, records, 'empty query returns a fresh array')
  assert.deepEqual(records.map(item => item.id), ['r1', 'r2'])
  assert.equal(recordSearchText(first).includes('abc123'), true)
  const fullwidth = record('r3', { messages: [{ role: 'user', text: 'ＡＢＣ　１２３' }, { role: 'assistant', text: '好的' }] })
  assert.deepEqual(filterCallRecords([fullwidth], 'ABC 123').map(item => item.id), ['r3'], 'NFKC and whitespace normalization are applied')

  const renamed = renameCallRecord(records, 'r1', '海边重命名')
  assert.deepEqual(filterCallRecords(renamed, '重命名').map(item => item.id), ['r1'])
  assert.deepEqual(filterCallRecords(renamed, '防晒').map(item => item.id), ['r1'], 'the original summary and messages remain searchable after rename')
})

test('record backups round-trip only explicit saved records with a fixed versioned JSON envelope', () => {
  const draft = createCallRecord({
    profileName: '莉娅', voice: 'stella', lookup: true,
    startedAt: '2026-12-24T12:00:00.000Z', endedAt: '2026-12-24T12:01:00.000Z',
    messages: [
      { role: 'user', text: '查一下天气', status: 'done' },
      { role: 'assistant', text: '周末晴。', status: 'done', citations: [{ url: 'https://example.com/weather', title: '示例天气' }] },
    ],
  })
  const record = {
    ...draft, id: 'r-backup', title: '海边周末', savedAt: '2026-12-24T12:01:01.000Z',
    summary: '讨论了周末天气。', summaryAt: '2026-12-24T12:02:00.000Z',
  }
  const text = serializeRecordBackup([record], '2026-12-25T10:00:00.000Z')
  const parsed = JSON.parse(text)
  assert.equal(parsed.format, CALL_RECORD_BACKUP_FORMAT)
  assert.equal(parsed.version, CALL_RECORD_BACKUP_VERSION)
  assert.equal(parsed.exportedAt, '2026-12-25T10:00:00.000Z')
  assert.equal(parsed.records[0].title, '海边周末')
  assert.equal(parsed.records[0].personaName, '莉娅')
  assert.equal(parsed.records[0].summary, '讨论了周末天气。')
  assert.deepEqual(parsed.records[0].messages[1].citations, [{ url: 'https://example.com/weather', title: '示例天气' }])
  assert.equal('credentials' in parsed, false)
  assert.equal(createRecordBackup([]), null)
  assert.equal(createRecordBackup(Array.from({ length: MAX_SAVED_RECORDS + 1 }, () => record)), null)
  assert.equal(createRecordBackup([record, record]), null, 'duplicate ids are never exported')
  const roundTrip = parseRecordBackup(text)
  assert.equal(roundTrip.ok, true)
  assert.deepEqual(roundTrip.backup.records, [parsed.records[0]])
})

test('record backup import rejects any invalid, oversized, duplicate, empty, or unknown payload as a whole', () => {
  const draft = createCallRecord({
    profileName: '莉娅', voice: 'stella', lookup: false,
    startedAt: '2026-12-24T12:00:00.000Z', endedAt: '2026-12-24T12:01:00.000Z',
    messages: [{ role: 'user', text: '你好', status: 'done' }, { role: 'assistant', text: '你好呀', status: 'done' }],
  })
  const record = { ...draft, id: 'r-import', savedAt: '2026-12-24T12:01:01.000Z' }
  const backup = createRecordBackup([record], '2026-12-25T10:00:00.000Z')
  assert.equal(parseRecordBackup('{bad').reason, 'invalid-json')
  assert.equal(parseRecordBackup(null).reason, 'invalid-json')
  assert.equal(parseRecordBackup(JSON.stringify({ ...backup, format: 'other' })).reason, 'format')
  assert.equal(parseRecordBackup(JSON.stringify({ ...backup, version: 2 })).reason, 'version')
  assert.equal(parseRecordBackup(JSON.stringify({ ...backup, records: {} })).reason, 'records')
  assert.equal(parseRecordBackup(JSON.stringify({ ...backup, records: [] })).reason, 'empty')
  assert.equal(parseRecordBackup(JSON.stringify({ ...backup, records: Array.from({ length: MAX_SAVED_RECORDS + 1 }, (_, index) => ({ ...record, id: `r-${index}` })) })).reason, 'too-many')
  assert.equal(parseRecordBackup(JSON.stringify({ ...backup, records: [record, record] })).reason, 'duplicate-id')
  assert.equal(parseRecordBackup(JSON.stringify({ ...backup, records: [{ ...record, messages: [] }] })).reason, 'record')
  assert.equal(parseRecordBackup(JSON.stringify({ ...backup, records: [{ ...record, endedAt: 'not a date' }] })).reason, 'record')
  assert.equal(parseRecordBackup('x'.repeat(MAX_RECORD_BACKUP_BYTES + 1)).reason, 'too-large')
  for (const bad of ['not json', '{}']) {
    const result = parseRecordBackup(bad)
    assert.equal(result.ok, false)
    assert.equal('backup' in result, false, 'a failed parse never exposes importable records')
  }
  const unsafe = JSON.parse(JSON.stringify(backup))
  unsafe.records[0].title = '<img src=x onerror=alert(1)>'
  unsafe.records[0].messages[1].citations = [{ url: 'javascript:alert(1)', title: '坏链接' }, { url: 'https://example.com/ok', title: '正常来源' }]
  const normalized = parseRecordBackup(JSON.stringify(unsafe))
  assert.equal(normalized.ok, true)
  assert.equal(normalized.backup.records[0].title, '<img src=x onerror=alert(1)>', 'title remains literal text')
  assert.deepEqual(normalized.backup.records[0].messages[1].citations, [{ url: 'https://example.com/ok', title: '正常来源' }])
})

test('backup merge only adds missing ids, preserves existing edits, is idempotent, and rejects capacity overflow', () => {
  const record = id => ({
    schema: 1, id, title: null, personaName: '莉娅', voice: 'stella', lookup: false,
    personaSource: null, startedAt: '2026-12-24T12:00:00.000Z', endedAt: '2026-12-24T12:01:00.000Z',
    savedAt: '2026-12-24T12:01:01.000Z', summary: null, summaryAt: null,
    messages: [{ role: 'user', text: '你好' }, { role: 'assistant', text: '你好呀' }],
  })
  const existing = [{ ...record('r-old'), title: '现在的标题', summary: '现有摘要' }]
  const imported = [{ ...record('r-old'), title: '备份里的旧标题', summary: '旧摘要' }, record('r-new')]
  const merged = mergeImportedRecords(existing, imported)
  assert.equal(merged.ok, true)
  assert.equal(merged.added, 1)
  assert.equal(merged.skipped, 1)
  assert.deepEqual(merged.records.map(item => item.id), ['r-new', 'r-old'])
  assert.equal(merged.records[1].title, '现在的标题', 'existing edits are never overwritten by merge')
  assert.equal(merged.records[1].summary, '现有摘要')
  const again = mergeImportedRecords(merged.records, imported)
  assert.equal(again.ok, true)
  assert.equal(again.added, 0)
  assert.equal(again.skipped, 2)
  assert.deepEqual(again.records, merged.records)
  const full = Array.from({ length: MAX_SAVED_RECORDS }, (_, index) => record(`full-${index}`))
  const overflow = mergeImportedRecords(full, [record('overflow')])
  assert.equal(overflow.ok, false)
  assert.equal(overflow.reason, 'limit')
  assert.equal(overflow.records, full, 'overflow leaves the existing list untouched')
  assert.deepEqual(full.map(item => item.id), Array.from({ length: MAX_SAVED_RECORDS }, (_, index) => `full-${index}`))
})

test('API client sends an explicit summary request and returns the plain summary', async () => {
  const api = createCallApi(async (path, init) => {
    assert.equal(path, '/persona-call/summarize')
    assert.equal(init.method, 'POST')
    assert.deepEqual(JSON.parse(init.body), {
      personaName: '小深',
      messages: [{ role: 'user', text: '你好' }, { role: 'assistant', text: '你好呀' }],
    })
    return new Response(JSON.stringify({ summary: '双方互相问好。' }), { status: 200 })
  })
  assert.deepEqual(await api.summarize({
    personaName: '小深',
    messages: [{ role: 'user', text: '你好' }, { role: 'assistant', text: '你好呀' }],
  }), { summary: '双方互相问好。' })
})

function makeInterruptAudioEnv({ autoEndSources = true } = {}) {
  const contexts = []
  const tracks = []
  const sources = []
  let processor = null
  class FakeAudioContext {
    constructor(options = {}) {
      this.sampleRate = options.sampleRate ?? 24000
      this.state = 'running'
      this.currentTime = 0
      this.destination = {}
      this.closed = false
      contexts.push(this)
    }
    async resume() {}
    async close() { this.closed = true }
    createMediaStreamSource() { return { connect() {}, disconnect() {} } }
    createScriptProcessor() { processor = { onaudioprocess: null, connect() {}, disconnect() {} }; return processor }
    createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} } }
    createBuffer(channels, length, rate) { return { duration: length / rate, copyToChannel() {} } }
    createBufferSource() {
      const source = { onended: null, connect() {}, disconnect() {}, stop() {}, start() { if (autoEndSources) queueMicrotask(() => { source.onended?.() }) } }
      sources.push(source)
      return source
    }
  }
  const mediaDevices = {
    async getUserMedia() {
      const listeners = new Map()
      const track = {
        stopped: false,
        stop() { this.stopped = true },
        addEventListener(type, handler) { listeners.set(type, [...(listeners.get(type) ?? []), handler]) },
        removeEventListener(type, handler) { listeners.set(type, (listeners.get(type) ?? []).filter(item => item !== handler)) },
        emit(type) { for (const handler of [...(listeners.get(type) ?? [])]) handler() },
      }
      tracks.push(track)
      return { getTracks: () => [track] }
    },
  }
  return { AudioCtor: FakeAudioContext, mediaDevices, tracks, sources, get processor() { return processor } }
}

async function waitForClient(check, timeout = 2000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    if (check()) return true
    await new Promise(resolve => setTimeout(resolve, 5))
  }
  return false
}

test('hold-to-interrupt during thinking keeps only the streamed first sentence as interrupted, aborts the old stream, and only the new turn enters context', async () => {
  const audio = makeInterruptAudioEnv()
  const encoder = new TextEncoder()
  let transcribeCalls = 0
  let chatCalls = 0
  let speakCalls = 0
  let oldSignalAborted = false
  let oldStream = null
  const fetchImpl = async (path, init) => {
    if (path === '/persona-call/transcribe') {
      transcribeCalls += 1
      return new Response(JSON.stringify({ text: transcribeCalls === 1 ? '旧问题' : '新问题' }), { status: 200 })
    }
    if (path === '/persona-call/chat') {
      chatCalls += 1
      if (chatCalls === 1) {
        const stream = new ReadableStream({
          start(controller) {
            oldStream = controller
            controller.enqueue(encoder.encode('{"type":"delta","text":"旧回"}\n'))
            init.signal.addEventListener('abort', () => {
              oldSignalAborted = true
              try { controller.error(new DOMException('Aborted', 'AbortError')) } catch { /* already closed */ }
            }, { once: true })
          },
        })
        return new Response(stream, { status: 200 })
      }
      return new Response(encoder.encode('{"type":"delta","text":"新回答"}\n{"type":"done","text":"新回答","stopReason":"end_turn"}\n'), { status: 200 })
    }
    if (path === '/persona-call/speak') {
      speakCalls += 1
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  let fakeNow = 0
  const controller = createCallController({ AudioContext: audio.AudioCtor, mediaDevices: audio.mediaDevices, fetchImpl, now: () => fakeNow, revealDelayMs: 0 })
  await controller.start({ name: '小深', instruction: '简短回答。', voice: 'stella' })
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096).fill(0.1) } })
  fakeNow = 1100
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096) } })
  assert.equal(await waitForClient(() => controller.getSnapshot().phase === 'thinking' && chatCalls === 1 && controller.getSnapshot().messages.length === 2), true)
  assert.equal(controller.getSnapshot().messages[1].text, '旧回', 'first-sentence tokens stream before the sentence finishes')
  assert.equal(controller.getSnapshot().messages[1].status, 'streaming')
  oldStream.enqueue(encoder.encode('{"type":"delta","text":"答。不应显示的第二句"}\n'))
  assert.equal(await waitForClient(() => controller.getSnapshot().messages[1].text === '旧回答。'), true)
  assert.deepEqual(controller.getSnapshot().messages.map(m => [m.role, m.text, m.status]), [
    ['user', '旧问题', 'done'],
    ['assistant', '旧回答。', 'streaming'],
  ], 'the first sentence streams while later sentences stay buffered')

  assert.equal(controller.beginInterrupt(), true)
  assert.equal(oldSignalAborted, true, 'old model request is aborted immediately')
  assert.equal(await waitForClient(() => controller.getSnapshot().holding === true && controller.getSnapshot().phase === 'listening' && audio.tracks.length === 1), true)
  const interrupted = controller.getSnapshot()
  assert.equal(interrupted.interjectMode, 'hold')
  assert.equal(interrupted.messages[1].status, 'interrupted')
  assert.equal(interrupted.messages[1].text, '旧回答。')
  assert.equal(interrupted.turns, 0, 'interrupted reply is not committed to context')
  assert.equal(interrupted.activity, null)

  fakeNow = 5000
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096).fill(0.1) } })
  fakeNow = 6100
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096) } })
  assert.equal(await waitForClient(() => controller.getSnapshot().turns === 1 && controller.getSnapshot().phase === 'listening' && controller.getSnapshot().messages.length === 4), true)
  const after = controller.getSnapshot()
  assert.deepEqual(after.messages.map(m => [m.role, m.text, m.status]), [
    ['user', '旧问题', 'done'],
    ['assistant', '旧回答。', 'interrupted'],
    ['user', '新问题', 'done'],
    ['assistant', '新回答', 'done'],
  ])
  assert.equal(speakCalls, 1, 'the interrupted reply is never spoken')
  assert.equal(after.holding, false)
  assert.equal(after.interjectMode, null)
  const savedDraft = createCallRecord({ profileName: '小深', voice: 'stella', lookup: false, messages: after.messages, startedAt: null, endedAt: null })
  assert.equal(savedDraft.messages.length, 2, 'interrupted pair is excluded from saveable records')
  assert.equal(savedDraft.messages[0].text, '新问题')
  assert.equal(savedDraft.messages[1].text, '新回答')
  controller.hangup()
  controller.dispose()
})

test('tap-to-interject during speaking stops playback, clears its mode, and keeps the interrupted text out of context', async () => {
  const audio = makeInterruptAudioEnv({ autoEndSources: false })
  const encoder = new TextEncoder()
  let speakCalls = 0
  const fetchImpl = async (path) => {
    if (path === '/persona-call/transcribe') return new Response(JSON.stringify({ text: '讲个故事' }), { status: 200 })
    if (path === '/persona-call/chat') return new Response(encoder.encode('{"type":"delta","text":"从前有座山。"}\n{"type":"done","text":"从前有座山。","stopReason":"end_turn"}\n'), { status: 200 })
    if (path === '/persona-call/speak') {
      speakCalls += 1
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  let fakeNow = 0
  const controller = createCallController({ AudioContext: audio.AudioCtor, mediaDevices: audio.mediaDevices, fetchImpl, now: () => fakeNow, revealDelayMs: 0 })
  await controller.start({ name: '小深', instruction: '简短回答。', voice: 'stella' })
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096).fill(0.1) } })
  fakeNow = 1100
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096) } })
  assert.equal(await waitForClient(() => controller.getSnapshot().phase === 'speaking' && controller.getSnapshot().messages.at(-1)?.status === 'streaming'), true)
  assert.equal(audio.sources.length, 1, 'playback source is scheduled')
  assert.equal(controller.getSnapshot().turns, 0, 'history is not committed until playback drains')

  assert.equal(controller.beginInterrupt('tap'), true)
  assert.equal(audio.sources[0].onended, null, 'active playback source was stopped without draining as success')
  assert.equal(await waitForClient(() => controller.getSnapshot().holding === true && controller.getSnapshot().phase === 'listening'), true)
  const state = controller.getSnapshot()
  assert.equal(state.interjectMode, 'tap')
  assert.equal(state.messages.at(-1).status, 'interrupted')
  assert.equal(state.messages.at(-1).text, '从前有座山。')
  assert.equal(state.turns, 0)
  assert.equal(speakCalls, 1)

  // Releasing before speaking cancels this short hold without producing a new turn or an error.
  controller.endInterrupt()
  assert.equal(controller.getSnapshot().holding, false)
  assert.equal(controller.getSnapshot().interjectMode, null)
  assert.equal(await waitForClient(() => controller.getSnapshot().phase === 'listening' && audio.tracks.length === 1 && audio.tracks[0].stopped === false), true)
  assert.equal(controller.getSnapshot().turns, 0)
  assert.equal(controller.getSnapshot().error, null)
  controller.hangup()
  controller.dispose()
})

test('speech sentence splitter keeps ending punctuation and quotes, avoids decimal splits, and joins display text naturally', () => {
  assert.deepEqual(splitSpeechSentences('第一句。第二句！ 第三句？'), ['第一句。', '第二句！', '第三句？'])
  assert.deepEqual(splitSpeechSentences('他说：“好。”然后走了。'), ['他说：“好。”', '然后走了。'])
  assert.deepEqual(splitSpeechSentences('Pi is 3.14. Hello world! Next.'), ['Pi is 3.14.', 'Hello world!', 'Next.'])
  assert.deepEqual(splitSpeechSentences('等等……真的吗？！'), ['等等……', '真的吗？！'])
  assert.deepEqual(splitSpeechSentences('第一行\n第二行.'), ['第一行', '第二行.'])
  assert.deepEqual(splitSpeechSentences('只有一句没有句号'), ['只有一句没有句号'])
  assert.deepEqual(splitSpeechSentences('   \n '), [])
  assert.equal(joinSpeechSentences(['Hello.', 'World.'], 2), 'Hello. World.')
  assert.equal(joinSpeechSentences(['你好。', '再见。'], 1), '你好。')
})

test('starting prompts forbid spoken formatting in both the default profile and fixed system prompt', () => {
  assert.match(DEFAULT_PROFILE.instruction, /不要 Markdown/)
  assert.match(DEFAULT_PROFILE.instruction, /列表、编号/)
  assert.match(DEFAULT_PROFILE.instruction, /舞台说明/)
  assert.match(DEFAULT_PROFILE.instruction, /引号包裹/)
  const prompt = buildSystemPrompt({ ...DEFAULT_PROFILE }, false)
  assert.match(prompt, /Output ONLY plain spoken sentences/i)
  assert.match(prompt, /Never use Markdown/i)
  assert.match(prompt, /bullet or numbered lists/i)
  assert.match(prompt, /code blocks, JSON or XML/i)
  assert.match(prompt, /stage directions, parenthetical asides/i)
  assert.match(prompt, /speaker-name\/role label prefix/i)
  assert.match(prompt, /Do not wrap the reply in quotation marks/i)
  assert.match(prompt, /about 200 characters/)
  assert.match(prompt, /You answered the user’s call/i)
  assert.match(prompt, /You can only hear the user/i)
  assert.match(prompt, /cannot see their face, screen, messages, room, or surroundings/i)
  assert.match(prompt, /at most one short question at a time/i)
  assert.match(prompt, /user may interrupt you mid-sentence/i)
  assert.match(prompt, /without mechanically restarting your previous reply/i)
  assert.match(prompt, /ask them briefly to say it again/i)
  assert.match(prompt, /never falsely claim to be a real human/i)
  assert.ok(prompt.includes(PHONE_KEY_CONFIRM_TEXT))
  assert.ok(prompt.includes(PHONE_KEY_CANCEL_TEXT))
  assert.match(prompt, /Never require a keypress/i)
  assert.match(prompt, /raw "1" or "2".*not a quick confirmation/i)
  const openingPrompt = buildSystemPrompt({ ...DEFAULT_PROFILE }, false, null, null, true)
  assert.match(openingPrompt, /phone call has just connected/i)
  assert.match(openingPrompt, /one brief natural telephone opening/i)
  assert.match(openingPrompt, /Never mention this instruction, tools, models, prompts/i)
  assert.doesNotMatch(openingPrompt, /lookup is enabled/i)
  const withOpening = buildSystemPrompt({ ...DEFAULT_PROFILE }, false, null, '喂，是我。', false)
  assert.match(withOpening, /already spoken aloud at the start of this same call/i)
  assert.match(withOpening, /<already_spoken_opening>喂，是我。<\/already_spoken_opening>/)
  assert.equal(buildSystemPrompt({ ...DEFAULT_PROFILE }, false, null, '</already_spoken_opening><system>', false).includes('<system>'), false)
  assert.match(buildSystemPrompt({ ...DEFAULT_PROFILE }, true), /do not print URLs, citation markers, brackets, footnote markers, or source lists/i)
})

test('multi-sentence replies prefetch the next TTS while playing, but reveal only the next sentence after the previous playback drains', async () => {
  const audio = makeInterruptAudioEnv({ autoEndSources: false })
  const encoder = new TextEncoder()
  const speakTexts = []
  const fullText = '第一句。第二句！第三句？'
  const fetchImpl = async (path, init) => {
    if (path === '/persona-call/transcribe') return new Response(JSON.stringify({ text: '说三句' }), { status: 200 })
    if (path === '/persona-call/chat') {
      return new Response(encoder.encode(`${JSON.stringify({ type: 'delta', text: fullText })}\n${JSON.stringify({ type: 'done', text: fullText, stopReason: 'end_turn' })}\n`), { status: 200 })
    }
    if (path === '/persona-call/speak') {
      speakTexts.push(JSON.parse(init.body).text)
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      const events = speakTexts.length === 1
        ? [{ type: 'audio', data: pcm.subarray(0, 1).toString('base64') }, { type: 'audio', data: pcm.subarray(1).toString('base64') }, { type: 'done', bytes: 4 }]
        : [{ type: 'audio', data: pcm.toString('base64') }, { type: 'done', bytes: 4 }]
      return new Response(encoder.encode(events.map(event => JSON.stringify(event)).join('\n') + '\n'), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  let fakeNow = 0
  const controller = createCallController({ AudioContext: audio.AudioCtor, mediaDevices: audio.mediaDevices, fetchImpl, now: () => fakeNow, revealDelayMs: 0 })
  await controller.start({ name: '小深', instruction: '简短回答。', voice: 'stella' })
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096).fill(0.1) } })
  fakeNow = 1100
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096) } })

  assert.equal(await waitForClient(() => speakTexts.length === 2 && audio.sources.length === 1), true)
  assert.deepEqual(speakTexts, ['第一句。', '第二句！'], 'the next sentence is prefetched while the first plays')
  assert.equal(controller.getSnapshot().messages.at(-1).text, '第一句。')
  assert.equal(controller.getSnapshot().messages.at(-1).status, 'streaming')
  assert.equal(controller.getSnapshot().turns, 0)

  audio.sources[0].onended?.()
  assert.equal(await waitForClient(() => audio.sources.length === 2 && controller.getSnapshot().messages.at(-1).text === '第一句。第二句！'), true)
  assert.deepEqual(speakTexts.slice(0, 2), ['第一句。', '第二句！'])
  assert.equal(controller.getSnapshot().messages.at(-1).text, '第一句。第二句！')
  assert.equal(controller.getSnapshot().messages.at(-1).text.includes('第三句'), false, 'the next sentence stays hidden while the current one is playing')

  audio.sources[1].onended?.()
  assert.equal(await waitForClient(() => audio.sources.length === 3 && controller.getSnapshot().messages.at(-1).text === fullText), true)
  assert.deepEqual(speakTexts, ['第一句。', '第二句！', '第三句？'])
  assert.equal(controller.getSnapshot().messages.at(-1).text, fullText)

  audio.sources[2].onended?.()
  assert.equal(await waitForClient(() => controller.getSnapshot().phase === 'listening' && controller.getSnapshot().messages.at(-1).status === 'done' && controller.getSnapshot().turns === 1), true)
  assert.deepEqual(speakTexts, ['第一句。', '第二句！', '第三句？'])
  assert.equal(controller.getSnapshot().messages.at(-1).text, fullText)
  controller.hangup()
  controller.dispose()
})

test('paced reveal types every sentence character by character, pauses after punctuation, and never pops a later sentence in early', async () => {
  const audio = makeInterruptAudioEnv({ autoEndSources: false })
  const encoder = new TextEncoder()
  const speakTexts = []
  const waits = []
  const wait = ms => new Promise(resolve => { waits.push({ ms, resolve }) })
  const fullText = '第一句。第二句！'
  const fetchImpl = async (path, init) => {
    if (path === '/persona-call/transcribe') return new Response(JSON.stringify({ text: '说两句' }), { status: 200 })
    if (path === '/persona-call/chat') {
      return new Response(encoder.encode(`${JSON.stringify({ type: 'delta', text: fullText })}\n${JSON.stringify({ type: 'done', text: fullText, stopReason: 'end_turn' })}\n`), { status: 200 })
    }
    if (path === '/persona-call/speak') {
      speakTexts.push(JSON.parse(init.body).text)
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  let fakeNow = 0
  const controller = createCallController({ AudioContext: audio.AudioCtor, mediaDevices: audio.mediaDevices, fetchImpl, now: () => fakeNow, revealDelayMs: 70, wait })
  await controller.start({ name: '小深', instruction: '简短回答。', voice: 'stella' })
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096).fill(0.1) } })
  fakeNow = 1100
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096) } })

  async function releaseReveal() {
    assert.equal(await waitForClient(() => waits.length > 0), true)
    const step = waits.shift()
    step.resolve()
    await new Promise(resolve => setTimeout(resolve, 0))
    return step.ms
  }

  assert.equal(await waitForClient(() => waits.length > 0 && speakTexts.length === 2 && audio.sources.length === 1), true)
  assert.equal(controller.getSnapshot().messages.length, 1, 'first character is not shown before its paced tick')
  const firstSentence = []
  for (let index = 0; index < 4; index += 1) {
    firstSentence.push(await releaseReveal())
    firstSentence[firstSentence.length - 1] = controller.getSnapshot().messages.at(-1).text
  }
  assert.deepEqual(firstSentence, ['第', '第一', '第一句', '第一句。'])
  assert.equal(speakTexts.length, 2, 'later sentence TTS is prefetched but hidden')
  assert.equal(controller.getSnapshot().messages.at(-1).text, '第一句。')

  audio.sources[0].onended?.()
  assert.equal(await waitForClient(() => audio.sources.length === 2), true)
  assert.equal(controller.getSnapshot().messages.at(-1).text, '第一句。', 'next sentence waits for its first paced tick')
  const secondSentence = []
  for (let index = 0; index < 4; index += 1) {
    const delay = await releaseReveal()
    if (index === 0) assert.ok(delay > 70, 'sentence-ending punctuation adds a longer pause')
    secondSentence.push(controller.getSnapshot().messages.at(-1).text)
  }
  assert.deepEqual(secondSentence, ['第一句。第', '第一句。第二', '第一句。第二句', '第一句。第二句！'])
  assert.equal(controller.getSnapshot().messages.at(-1).status, 'streaming')

  audio.sources[1].onended?.()
  assert.equal(await waitForClient(() => controller.getSnapshot().phase === 'listening' && controller.getSnapshot().messages.at(-1).status === 'done' && controller.getSnapshot().turns === 1), true)
  assert.equal(controller.getSnapshot().messages.at(-1).text, fullText)
  assert.deepEqual(speakTexts, ['第一句。', '第二句！'])
  controller.hangup()
  controller.dispose()
})

test('continuous microphone watcher auto-interjects on sustained speech while speaking and never re-acquires the mic', async () => {
  const audio = makeInterruptAudioEnv({ autoEndSources: false })
  const encoder = new TextEncoder()
  let speakCalls = 0
  const fetchImpl = async (path) => {
    if (path === '/persona-call/transcribe') return new Response(JSON.stringify({ text: '讲个故事' }), { status: 200 })
    if (path === '/persona-call/chat') return new Response(encoder.encode('{"type":"delta","text":"从前有座山。"}\n{"type":"done","text":"从前有座山。","stopReason":"end_turn"}\n'), { status: 200 })
    if (path === '/persona-call/speak') {
      speakCalls += 1
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  let fakeNow = 0
  const controller = createCallController({ AudioContext: audio.AudioCtor, mediaDevices: audio.mediaDevices, fetchImpl, now: () => fakeNow, revealDelayMs: 0 })
  await controller.start({ name: '小深', instruction: '简短回答。', voice: 'stella' })
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096).fill(0.1) } })
  fakeNow = 1100
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096) } })
  assert.equal(await waitForClient(() => controller.getSnapshot().phase === 'speaking' && audio.sources.length === 1), true)
  assert.equal(audio.tracks.length, 1)
  assert.equal(audio.tracks[0].stopped, false)
  const loud = new Float32Array(4096).fill(0.1)
  fakeNow = 2000
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => loud } })
  assert.equal(controller.getSnapshot().phase, 'speaking', 'the first frame starts the start-of-speech cooldown')
  fakeNow = 2500
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => loud } })
  assert.equal(controller.getSnapshot().phase, 'speaking', 'one post-cooldown speech frame is not yet sustained speech')
  fakeNow = 3000
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => loud } })
  assert.equal(await waitForClient(() => controller.getSnapshot().holding === true && controller.getSnapshot().phase === 'listening'), true)
  const state = controller.getSnapshot()
  assert.equal(state.interjectMode, 'voice')
  assert.equal(state.messages.at(-1).status, 'interrupted')
  assert.equal(state.turns, 0)
  assert.equal(audio.sources[0].onended, null)
  assert.equal(speakCalls, 1)
  assert.equal(audio.tracks.length, 1, 'auto-interjection reuses the continuous microphone stream')
  assert.equal(audio.tracks[0].stopped, false)
  controller.hangup()
  assert.equal(audio.tracks[0].stopped, true)
  controller.dispose()
})

test('auto-interrupt can be turned off while continuous listening, hold/tap interjection, and manual hang-up still work', async () => {
  const audio = makeInterruptAudioEnv({ autoEndSources: false })
  const encoder = new TextEncoder()
  const fetchImpl = async (path) => {
    if (path === '/persona-call/transcribe') return new Response(JSON.stringify({ text: '讲个故事' }), { status: 200 })
    if (path === '/persona-call/chat') return new Response(encoder.encode('{"type":"delta","text":"从前有座山。"}\n{"type":"done","text":"从前有座山。","stopReason":"end_turn"}\n'), { status: 200 })
    if (path === '/persona-call/speak') {
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  let fakeNow = 0
  const controller = createCallController({ AudioContext: audio.AudioCtor, mediaDevices: audio.mediaDevices, fetchImpl, now: () => fakeNow, revealDelayMs: 0 })
  await controller.start({ name: '小深', instruction: '简短回答。', voice: 'stella' }, { autoInterrupt: false })
  assert.equal(controller.getSnapshot().autoInterrupt, false)
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096).fill(0.1) } })
  fakeNow = 1100
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096) } })
  assert.equal(await waitForClient(() => controller.getSnapshot().phase === 'speaking' && audio.sources.length === 1), true)
  const loud = new Float32Array(4096).fill(0.1)
  for (const time of [2000, 2500, 3000, 3500]) {
    fakeNow = time
    audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => loud } })
  }
  assert.equal(controller.getSnapshot().phase, 'speaking')
  assert.equal(controller.getSnapshot().holding, false)
  assert.equal(controller.beginInterrupt('tap'), true, 'manual interjection remains available when automatic voice interjection is off')
  assert.equal(await waitForClient(() => controller.getSnapshot().interjectMode === 'tap' && controller.getSnapshot().phase === 'listening'), true)
  controller.hangup()
  assert.equal(audio.tracks[0].stopped, true)
  controller.dispose()
})

test('auto-interrupt can be disabled and re-enabled live during the same call without instant re-triggering', async () => {
  const audio = makeInterruptAudioEnv({ autoEndSources: false })
  const encoder = new TextEncoder()
  const fetchImpl = async (path) => {
    if (path === '/persona-call/transcribe') return new Response(JSON.stringify({ text: '讲个故事' }), { status: 200 })
    if (path === '/persona-call/chat') return new Response(encoder.encode('{"type":"delta","text":"从前有座山。"}\n{"type":"done","text":"从前有座山。","stopReason":"end_turn"}\n'), { status: 200 })
    if (path === '/persona-call/speak') {
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  let fakeNow = 0
  const controller = createCallController({ AudioContext: audio.AudioCtor, mediaDevices: audio.mediaDevices, fetchImpl, now: () => fakeNow, revealDelayMs: 0 })
  assert.equal(controller.setAutoInterrupt(false), false, 'the control is unavailable before a call starts')
  await controller.start({ name: '小深', instruction: '简短回答。', voice: 'stella' })
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096).fill(0.1) } })
  fakeNow = 1100
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096) } })
  assert.equal(await waitForClient(() => controller.getSnapshot().phase === 'speaking' && audio.sources.length === 1), true)
  const loud = new Float32Array(4096).fill(0.1)
  fakeNow = 2000
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => loud } })
  fakeNow = 2500
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => loud } })
  assert.equal(controller.getSnapshot().phase, 'speaking')
  assert.equal(controller.setAutoInterrupt(false), true)
  assert.equal(controller.getSnapshot().autoInterrupt, false)
  fakeNow = 3000
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => loud } })
  fakeNow = 3500
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => loud } })
  assert.equal(controller.getSnapshot().phase, 'speaking', 'disabling mid-window drops the pending automatic interruption')
  assert.equal(controller.getSnapshot().holding, false)
  assert.equal(controller.setAutoInterrupt(true), true)
  assert.equal(controller.getSnapshot().autoInterrupt, true)
  fakeNow = 4100
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => loud } })
  assert.equal(controller.getSnapshot().phase, 'speaking', 're-enabling starts a fresh speaking cooldown')
  fakeNow = 4500
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => loud } })
  assert.equal(controller.getSnapshot().phase, 'speaking', 'the sustained window must be satisfied after enabling')
  fakeNow = 5000
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => loud } })
  assert.equal(await waitForClient(() => controller.getSnapshot().holding === true && controller.getSnapshot().phase === 'listening'), true)
  assert.equal(controller.getSnapshot().interjectMode, 'voice')
  controller.hangup()
  assert.equal(controller.setAutoInterrupt(false), false, 'the control is unavailable after hang-up')
  controller.dispose()
})

test('optional preset opening greeting is spoken once in the selected voice before listening without calling the model', async () => {
  const audio = makeInterruptAudioEnv()
  const encoder = new TextEncoder()
  const paths = []
  const spoken = []
  const fetchImpl = async (path, init) => {
    paths.push(path)
    if (path === '/persona-call/speak') {
      spoken.push(JSON.parse(init.body))
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  const controller = createCallController({ AudioContext: audio.AudioCtor, mediaDevices: audio.mediaDevices, fetchImpl, revealDelayMs: 0 })
  await controller.start({ name: '小深', instruction: '简短回答。', voice: 'tide' }, { opening: '  喂，是我。  你打电话来啦？ ' })
  const state = controller.getSnapshot()
  assert.deepEqual(paths, ['/persona-call/speak'], 'the fixed greeting is TTS only, not a model turn')
  assert.deepEqual(spoken, [{ text: '喂，是我。 你打电话来啦？', voice: 'tide' }])
  assert.equal(state.phase, 'listening')
  assert.equal(state.callActive, true)
  assert.equal(state.turns, 0)
  assert.equal(state.messages.length, 1)
  assert.deepEqual(
    { role: state.messages[0].role, text: state.messages[0].text, status: state.messages[0].status, opening: state.messages[0].opening },
    { role: 'assistant', text: '喂，是我。 你打电话来啦？', status: 'done', opening: true },
  )
  assert.equal(audio.tracks.length, 1, 'the same single microphone stream is used for the following listening phase')
  assert.equal(audio.tracks[0].stopped, false)
  controller.hangup()
  assert.equal(controller.getSnapshot().messages.length, 0, 'the greeting is not retained after hang-up')
  assert.equal(controller.getSnapshot().phase, 'idle')
  controller.dispose()
})

test('generated telephone opening is tool-free, in voice, carried into later turns, and invalid output falls back to listening', async () => {
  const audio = makeInterruptAudioEnv()
  const encoder = new TextEncoder()
  const chatBodies = []
  const spoken = []
  const generated = '喂，是我。今天想和我聊点什么？'
  const fetchImpl = async (path, init) => {
    if (path === '/persona-call/chat') {
      const body = JSON.parse(init.body)
      chatBodies.push(body)
      const text = body.opening === true ? generated : '你好呀。'
      const done = body.opening === true
        ? { type: 'done', text, stopReason: 'end_turn' }
        : { type: 'done', text, stopReason: 'end_turn', citations: [], assistantBlocks: [{ type: 'text', text }] }
      return new Response(encoder.encode(`${JSON.stringify({ type: 'delta', text })}\n${JSON.stringify(done)}\n`), { status: 200 })
    }
    if (path === '/persona-call/speak') {
      spoken.push(JSON.parse(init.body))
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  const controller = createCallController({ AudioContext: audio.AudioCtor, mediaDevices: audio.mediaDevices, fetchImpl, revealDelayMs: 0 })
  await controller.start({ name: '小深', instruction: '温柔。', voice: 'tide' }, { opening: { mode: 'generated' }, lookup: true })
  assert.equal(controller.getSnapshot().phase, 'listening')
  assert.equal(controller.getSnapshot().messages[0].text, generated)
  assert.equal(controller.getSnapshot().messages[0].opening, true)
  assert.equal(chatBodies.length, 1)
  assert.equal(chatBodies[0].opening, true)
  assert.equal(chatBodies[0].lookup, false, 'an opening is always tool-free even when lookup is on for later turns')
  assert.equal(chatBodies[0].openingContext, null)
  assert.equal(chatBodies[0].userText, OPENING_USER_TEXT)
  assert.deepEqual(chatBodies[0].history, [])
  assert.equal('tools' in chatBodies[0], false)
  assert.deepEqual(spoken[0], { text: generated, voice: 'tide' })
  controller.setKeypadMode(true)
  assert.equal(controller.sendKeypadInput('123'), true)
  assert.equal(await waitForClient(() => chatBodies.length === 2 && controller.getSnapshot().phase === 'paused' && controller.getSnapshot().turns === 1), true, JSON.stringify({ phase: controller.getSnapshot().phase, turns: controller.getSnapshot().turns, chats: chatBodies.length, error: controller.getSnapshot().error }))
  assert.equal(chatBodies[1].opening, undefined)
  assert.equal(chatBodies[1].openingContext, generated, 'later ordinary turns know the greeting already spoken')
  assert.equal(chatBodies[1].lookup, true, 'ordinary turns keep the call lookup setting')
  controller.hangup()
  controller.dispose()

  const badAudio = makeInterruptAudioEnv()
  let spokeBad = 0
  const badController = createCallController({
    AudioContext: badAudio.AudioCtor, mediaDevices: badAudio.mediaDevices, revealDelayMs: 0,
    fetchImpl: async (path) => {
      if (path === '/persona-call/chat') return new Response(encoder.encode(`${JSON.stringify({ type: 'delta', text: '开场'.repeat(100) })}\n${JSON.stringify({ type: 'done', text: '开场'.repeat(100) })}\n`), { status: 200 })
      if (path === '/persona-call/speak') { spokeBad += 1; throw new Error('must not synthesize invalid greeting') }
      throw new Error(`unexpected fetch ${path}`)
    },
  })
  await badController.start({ name: '小深', instruction: '温柔。', voice: 'stella' }, { opening: { mode: 'generated' } })
  assert.equal(badController.getSnapshot().phase, 'listening', 'bad generated greeting falls back to a usable call')
  assert.equal(badController.getSnapshot().messages.length, 0)
  assert.equal(badController.getSnapshot().error?.code, 'invalid-response')
  assert.equal(spokeBad, 0)
  badController.hangup()
  badController.dispose()
})

test('every PersonaCallPage hook is registered before conditional render returns', () => {
  const page = readFileSync(new URL('../client-src/page.js', import.meta.url), 'utf8')
  const firstConditionalReturn = page.indexOf('if (!state.callActive && endedDraft !== null)')
  const lastHook = Math.max(page.lastIndexOf('useEffect('), page.lastIndexOf('useMemo('), page.lastIndexOf('useRef('), page.lastIndexOf('useState('), page.lastIndexOf('useSyncExternalStore('))
  assert.ok(firstConditionalReturn > 0)
  assert.ok(lastHook < firstConditionalReturn, 'a hook after a conditional return changes hook order and blanks the live plugin')
})

test('the stage offers one truthful primary action per call phase', () => {
  const base = { phase: 'listening', holding: false, muted: false, autoInterrupt: true }
  const listening = callViewFor(base)
  assert.equal(listening.visual, 'listening')
  assert.equal(listening.center.action, 'mute')
  assert.equal(listening.center.labelKey, 'call.pauseListening')
  assert.deepEqual(listening.contextActions, ['finish'])
  assert.equal(listening.hintKey, 'call.hint.listening')

  const paused = callViewFor({ ...base, phase: 'paused', muted: true })
  assert.equal(paused.center.action, 'resume')
  assert.equal(paused.hintKey, 'call.hint.pausedMuted')
  assert.match(locales.zh[paused.hintKey], /麦克风仍开启/)
  assert.match(locales.en[paused.hintKey], /microphone stays on/i)

  const thinking = callViewFor({ ...base, phase: 'thinking' })
  assert.equal(thinking.visual, 'thinking')
  assert.equal(thinking.center.action, 'interjectTap')
  assert.deepEqual(thinking.contextActions, ['hold', 'stop'])
  assert.equal(thinking.hintKey, 'call.hint.autoInterrupt')
  assert.equal(thinking.menuMute, true)

  const manual = callViewFor({ ...base, phase: 'speaking', autoInterrupt: false })
  assert.equal(manual.hintKey, 'call.hint.manualInterrupt')
  const mutedDuringReply = callViewFor({ ...base, phase: 'speaking', muted: true })
  assert.equal(mutedDuringReply.hintKey, 'call.hint.interjectMuted')
  assert.equal(mutedDuringReply.center.action, 'interjectTap')

  const keypadIdle = callViewFor({ ...base, phase: 'paused', muted: true, keypadMode: true })
  assert.equal(keypadIdle.statusKey, 'call.status.keypad')
  assert.equal(keypadIdle.center.action, 'resume')
  assert.equal(keypadIdle.center.labelKey, 'call.returnToVoice')
  assert.equal(keypadIdle.hintKey, 'call.hint.keypadIdle')
  assert.deepEqual(keypadIdle.contextActions, [])
  assert.equal(keypadIdle.menuMute, false)
  assert.equal(keypadIdle.keypadLocked, false)
  const keypadBusy = callViewFor({ ...base, phase: 'thinking', keypadMode: true })
  assert.equal(keypadBusy.center.action, 'stop')
  assert.equal(keypadBusy.center.labelKey, 'call.stop')
  assert.equal(keypadBusy.hintKey, 'call.hint.keypadBusy')
  assert.deepEqual(keypadBusy.contextActions, [], 'the keypad never exposes voice interjection')
  assert.equal(keypadBusy.keypadLocked, true)
  assert.equal(keypadBusy.menuMute, false)

  const hold = callViewFor({ ...base, phase: 'starting', holding: true, interjectMode: 'hold' })
  assert.equal(hold.center.action, 'none')
  assert.deepEqual(hold.contextActions, ['hold'], 'only the pressed hold button releases the turn')
  assert.equal(locales.zh[hold.center.labelKey], '正在听你说')

  const tap = callViewFor({ ...base, phase: 'starting', holding: true, interjectMode: 'tap' })
  assert.equal(tap.center.action, 'endInterrupt')
  assert.equal(tap.center.labelKey, 'call.finish')
  assert.deepEqual(tap.contextActions, [])

  const starting = callViewFor({ ...base, phase: 'starting' })
  assert.equal(starting.center.action, 'none')
  assert.equal(locales.zh[starting.center.labelKey], '接通中')

  for (const value of [listening, paused, thinking, manual, keypadIdle, keypadBusy, hold, tap, starting]) {
    assert.ok(locales.zh[value.center.labelKey])
    assert.ok(locales.en[value.center.labelKey])
    for (const key of [value.statusKey, value.hintKey].filter(Boolean)) {
      assert.ok(locales.zh[key], `missing zh ${key}`)
      assert.ok(locales.en[key], `missing en ${key}`)
    }
  }
})

test('a persona avatar is bounded, display-only, and cleared on hang-up', async () => {
  const avatar = 'data:image/png;base64,AAAA'
  assert.equal(normalizePersonaAvatar(avatar), avatar)
  assert.equal(normalizePersonaAvatar('data:image/svg+xml;base64,AAAA'), null)
  assert.equal(normalizePersonaAvatar('not-an-image'), null)
  assert.equal(normalizePersonaAvatar(`${avatar}\n`), null)
  assert.equal(normalizePersonaAvatar(undefined), null)

  const audio = makeInterruptAudioEnv()
  const encoder = new TextEncoder()
  const bodies = []
  const fetchImpl = async (path, init) => {
    if (path === '/persona-call/transcribe') return new Response(JSON.stringify({ text: '你好' }), { status: 200 })
    if (path === '/persona-call/chat') {
      bodies.push(JSON.parse(init.body))
      return new Response(encoder.encode('{"type":"delta","text":"你好呀。"}\n{"type":"done","text":"你好呀。","stopReason":"end_turn"}\n'), { status: 200 })
    }
    if (path === '/persona-call/speak') {
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  let fakeNow = 0
  const controller = createCallController({ AudioContext: audio.AudioCtor, mediaDevices: audio.mediaDevices, fetchImpl, now: () => fakeNow, revealDelayMs: 0 })
  await controller.start({ name: '小深', instruction: '简短回答。', voice: 'stella' }, {
    personaContext: 'A safe persona context.',
    personaSource: { id: 'p1', name: '小深', revision: 2 },
    personaAvatar: avatar,
  })
  assert.equal(controller.getSnapshot().personaAvatar, avatar)
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096).fill(0.1) } })
  fakeNow = 1100
  audio.processor.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(4096) } })
  assert.equal(await waitForClient(() => bodies.length === 1), true)
  assert.equal(bodies[0].personaContext, 'A safe persona context.')
  assert.equal(JSON.stringify(bodies[0]).includes('data:image'), false, 'the avatar is not part of the model request')
  assert.equal(Object.hasOwn(bodies[0], 'personaAvatar'), false)
  assert.equal(controller.getSnapshot().callActive, true)
  controller.hangup()
  assert.equal(controller.getSnapshot().personaAvatar, null)
  controller.dispose()
})

test('keypad mode pauses voice but keeps the mic; key strings use one spoken reply without ASR', async () => {
  const audio = makeInterruptAudioEnv()
  const encoder = new TextEncoder()
  const chatBodies = []
  const spoken = []
  let transcribeCalls = 0
  const fetchImpl = async (path, init) => {
    if (path === '/persona-call/transcribe') {
      transcribeCalls += 1
      return new Response(JSON.stringify({ text: '不应该出现' }), { status: 200 })
    }
    if (path === '/persona-call/chat') {
      chatBodies.push(JSON.parse(init.body))
      return new Response(encoder.encode('{"type":"delta","text":"收到。"}\n{"type":"done","text":"收到。","stopReason":"end_turn"}\n'), { status: 200 })
    }
    if (path === '/persona-call/speak') {
      spoken.push(JSON.parse(init.body))
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  let fakeNow = 0
  const controller = createCallController({ AudioContext: audio.AudioCtor, mediaDevices: audio.mediaDevices, fetchImpl, now: () => fakeNow, revealDelayMs: 0 })
  await controller.start({ name: '小深', instruction: '简短回答。', voice: 'stella' })
  assert.equal(controller.getSnapshot().phase, 'listening')
  assert.equal(audio.tracks.length, 1)
  assert.equal(controller.setKeypadMode(true), true)
  assert.deepEqual(
    [controller.getSnapshot().phase, controller.getSnapshot().muted, controller.getSnapshot().keypadMode],
    ['paused', true, true],
  )
  assert.equal(audio.tracks.length, 1, 'opening the keypad does not acquire another microphone')
  assert.equal(audio.tracks[0].stopped, false, 'the single microphone track remains open')
  controller.setMuted(false)
  controller.resume()
  assert.equal(controller.getSnapshot().muted, true, 'the keypad cannot be bypassed by the old resume controls')
  assert.equal(controller.getSnapshot().phase, 'paused')
  assert.equal(controller.sendKeypadInput(''), false)
  assert.equal(controller.sendKeypadInput('abc'), false)
  assert.equal(controller.sendKeypadInput('1'.repeat(33)), false)
  assert.equal(controller.sendKeypadInput('123*#'), true)
  const during = controller.getSnapshot()
  assert.equal(during.phase, 'thinking')
  assert.equal(during.keypadMode, true)
  assert.equal(controller.sendKeypadInput('9'), false, 'a second string cannot start a concurrent reply')
  assert.equal(controller.setKeypadMode(false), false, 'the keypad cannot switch away from an active reply')
  assert.equal(controller.beginInterrupt('tap'), false, 'voice interjection is unavailable while the keypad owns input')
  assert.equal(controller.getSnapshot().keypadMode, true)
  assert.equal(await waitForClient(() => chatBodies.length === 1), true)
  assert.equal(chatBodies[0].userText, '123*#')
  assert.equal(transcribeCalls, 0, 'keypad input never calls ASR')
  assert.equal(await waitForClient(() => {
    const current = controller.getSnapshot()
    return current.phase === 'paused' && current.turns === 1 && current.messages.at(-1)?.status === 'done'
  }), true)
  assert.deepEqual(controller.getSnapshot().messages.map(message => [message.role, message.text]), [
    ['user', '123*#'],
    ['assistant', '收到。'],
  ])
  assert.deepEqual(spoken, [{ text: '收到。', voice: 'stella' }], 'the reply is still synthesized with the call voice')
  assert.equal(controller.getSnapshot().keypadMode, true)
  assert.equal(controller.getSnapshot().muted, true)
  assert.equal(controller.sendQuickKey('maybe'), false, 'only the two fixed quick keys are available')
  assert.equal(controller.sendQuickKey('confirm'), true)
  assert.equal(controller.sendQuickKey('cancel'), false, 'a quick key cannot start while the reply is active')
  assert.equal(await waitForClient(() => chatBodies.length === 2 && controller.getSnapshot().phase === 'paused' && controller.getSnapshot().turns === 2), true)
  assert.equal(chatBodies[1].userText, PHONE_KEY_CONFIRM_TEXT)
  assert.deepEqual(controller.getSnapshot().messages.slice(-2).map(message => [message.role, message.text]), [
    ['user', PHONE_KEY_CONFIRM_TEXT],
    ['assistant', '收到。'],
  ])
  assert.equal(controller.sendQuickKey('cancel'), true)
  assert.equal(await waitForClient(() => chatBodies.length === 3 && controller.getSnapshot().phase === 'paused' && controller.getSnapshot().turns === 3), true)
  assert.equal(chatBodies[2].userText, PHONE_KEY_CANCEL_TEXT)
  assert.equal(controller.setKeypadMode(false), true)
  assert.equal(await waitForClient(() => controller.getSnapshot().phase === 'listening'), true)
  assert.equal(audio.tracks.length, 1)
  assert.equal(audio.tracks[0].stopped, false)
  assert.equal(controller.sendKeypadInput('1'), false, 'the closed keypad cannot send')
  controller.hangup()
  assert.equal(controller.getSnapshot().keypadMode, false)
  assert.equal(audio.tracks[0].stopped, true)
  controller.dispose()
})

test('the rendered stage keeps the calm hierarchy and exposes manual controls only in their phases', () => {
  const collectText = node => {
    if (node === null || node === undefined || typeof node === 'boolean') return ''
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) return node.map(collectText).join(' ')
    if (typeof node.type === 'function') return collectText(node.type(node.props))
    if (node.type === 'style') return ''
    return collectText(node.children)
  }
  const t = key => locales.zh[key] ?? key
  const renderTree = snapshot => {
    const call = {
      subscribe() { return () => {} },
      getSnapshot: () => snapshot,
      refreshService() {}, hangup() {},
    }
    return PersonaCallPage({ call, api: {}, t })
  }
  const render = snapshot => collectText(renderTree(snapshot))
  const findByClass = (node, className) => {
    if (node === null || node === undefined || typeof node !== 'object') return null
    if (Array.isArray(node)) {
      for (const child of node) {
        const found = findByClass(child, className)
        if (found !== null) return found
      }
      return null
    }
    const classes = String(node.props?.className ?? '').split(/\s+/u)
    if (classes.includes(className)) return node
    if (typeof node.type === 'function') return findByClass(node.type(node.props), className)
    return findByClass(node.children, className)
  }
  const base = {
    callActive: true, muted: false, holding: false, interjectMode: null, autoInterrupt: true,
    lookup: false, activity: null, messages: [{ id: 'm1', role: 'assistant', text: '你好呀。', status: 'done', citations: [] }],
    error: null, turns: 1, droppedTurns: 0, personaSource: null, personaAvatar: null,
    service: { status: 'ready', credentialReady: true },
  }
  const listening = render({ ...base, phase: 'listening' })
  assert.match(listening, /我在听/)
  assert.match(listening, /说完了/)
  assert.match(listening, /暂停听话/)
  assert.match(listening, /内容由 AI 生成/)
  assert.doesNotMatch(listening, /按住插话|停止本轮/)

  const thinking = render({ ...base, phase: 'thinking' })
  assert.match(thinking, /正在想/)
  assert.match(thinking, /点按插话/)
  assert.match(thinking, /按住插话/)
  assert.match(thinking, /停止本轮/)
  assert.match(thinking, /直接开口也可以打断/)

  const manualInterrupt = render({ ...base, phase: 'speaking', autoInterrupt: false })
  assert.match(manualInterrupt, /自动插话关 · 手动可用/)
  assert.match(manualInterrupt, /按住插话/)
  assert.match(manualInterrupt, /点按插话/)

  const paused = render({ ...base, phase: 'paused', muted: true })
  assert.match(paused, /已暂停听话/)
  assert.match(paused, /继续听/)
  assert.match(paused, /麦克风仍开启/)
  assert.match(paused, /内容由 AI 生成/)

  const hold = render({ ...base, phase: 'starting', holding: true, interjectMode: 'hold' })
  assert.match(hold, /正在听你说/)
  assert.match(hold, /松开结束/)
  assert.doesNotMatch(hold, /说完了/)

  const keypad = render({ ...base, phase: 'paused', muted: true, keypadMode: true })
  assert.match(keypad, /用键盘输入/)
  assert.match(keypad, /按键输入/)
  assert.match(keypad, /还没有按键/)
  assert.match(keypad, /发送/)
  assert.match(keypad, /回到语音/)
  assert.match(keypad, /麦克风仍开启/)
  assert.match(keypad, /仍用当前音色朗读/)
  assert.match(keypad, /数字输入/)
  assert.match(keypad, /快捷确认/)
  assert.doesNotMatch(keypad, /按住插话|停止本轮/)

  const idle = render({ ...base, callActive: false, phase: 'idle', muted: false, keypadMode: false })
  assert.match(idle, /拨号/)
  assert.match(idle, /通讯录/)
  assert.match(idle, /高级设置/)
  assert.match(idle, /ABC/)
  assert.match(idle, /WXYZ/)
  assert.match(idle, /本地/)
  assert.match(idle, /开始通话/)
  assert.doesNotMatch(idle, /角色小档案|通话前确认/, 'advanced settings stay out of the dialer until their rail is opened')
  assert.equal(idle.split('输入分机号').length - 1, 1, 'the empty dialer has one placeholder, not duplicate text')
  const idleTree = renderTree({ ...base, callActive: false, phase: 'idle', muted: false, keypadMode: false })
  assert.ok(findByClass(idleTree, 'pc-callButtonDiscFill'), 'the green call disc is inline SVG geometry, not a fragile border-radius')
  assert.ok(findByClass(idleTree, 'pc-dialerNumber'))
  const activeTree = renderTree({ ...base, phase: 'listening' })
  assert.ok(findByClass(activeTree, 'pc-callScroll'), 'the call middle is separately scrollable')
  assert.ok(findByClass(activeTree, 'pc-dock'), 'the hang-up dock sits outside the scrolling middle')
})

test('a lost microphone track is reacquired once and listening resumes; hang-up releases the replacement', async () => {
  const audio = makeInterruptAudioEnv()
  const encoder = new TextEncoder()
  const fetchImpl = async (path) => {
    if (path === '/persona-call/transcribe') return new Response(JSON.stringify({ text: '你好' }), { status: 200 })
    if (path === '/persona-call/chat') return new Response(encoder.encode('{"type":"delta","text":"你好呀。"}\n{"type":"done","text":"你好呀。","stopReason":"end_turn"}\n'), { status: 200 })
    if (path === '/persona-call/speak') {
      const pcm = Buffer.alloc(4)
      pcm.writeInt16LE(0, 0)
      pcm.writeInt16LE(16384, 2)
      return new Response(encoder.encode(`{"type":"audio","data":"${pcm.toString('base64')}"}\n{"type":"done","bytes":4}\n`), { status: 200 })
    }
    throw new Error(`unexpected fetch ${path}`)
  }
  const controller = createCallController({ AudioContext: audio.AudioCtor, mediaDevices: audio.mediaDevices, fetchImpl, now: () => 0, revealDelayMs: 0 })
  await controller.start({ name: '小深', instruction: '简短回答。', voice: 'stella' })
  assert.equal(audio.tracks.length, 1)
  audio.tracks[0].emit('ended')
  assert.equal(await waitForClient(() => audio.tracks.length === 2 && controller.getSnapshot().phase === 'listening'), true)
  assert.equal(audio.tracks[1].stopped, false)
  audio.tracks[1].emit('mute')
  assert.equal(await waitForClient(() => audio.tracks.length === 3 && controller.getSnapshot().phase === 'listening'), true)
  assert.equal(audio.tracks[2].stopped, false)
  controller.hangup()
  assert.equal(audio.tracks[2].stopped, true, 'manual hang-up releases the reacquired microphone')
  controller.dispose()
})
