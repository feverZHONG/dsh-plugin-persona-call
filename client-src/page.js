    const PERSONA_CALL_PROFILE_KEY = 'dsh.persona-call.profile.v1'
    const PERSONA_CALL_SELECTED_PERSONA_KEY = 'dsh.persona-call.selected-persona.v1'
    const PERSONA_CALL_GREETING_KEY = 'dsh.persona-call.greeting.v2'
    const PERSONA_CALL_GREETING_LEGACY_KEY = 'dsh.persona-call.greeting.v1'
    const MAX_GREETING_LINES = 32

    function greetingLine(value) {
      const line = typeof value === 'string' ? value.replace(/\s+/gu, ' ').trim() : ''
      return Array.from(line).slice(0, MAX_GREETING_CHARS).join('')
    }

    function greetingKeyFor(personaId) {
      return typeof personaId === 'string' && personaId.length > 0 ? `persona:${personaId}` : 'local'
    }

    function normalizeGreetingSettings(value) {
      const result = { version: 2, enabled: false, mode: 'preset', lines: {} }
      if (value === null || typeof value !== 'object' || Array.isArray(value)) return result
      result.enabled = value.enabled === true
      result.mode = value.mode === 'generated' ? 'generated' : 'preset'
      if (value.version === 2 && value.lines !== null && typeof value.lines === 'object' && !Array.isArray(value.lines)) {
        for (const key of Object.keys(value.lines).sort()) {
          if (!(key === 'local' || /^persona:[^\u0000-\u001f\u007f]{1,200}$/u.test(key))) continue
          const line = greetingLine(value.lines[key])
          if (line.length === 0) continue
          result.lines[key] = line
          if (Object.keys(result.lines).length >= MAX_GREETING_LINES) break
        }
      } else if (typeof value.line === 'string') {
        const line = greetingLine(value.line)
        if (line.length > 0) result.lines.local = line
      }
      return result
    }

    function readGreetingSettings(storage) {
      for (const key of [PERSONA_CALL_GREETING_KEY, PERSONA_CALL_GREETING_LEGACY_KEY]) {
        try {
          const raw = storage?.getItem?.(key)
          if (typeof raw === 'string' && raw.length > 0 && raw.length <= 32768) return normalizeGreetingSettings(JSON.parse(raw))
        } catch { /* try the next representation or fall back to greeting off */ }
      }
      return normalizeGreetingSettings(null)
    }

    function writeGreetingSettings(storage, value) {
      try {
        storage?.setItem?.(PERSONA_CALL_GREETING_KEY, JSON.stringify(normalizeGreetingSettings(value)))
        return true
      } catch {
        return false
      }
    }

    function readPersonaCallProfile(storage) {
      try {
        const raw = storage?.getItem?.(PERSONA_CALL_PROFILE_KEY)
        if (typeof raw === 'string') {
          const parsed = normalizeProfile(JSON.parse(raw))
          if (parsed !== null) return parsed
        }
      } catch { /* invalid or unavailable storage falls back to the starter profile */ }
      return { ...DEFAULT_PROFILE }
    }

    function writePersonaCallProfile(storage, profile) {
      const normalized = normalizeProfile(profile)
      if (normalized === null) return false
      try {
        storage?.setItem?.(PERSONA_CALL_PROFILE_KEY, JSON.stringify(normalized))
        return true
      } catch {
        return false
      }
    }

    function readSelectedWorkbenchPersonaId(storage) {
      try {
        const raw = storage?.getItem?.(PERSONA_CALL_SELECTED_PERSONA_KEY)
        if (typeof raw === 'string' && raw.length > 0 && raw.length <= 200 && !/[\u0000-\u001f\u007f]/u.test(raw)) return raw
      } catch { /* unavailable storage simply starts with the local quick persona */ }
      return ''
    }

    function writeSelectedWorkbenchPersonaId(storage, id) {
      try {
        if (typeof id !== 'string' || id.length === 0) storage?.removeItem?.(PERSONA_CALL_SELECTED_PERSONA_KEY)
        else storage?.setItem?.(PERSONA_CALL_SELECTED_PERSONA_KEY, id)
        return true
      } catch {
        return false
      }
    }

    function PersonaCallGlyph({ size }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true,
        style: { display: 'block' },
      },
      h('path', {
        d: 'M8.5 12.5c0-2.2 1.8-4 4-4h11c2.2 0 4 1.8 4 4v8.2c0 2.2-1.8 4-4 4h-5.2l-5.4 4.2v-4.2h-.4c-2.2 0-4-1.8-4-4v-8.2z',
        stroke: 'currentColor', strokeWidth: 2.2, strokeLinejoin: 'round',
      }),
      h('path', { d: 'M13 15.8h10M13 19.8h6.5', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' }))
    }

    function PersonaCallPanelIcon({ size }) {
      return h(PersonaCallGlyph, { size })
    }

    function CallIcon({ name, size = 22 }) {
      const common = {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
      }
      if (name === 'mic') return h('svg', common,
        h('rect', { x: 9, y: 3, width: 6, height: 11, rx: 3 }),
        h('path', { d: 'M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7' }))
      if (name === 'check') return h('svg', common, h('path', { d: 'm5 12.5 4.4 4.4L19 6.9' }))
      if (name === 'pause') return h('svg', common,
        h('path', { d: 'M9 5v14M15 5v14' }))
      if (name === 'play') return h('svg', common,
        h('path', { d: 'm9 6 9 6-9 6V6z' }))
      if (name === 'stop') return h('svg', common,
        h('rect', { x: 7, y: 7, width: 10, height: 10, rx: 2, fill: 'currentColor', stroke: 'none' }))
      if (name === 'more') return h('svg', common,
        h('circle', { cx: 5, cy: 12, r: 1.2, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 12, cy: 12, r: 1.2, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 19, cy: 12, r: 1.2, fill: 'currentColor', stroke: 'none' }))
      if (name === 'captions') return h('svg', common,
        h('rect', { x: 3.5, y: 5, width: 17, height: 14, rx: 3 }),
        h('path', { d: 'M7 11h4M7 14.5h2.5M14 11h3M14 14.5h2' }))
      if (name === 'keypad') return h('svg', common,
        [[6, 6], [12, 6], [18, 6], [6, 12], [12, 12], [18, 12], [6, 18], [12, 18], [18, 18]].map(([cx, cy], index) =>
          h('circle', { key: index, cx, cy, r: 1.15, fill: 'currentColor', stroke: 'none' })))
      if (name === 'send') return h('svg', common,
        h('path', { d: 'M4 11.5 20 4l-5.2 16-3.1-6.2L4 11.5zM11.7 13.8 20 4' }))
      if (name === 'backspace') return h('svg', common,
        h('path', { d: 'M9 5h11v14H9l-5-7 5-7zM12 9l5 6M17 9l-5 6' }))
      if (name === 'x') return h('svg', common, h('path', { d: 'M6 6l12 12M18 6 6 18' }))
      if (name === 'call') return h('svg', common,
        h('path', { d: 'M21 15.5V19a2 2 0 0 1-2.2 2 19 19 0 0 1-15.3-15.3A2 2 0 0 1 5.5 3.5H8a1 1 0 0 1 1 .8l.8 3a1 1 0 0 1-.3 1L8 9.8a14 14 0 0 0 5.2 5.2l1.5-1.5a1 1 0 0 1 1-.3l3 .8a1 1 0 0 1 .8 1z' }))
      if (name === 'sliders') return h('svg', common,
        h('path', { d: 'M4 7h7M15 7h5M4 17h3M11 17h9M4 12h12M20 12h0' }),
        h('circle', { cx: 13, cy: 7, r: 2 }), h('circle', { cx: 9, cy: 17, r: 2 }), h('circle', { cx: 18, cy: 12, r: 2 }))
      return h('svg', common,
        h('path', { d: 'M21 15.5V19a2 2 0 0 1-2.2 2 19 19 0 0 1-15.3-15.3A2 2 0 0 1 5.5 3.5H8a1 1 0 0 1 1 .8l.8 3a1 1 0 0 1-.3 1L8 9.8a14 14 0 0 0 5.2 5.2l1.5-1.5a1 1 0 0 1 1-.3l3 .8a1 1 0 0 1 .8 1z', transform: 'rotate(133 12 12)' }))
    }

    async function copyCallRecordText(text) {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(text)
          return true
        }
      } catch { /* try the selection fallback below */ }
      try {
        if (typeof document === 'undefined') return false
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.opacity = '0'
        area.style.pointerEvents = 'none'
        document.body.appendChild(area)
        area.select()
        const ok = document.execCommand('copy')
        area.remove()
        return ok === true
      } catch {
        return false
      }
    }

    function serviceNeedsAttention(service) {
      return service?.status === 'error' || (service?.status === 'ready' && service.credentialReady !== true)
    }

    function supportedPersonaVoice(persona) {
      const voice = persona?.voice
      return voice?.source === 'dsh' && VOICES.includes(voice.id) ? voice.id : null
    }

    function PersonaCallPage(props) {
      const { call, api, t } = props
      const state = useSyncExternalStore(call.subscribe, call.getSnapshot, call.getSnapshot)
      const storage = typeof window !== 'undefined' ? window.localStorage : null
      const [profile, setProfile] = useState(() => readPersonaCallProfile(storage))
      const [greeting, setGreeting] = useState(() => readGreetingSettings(storage))
      const [profileError, setProfileError] = useState(null)
      const [saved, setSaved] = useState(false)
      const [lookup, setLookup] = useState(false)
      const [autoInterrupt, setAutoInterrupt] = useState(true)
      const [records, setRecords] = useState(() => readCallRecords(storage))
      const [endedDraft, setEndedDraft] = useState(null)
      const [expandedId, setExpandedId] = useState(null)
      const [deleteConfirmId, setDeleteConfirmId] = useState(null)
      const [summaryBusyId, setSummaryBusyId] = useState(null)
      const [recordNotice, setRecordNotice] = useState(null)
      const [recordError, setRecordError] = useState(null)
      const [recordQuery, setRecordQuery] = useState('')
      const [renamingId, setRenamingId] = useState(null)
      const [renameDraft, setRenameDraft] = useState('')
      const [importPreview, setImportPreview] = useState(null)
      const [importConfirmReplace, setImportConfirmReplace] = useState(false)
      const [importBusy, setImportBusy] = useState(false)
      const [openSourceKeys, setOpenSourceKeys] = useState({})
      const [idleTab, setIdleTab] = useState('dial')
      const [showSettings, setShowSettings] = useState(false)
      const [layout, setLayout] = useState(() => layoutFor(0, 0))
      const compactSettings = layout.compactSettings
      const [showCallInfo, setShowCallInfo] = useState(false)
      const [showCallOptions, setShowCallOptions] = useState(false)
      const [showTranscript, setShowTranscript] = useState(false)
      const [avatarFailed, setAvatarFailed] = useState(false)
      const [previewAvatar, setPreviewAvatar] = useState(null)
      const [workbench, setWorkbench] = useState({ status: 'loading', available: false, personas: [] })
      const [selectedPersonaId, setSelectedPersonaId] = useState(() => readSelectedWorkbenchPersonaId(storage))
      const [extensionBook, setExtensionBook] = useState(() => readExtensionBook(storage))
      const [dialInput, setDialInput] = useState('')
      const [keypadInput, setKeypadInput] = useState('')
      const [keypadError, setKeypadError] = useState(null)
      const [quickKeypadMode, setQuickKeypadMode] = useState(false)
      const callMetaRef = useRef({ profileName: null, voice: null, startedAt: null })
      const summaryAbortRef = useRef(null)
      const logRef = useRef(null)
      const keypadFirstKeyRef = useRef(null)
      const callButtonRef = useRef(null)
      const recordImportInputRef = useRef(null)
      const pageRef = useRef(null)
      const settingsButtonRef = useRef(null)
      const settingsCloseRef = useRef(null)
      const sidebarRef = useRef(null)
      const recordsRef = useRef(records)
      recordsRef.current = records
      const contactDirectory = useMemo(
        () => buildContactDirectory(extensionBook, workbench.personas, profile),
        [extensionBook, workbench.personas, profile],
      )
      const t9Index = useMemo(() => buildT9Index(contactDirectory), [contactDirectory])
      const dialing = dialInput.length > 0
      const dialMatch = dialing ? resolveExtensionCode(dialInput, extensionBook, workbench.personas) : null
      const t9Matches = dialing ? t9Suggestions(t9Index, dialInput) : []
      const previewPersonaId = dialing
        ? (dialMatch?.kind === 'workbench' ? dialMatch.personaId : '')
        : selectedPersonaId

      useEffect(() => {
        void call.refreshService()
        let live = true
        Promise.resolve(api.listPersonas?.()).then(result => {
          if (live) setWorkbench({ status: 'ready', available: result?.available === true, personas: Array.isArray(result?.personas) ? result.personas : [] })
        }).catch(() => { if (live) setWorkbench({ status: 'error', available: false, personas: [] }) })
        return () => {
          live = false
          if (summaryAbortRef.current) summaryAbortRef.current.abort()
          call.hangup()
        }
      }, [call])

      useEffect(() => {
        const onFocus = () => {
          if (!call.getSnapshot().callActive) void call.refreshService()
        }
        window.addEventListener('focus', onFocus)
        return () => window.removeEventListener('focus', onFocus)
      }, [call])

      useEffect(() => {
        const element = logRef.current
        if (element) element.scrollTop = element.scrollHeight
      }, [state.messages, state.phase, showTranscript])

      useEffect(() => {
        if (!previewPersonaId) { setPreviewAvatar(null); return undefined }
        let live = true
        Promise.resolve(api.getPersona?.(previewPersonaId)).then(snapshot => {
          if (live) setPreviewAvatar(normalizePersonaAvatar(snapshot?.avatar))
        }).catch(() => { if (live) setPreviewAvatar(null) })
        return () => { live = false }
      }, [api, previewPersonaId])

      useEffect(() => {
        if (workbench.status === 'loading' || selectedPersonaId === '') return
        const stillAvailable = workbench.available && workbench.personas.some(persona => persona.id === selectedPersonaId)
        if (stillAvailable) return
        // A saved id is only a preference, never authority to use a missing or
        // unavailable persona. Fall back cleanly instead of leaving lookup and
        // the voice selector stuck behind an invisible workbench selection.
        setSelectedPersonaId('')
        setPreviewAvatar(null)
        writeSelectedWorkbenchPersonaId(storage, '')
      }, [storage, selectedPersonaId, workbench.available, workbench.personas, workbench.status])

      useEffect(() => {
        if (workbench.status !== 'ready' || !workbench.available) return
        const allocation = allocateExtensions(extensionBook, workbench.personas.map(persona => persona.id))
        if (!allocation.changed) return
        setExtensionBook(allocation.book)
        writeExtensionBook(storage, allocation.book)
      }, [storage, extensionBook, workbench.available, workbench.personas, workbench.status])

      useEffect(() => {
        if (state.keypadMode) keypadFirstKeyRef.current?.focus?.()
      }, [state.keypadMode])

      useEffect(() => {
        const element = pageRef.current
        if (!element || typeof ResizeObserver === 'undefined') return undefined
        const update = () => {
          const next = layoutFor(element.clientWidth, element.clientHeight)
          setLayout(previous => (
            previous.compactSettings === next.compactSettings
            && previous.narrow === next.narrow
            && previous.short === next.short
          ) ? previous : next)
        }
        update()
        const observer = new ResizeObserver(update)
        observer.observe(element)
        return () => observer.disconnect()
      }, [state.callActive, endedDraft])

      useEffect(() => {
        if (!showSettings || state.callActive) return undefined
        const onKeyDown = event => {
          if (event.key === 'Escape') {
            event.preventDefault()
            setShowSettings(false)
            settingsButtonRef.current?.focus?.()
            return
          }
          if (!compactSettings || event.key !== 'Tab') return
          const root = sidebarRef.current
          if (!root) return
          const focusable = Array.from(root.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          ))
          if (focusable.length === 0) {
            event.preventDefault()
            return
          }
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          const active = typeof document !== 'undefined' ? document.activeElement : null
          if (event.shiftKey && (active === first || !root.contains(active))) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && (active === last || !root.contains(active))) {
            event.preventDefault()
            first.focus()
          }
        }
        window.addEventListener('keydown', onKeyDown)
        settingsCloseRef.current?.focus?.()
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [compactSettings, showSettings, state.callActive])

      useEffect(() => { setAvatarFailed(false) }, [previewAvatar, state.personaAvatar])

      useEffect(() => {
        if (!showCallOptions) return undefined
        const onKeyDown = event => { if (event.key === 'Escape') setShowCallOptions(false) }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [showCallOptions])

      useEffect(() => {
        // Lookup is opt-in per call and deliberately not remembered.
        if (!state.callActive) setLookup(false)
        if (!state.callActive) {
          setShowCallInfo(false)
          setShowCallOptions(false)
          setShowTranscript(false)
          setKeypadInput('')
          setKeypadError(null)
          setDialInput('')
        }
        if (state.callActive) setShowSettings(false)
        setOpenSourceKeys({})
      }, [state.callActive])

      useEffect(() => {
        if (!state.callActive && serviceNeedsAttention(state.service)) setShowSettings(true)
      }, [state.callActive, state.service.status, state.service.credentialReady])

      useEffect(() => {
        if (!state.callActive) setQuickKeypadMode(false)
      }, [state.callActive])

      useEffect(() => {
        if (!quickKeypadMode || !state.keypadMode || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
        const onKeyDown = event => {
          if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
          if (event.target instanceof Element && /^(INPUT|TEXTAREA|SELECT)$/u.test(event.target.tagName)) return
          if (event.key !== '1' && event.key !== '2') return
          event.preventDefault()
          submitQuickKey(event.key === '1' ? 'confirm' : 'cancel')
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [quickKeypadMode, state.keypadMode, state.phase, state.muted, state.autoInterrupt, state.holding])

      const saveProfile = () => {
        const normalized = normalizeProfile(profile)
        if (normalized === null) {
          setProfileError(t('profile.invalid'))
          setSaved(false)
          return null
        }
        const normalizedGreeting = normalizeGreetingSettings(greeting)
        const stored = writePersonaCallProfile(storage, normalized) && writeGreetingSettings(storage, normalizedGreeting)
        setGreeting(normalizedGreeting)
        setProfile(normalized)
        setProfileError(stored ? null : t('profile.saveFailed'))
        setSaved(stored)
        return normalized
      }

      const currentOpening = (personaId = selectedPersonaId) => {
        const normalized = normalizeGreetingSettings(greeting)
        if (!normalized.enabled) return null
        if (normalized.mode === 'generated') return { mode: 'generated' }
        const line = normalized.lines[greetingKeyFor(personaId)] ?? ''
        return { mode: 'preset', text: line.length > 0 ? line : t('greeting.defaultLine') }
      }

      const startCall = async (targetPersonaId = selectedPersonaId) => {
        setSaved(false)
        const normalized = normalizeProfile(profile)
        if (normalized === null) {
          setProfileError(t('profile.invalid'))
          return
        }
        writePersonaCallProfile(storage, normalized)
        writeGreetingSettings(storage, normalizeGreetingSettings(greeting))
        setProfile(normalized)
        setProfileError(null)
        setRecordError(null)
        setRecordNotice(null)
        const selected = workbench.personas.find(item => item.id === targetPersonaId) ?? null
        let personaSnapshot = null
        if (selected !== null) {
          try {
            personaSnapshot = await api.getPersona(selected.id)
          } catch (error) {
            setProfileError(describeCallError(t, error))
            return
          }
        }
        setSelectedPersonaId(targetPersonaId)
        writeSelectedWorkbenchPersonaId(storage, targetPersonaId)
        const voice = supportedPersonaVoice(personaSnapshot) ?? normalized.voice
        const callProfile = { ...normalized, name: personaSnapshot?.name ?? normalized.name, voice }
        const personaSource = personaSnapshot ? { id: personaSnapshot.id, name: personaSnapshot.name, revision: personaSnapshot.revision } : null
        callMetaRef.current = { profileName: callProfile.name, voice, startedAt: new Date().toISOString() }
        try {
          await call.start(callProfile, {
            lookup: personaSnapshot ? false : lookup, autoInterrupt,
            personaContext: personaSnapshot?.contextText ?? null, personaSource,
            personaAvatar: normalizePersonaAvatar(personaSnapshot?.avatar),
            opening: currentOpening(targetPersonaId),
          })
          if (!call.getSnapshot().callActive) setLookup(false)
        } catch (error) {
          setProfileError(describeCallError(t, error))
        }
      }

      const handleRestart = async () => {
        const normalized = normalizeProfile(profile)
        if (normalized === null) return
        const selected = workbench.personas.find(item => item.id === selectedPersonaId) ?? null
        let personaSnapshot = null
        if (selected !== null) {
          try { personaSnapshot = await api.getPersona(selected.id) } catch (error) { setProfileError(describeCallError(t, error)); return }
        }
        const voice = supportedPersonaVoice(personaSnapshot) ?? normalized.voice
        const callProfile = { ...normalized, name: personaSnapshot?.name ?? normalized.name, voice }
        const personaSource = personaSnapshot ? { id: personaSnapshot.id, name: personaSnapshot.name, revision: personaSnapshot.revision } : null
        callMetaRef.current = { profileName: callProfile.name, voice, startedAt: new Date().toISOString() }
        void call.restart(callProfile, {
          lookup: personaSnapshot ? false : state.lookup, autoInterrupt: state.autoInterrupt,
          personaContext: personaSnapshot?.contextText ?? null, personaSource,
          personaAvatar: normalizePersonaAvatar(personaSnapshot?.avatar),
          opening: currentOpening(selectedPersonaId),
        })
      }

      const handleHangup = () => {
        const snapshot = call.getSnapshot()
        const meta = callMetaRef.current
        const draft = createCallRecord({
          profileName: meta.profileName ?? profile.name,
          voice: meta.voice ?? profile.voice,
          lookup: snapshot.lookup,
          messages: snapshot.messages,
          startedAt: meta.startedAt,
          endedAt: new Date().toISOString(),
          personaSource: snapshot.personaSource ?? null,
        })
        if (draft !== null) {
          setEndedDraft(draft)
          setExpandedId(draft.id)
        }
        call.hangup()
        setLookup(false)
        setRecordError(null)
        setRecordNotice(null)
      }

      const changeAutoInterrupt = enabled => {
        const next = enabled === true
        setAutoInterrupt(next)
        if (call.getSnapshot().callActive) call.setAutoInterrupt(next)
      }

      const saveDraft = () => {
        if (endedDraft === null) return
        if (recordsRef.current.length >= MAX_SAVED_RECORDS) {
          setRecordError(formatCallText(t, 'records.full', { max: MAX_SAVED_RECORDS }))
          return
        }
        const savedRecord = { ...endedDraft, savedAt: new Date().toISOString() }
        const next = [savedRecord, ...recordsRef.current]
        if (!writeCallRecords(storage, next)) {
          setRecordError(t('records.saveFailed'))
          return
        }
        setRecords(next)
        setEndedDraft(null)
        setIdleTab('records')
        setExpandedId(savedRecord.id)
        setRecordQuery('')
        setRenamingId(null)
        setRecordError(null)
        setRecordNotice(t('records.saved'))
      }

      const discardDraft = () => {
        setEndedDraft(null)
        setExpandedId(null)
        setRecordError(null)
        setRecordNotice(null)
      }

      const pressDialKey = key => {
        setProfileError(null)
        if (key === '*') {
          setDialInput(current => current.slice(0, -1))
          return
        }
        if (key === '#') {
          const service = call.getSnapshot().service
          if (dialing && dialMatch !== null && service?.status === 'ready' && service.credentialReady === true) {
            void startCall(dialMatch.personaId)
          }
          return
        }
        if (/^[0-9]$/u.test(key)) {
          setDialInput(current => appendDialQuery(current, key))
        }
      }

      const placeCall = () => {
        if (dialing) {
          if (dialMatch === null) return
          void startCall(dialMatch.personaId)
          return
        }
        void startCall(selectedPersonaId)
      }

      const deleteRecord = id => {
        if (summaryBusyId === id) {
          summaryAbortRef.current?.abort()
          summaryAbortRef.current = null
          setSummaryBusyId(null)
        }
        const next = recordsRef.current.filter(record => record.id !== id)
        if (!writeCallRecords(storage, next)) {
          setRecordError(t('records.saveFailed'))
          return
        }
        setRecords(next)
        setDeleteConfirmId(null)
        if (expandedId === id) setExpandedId(null)
        if (renamingId === id) setRenamingId(null)
        setRecordError(null)
        setRecordNotice(null)
      }

      const copyRecord = async record => {
        const ok = await copyCallRecordText(formatRecordTranscript(record))
        setRecordError(ok ? null : t('records.copyFailed'))
        setRecordNotice(ok ? t('records.copied') : null)
      }

      const startRename = record => {
        if (summaryBusyId !== null) return
        setRenamingId(record.id)
        setRenameDraft(effectiveRecordTitle(record))
        setDeleteConfirmId(null)
        setRecordError(null)
        setRecordNotice(null)
      }

      const cancelRename = () => {
        setRenamingId(null)
        setRenameDraft('')
      }

      const commitRename = record => {
        if (summaryBusyId !== null) return
        const next = renameCallRecord(recordsRef.current, record.id, renameDraft)
        if (next === null) {
          setRecordError(t('records.renameFailed'))
          return
        }
        if (!writeCallRecords(storage, next)) {
          setRecordError(t('records.renameFailed'))
          return
        }
        setRecords(next)
        setRenamingId(null)
        setRenameDraft('')
        setRecordError(null)
        setRecordNotice(t('records.renamed'))
      }

      const exportRecordBackup = () => {
        const snapshot = recordsRef.current
        const text = serializeRecordBackup(snapshot)
        if (text === null) {
          setRecordNotice(null)
          setRecordError(t('records.exportEmpty'))
          return
        }
        let href = null
        try {
          if (typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof document === 'undefined') {
            throw new Error('download unavailable')
          }
          const blob = new Blob([text], { type: 'application/json;charset=utf-8' })
          href = URL.createObjectURL(blob)
          const time = new Date()
          const pad = value => String(value).padStart(2, '0')
          const stamp = `${time.getFullYear()}${pad(time.getMonth() + 1)}${pad(time.getDate())}-${pad(time.getHours())}${pad(time.getMinutes())}`
          const link = document.createElement('a')
          link.href = href
          link.download = `persona-call-records-${stamp}.json`
          link.style.display = 'none'
          document.body.appendChild(link)
          link.click()
          link.remove()
          setRecordError(null)
          setRecordNotice(formatCallText(t, 'records.exported', { count: snapshot.length }))
        } catch {
          setRecordNotice(null)
          setRecordError(t('records.exportFailed'))
        } finally {
          if (href !== null) setTimeout(() => URL.revokeObjectURL(href), 1000)
        }
      }

      const openImportPicker = () => {
        if (summaryBusyId !== null || importBusy) return
        setRecordError(null)
        setRecordNotice(null)
        recordImportInputRef.current?.click()
      }

      const importErrorText = reason => {
        const key = {
          'invalid-json': 'records.importInvalidJson',
          'too-large': 'records.importTooLarge',
          format: 'records.importBadFormat',
          version: 'records.importBadVersion',
          records: 'records.importMissingRecords',
          empty: 'records.importEmpty',
          'too-many': 'records.importTooMany',
          record: 'records.importInvalidRecord',
          'duplicate-id': 'records.importDuplicateId',
        }[reason]
        return t(key ?? 'records.importInvalid')
      }

      const handleImportFile = async event => {
        const input = event.target
        const file = input?.files?.[0]
        if (file === undefined || file === null || importBusy) return
        input.value = ''
        if (summaryBusyId !== null) {
          setRecordError(t('records.importBusy'))
          return
        }
        setRecordError(null)
        setRecordNotice(null)
        if (file.size > MAX_RECORD_BACKUP_BYTES) {
          setImportPreview(null)
          setImportConfirmReplace(false)
          setRecordError(t('records.importTooLarge'))
          return
        }
        setImportBusy(true)
        try {
          const text = await file.text()
          const parsed = parseRecordBackup(text)
          if (!parsed.ok) {
            setImportPreview(null)
            setImportConfirmReplace(false)
            setRecordError(importErrorText(parsed.reason))
            return
          }
          setImportPreview({ filename: String(file.name || 'backup.json').slice(0, 120), backup: parsed.backup })
          setImportConfirmReplace(false)
        } catch {
          setImportPreview(null)
          setImportConfirmReplace(false)
          setRecordError(t('records.importReadFailed'))
        } finally {
          setImportBusy(false)
        }
      }

      const applyImport = mode => {
        if (importPreview === null || importBusy) return
        if (summaryBusyId !== null) {
          setRecordError(t('records.importBusy'))
          return
        }
        const imported = importPreview.backup.records
        let next
        let notice
        if (mode === 'merge') {
          const merged = mergeImportedRecords(recordsRef.current, imported)
          if (!merged.ok) {
            setRecordError(formatCallText(t, 'records.importLimit', { max: MAX_SAVED_RECORDS }))
            return
          }
          if (merged.added === 0) {
            setImportPreview(null)
            setImportConfirmReplace(false)
            setRecordError(null)
            setRecordNotice(t('records.importNoNew'))
            return
          }
          next = merged.records
          notice = formatCallText(t, 'records.importMerged', { added: merged.added, skipped: merged.skipped })
        } else {
          next = imported.map(record => ({ ...record }))
          notice = formatCallText(t, 'records.importReplaced', { count: next.length })
        }
        if (!writeCallRecords(storage, next)) {
          setRecordError(t('records.importSaveFailed'))
          return
        }
        setRecords(next)
        setImportPreview(null)
        setImportConfirmReplace(false)
        setRecordQuery('')
        setRenamingId(null)
        setRenameDraft('')
        setExpandedId(null)
        setDeleteConfirmId(null)
        setRecordError(null)
        setRecordNotice(notice)
      }

      const generateSummary = async record => {
        if (summaryBusyId !== null || summaryAbortRef.current !== null) return
        summaryAbortRef.current?.abort()
        const controller = new AbortController()
        summaryAbortRef.current = controller
        setSummaryBusyId(record.id)
        setRecordError(null)
        setRecordNotice(null)
        try {
          const result = await api.summarize({
            personaName: record.personaName,
            messages: record.messages.map(message => ({ role: message.role, text: message.text })),
          }, { signal: controller.signal })
          const summary = normalizeSummaryText(result.summary)
          if (summary === null) throw callError('invalid-response', 502)
          const latest = recordsRef.current
          const next = saveRecordSummary(latest, record.id, summary, new Date().toISOString())
          if (next === null) return
          if (!writeCallRecords(storage, next)) {
            setRecordError(t('records.saveFailed'))
            return
          }
          setRecords(next)
          setRecordNotice(t('records.summarySaved'))
        } catch (error) {
          if (!controller.signal.aborted) setRecordError(describeCallError(t, error))
        } finally {
          if (summaryAbortRef.current === controller) {
            summaryAbortRef.current = null
            setSummaryBusyId(null)
          }
        }
      }

      const errorBanner = message => message === null ? null : h('div', { className: 'pc-error', role: 'alert' },
        h('strong', null, t('call.errorTitle')),
        h('p', null, message))

      const compactHeader = layout.narrow || layout.short
      const header = h('header', { className: 'pc-header pc-headerCompact' },
        h('div', null,
          h('h1', null, t('page.title')),
          compactHeader ? null : h('p', { className: 'pc-subtitle' }, t('page.subtitle'))),
        compactHeader ? null : h('span', { className: 'pc-badge' }, `v${__PLUGIN_VERSION__}`))

      const renderMessageNode = (message, key, personaName) => {
        const citations = Array.isArray(message.citations) ? message.citations : []
        const sourcesOpen = openSourceKeys[key] === true
        const bubbleState = message.status === 'streaming'
          ? ' pc-bubble-streaming'
          : message.status === 'interrupted' ? ' pc-bubble-interrupted' : ''
        return h('div', { key, className: `pc-message pc-message-${message.role}` },
          h('div', { className: 'pc-messageAuthor' }, message.role === 'user' ? t('call.you') : personaName),
          h('div', { className: `pc-bubble${bubbleState}` }, message.text),
          message.role === 'assistant' && message.status === 'interrupted'
            ? h('div', { className: 'pc-messageNote' }, t('call.interruptedNote'))
            : null,
          message.role === 'assistant' && citations.length > 0
            ? h('div', { className: 'pc-sources' },
              h('button', {
                type: 'button', className: 'pc-sourcesToggle', 'aria-expanded': sourcesOpen,
                onClick: () => setOpenSourceKeys(previous => ({ ...previous, [key]: !previous[key] })),
              }, formatCallText(t, 'call.sourcesCount', { count: citations.length })),
              sourcesOpen
                ? h('div', { className: 'pc-sourcesList' }, citations.map((source, index) => h('a', {
                  key: source.url, className: 'pc-sourceLink', href: source.url, target: '_blank', rel: 'noopener noreferrer',
                }, `${index + 1}. ${source.title}`)))
                : null)
            : null)
      }

      const renderPresence = (visual, avatar, name, extraClass = '') => {
        const usableAvatar = !avatarFailed && typeof avatar === 'string' && avatar.length > 0
        return h('div', { className: `pc-presence pc-presence-${visual} ${extraClass}`.trim(), 'aria-hidden': true },
          h('span', { className: 'pc-presenceHalo' }),
          usableAvatar
            ? h('img', {
              className: 'pc-presenceAvatar', src: avatar, alt: '', draggable: false,
              onError: () => setAvatarFailed(true),
            })
            : h('span', { className: 'pc-presenceInitial' }, Array.from(name || '')[0] ?? '·'))
      }

      const renderRecordCard = (record, draft = false) => {
        const expanded = draft || expandedId === record.id
        const busy = summaryBusyId === record.id
        const displayTitle = draft ? t('records.draftTitle') : effectiveRecordTitle(record)
        const isRenaming = !draft && renamingId === record.id
        const meta = []
        if (!draft && displayTitle !== record.personaName) meta.push(formatCallText(t, 'records.originalPersona', { name: record.personaName }))
        meta.push(
          formatCallText(t, 'records.voice', { voice: t(`voice.${record.voice}`) }),
          formatRecordTime(draft ? record.endedAt : record.savedAt ?? record.endedAt),
          formatCallText(t, 'records.turnCount', { count: Math.floor(record.messages.length / 2) }),
        )
        if (record.lookup) meta.push(t('records.lookupOn'))
        const actions = []
        if (draft) {
          actions.push(h('button', { key: 'save', type: 'button', className: 'pc-button pc-button-primary pc-buttonSmall', onClick: saveDraft }, t('records.save')))
          actions.push(h('button', { key: 'discard', type: 'button', className: 'pc-button pc-buttonSmall', onClick: discardDraft }, t('records.discard')))
        } else {
          actions.push(h('button', {
            key: 'view', type: 'button', className: 'pc-button pc-buttonSmall', 'aria-expanded': expanded,
            onClick: () => setExpandedId(expanded ? null : record.id),
          }, t(expanded ? 'records.hide' : 'records.view')))
          if (!isRenaming) {
            actions.push(h('button', {
              key: 'rename', type: 'button', className: 'pc-button pc-buttonSmall', disabled: busy || summaryBusyId !== null,
              onClick: () => startRename(record),
            }, t('records.rename')))
          }
          actions.push(h('button', { key: 'copy', type: 'button', className: 'pc-button pc-buttonSmall', onClick: () => { void copyRecord(record) } }, t('records.copy')))
          actions.push(h('button', {
            key: 'summary', type: 'button', className: 'pc-button pc-buttonSmall', disabled: busy,
            onClick: () => { void generateSummary(record) },
          }, busy ? t('records.generating') : t(record.summary ? 'records.regenerateSummary' : 'records.generateSummary')))
          if (deleteConfirmId === record.id) {
            actions.push(h('button', { key: 'confirm-delete', type: 'button', className: 'pc-button pc-button-danger pc-buttonSmall', disabled: busy || summaryBusyId !== null, onClick: () => deleteRecord(record.id) }, t('records.confirmDelete')))
            actions.push(h('button', { key: 'cancel-delete', type: 'button', className: 'pc-button pc-buttonSmall', onClick: () => setDeleteConfirmId(null) }, t('records.cancel')))
          } else {
            actions.push(h('button', { key: 'delete', type: 'button', className: 'pc-button pc-button-danger pc-buttonSmall', disabled: busy || summaryBusyId !== null, onClick: () => setDeleteConfirmId(record.id) }, t('records.delete')))
          }
        }
        return h('article', { key: record.id, className: `pc-record${draft ? ' pc-recordDraft' : ''}` },
          h('div', { className: 'pc-recordHead' },
            h('div', null,
              isRenaming
                ? h('form', {
                  className: 'pc-recordRename',
                  onSubmit: event => {
                    event.preventDefault()
                    commitRename(record)
                  },
                },
                h('label', { className: 'pc-srOnly', htmlFor: `pc-rename-${record.id}` }, t('records.renameLabel')),
                h('div', { className: 'pc-recordRenameRow' },
                  h('input', {
                    id: `pc-rename-${record.id}`, className: 'pc-recordRenameInput', type: 'text', value: renameDraft,
                    maxLength: MAX_RECORD_TITLE_CHARS, autoComplete: 'off', autoFocus: true,
                    'aria-describedby': `pc-rename-hint-${record.id}`, disabled: summaryBusyId !== null,
                    onChange: event => setRenameDraft(event.target.value),
                    onKeyDown: event => {
                      if (event.key === 'Enter' && (event.nativeEvent?.isComposing || event.isComposing)) {
                        event.preventDefault()
                      } else if (event.key === 'Escape') {
                        event.preventDefault()
                        cancelRename()
                      }
                    },
                  }),
                  h('button', { type: 'submit', className: 'pc-button pc-button-primary pc-buttonSmall', disabled: summaryBusyId !== null }, t('records.renameSave')),
                  h('button', { type: 'button', className: 'pc-button pc-buttonSmall', onClick: cancelRename }, t('records.cancel'))),
                h('p', { className: 'pc-recordRenameHint', id: `pc-rename-hint-${record.id}` }, t('records.renameHint')))
                : h('div', { className: 'pc-recordTitle' }, displayTitle),
              h('div', { className: 'pc-recordMeta' }, meta.join(' · ')))),
          record.summary ? h('p', { className: 'pc-recordSummary' }, record.summary) : null,
          expanded ? h('div', { className: 'pc-recordMessages' }, record.messages.map((message, index) => renderMessageNode(message, `${record.id}-${index}`, record.personaName))) : null,
          h('div', { className: 'pc-recordActions' }, actions))
      }

      const filteredRecords = filterCallRecords(records, recordQuery)
      const importOverlap = importPreview === null ? 0 : importPreview.backup.records.filter(record => records.some(item => item.id === record.id)).length
      const mergePreview = importPreview === null ? null : mergeImportedRecords(records, importPreview.backup.records)
      const recordsSection = h('section', { className: 'pc-card pc-recordsSection', 'aria-labelledby': 'pc-records-heading' },
        h('div', { className: 'pc-recordHead' },
          h('div', null,
            h('h2', { id: 'pc-records-heading' }, t('records.heading')),
            h('p', { className: 'pc-hint' }, t('records.hint')),
            h('p', { className: 'pc-hint' }, t('records.summaryHint'))),
          h('span', { className: 'pc-badge' }, formatCallText(t, 'records.count', { count: records.length, max: MAX_SAVED_RECORDS }))),
        h('div', { className: 'pc-recordToolbar' },
          h('div', { className: 'pc-recordSearchBox' },
            h('label', { className: 'pc-srOnly', htmlFor: 'pc-record-search' }, t('records.searchLabel')),
            h('input', {
              id: 'pc-record-search', type: 'search', className: 'pc-recordSearch', value: recordQuery,
              maxLength: 100, autoComplete: 'off', placeholder: t('records.searchPlaceholder'),
              onChange: event => {
                setRecordQuery(event.target.value)
                setRecordNotice(null)
                setRecordError(null)
              },
            }),
            recordQuery.length > 0
              ? h('button', {
                type: 'button', className: 'pc-recordSearchClear', title: t('records.clearSearch'),
                'aria-label': t('records.clearSearch'),
                onClick: () => {
                  setRecordQuery('')
                  setRecordNotice(null)
                  setRecordError(null)
                },
              }, '×')
              : null),
          h('div', { className: 'pc-recordToolbarActions' },
            h('button', {
              type: 'button', className: 'pc-button pc-buttonSmall', disabled: records.length === 0,
              onClick: exportRecordBackup,
            }, t('records.exportBackup')),
            h('button', {
              type: 'button', className: 'pc-button pc-buttonSmall', disabled: summaryBusyId !== null || importBusy,
              onClick: openImportPicker,
            }, importBusy ? t('records.readingBackup') : t('records.importBackup')),
            h('input', {
              ref: recordImportInputRef, type: 'file', accept: '.json,application/json', className: 'pc-srOnly',
              tabIndex: -1, 'aria-hidden': true,
              onChange: event => { void handleImportFile(event) },
            }))),
        records.length > 0
          ? h('div', { className: 'pc-recordSearchStatus', role: 'status', 'aria-live': 'polite' },
            recordQuery.trim().length > 0
              ? formatCallText(t, 'records.searchResults', { count: filteredRecords.length, total: records.length })
              : formatCallText(t, 'records.exportHint', { count: records.length }))
          : null,
        recordNotice ? h('div', { className: 'pc-recordNotice', role: 'status' }, recordNotice) : null,
        recordError ? h('div', { className: 'pc-recordError', role: 'alert' }, recordError) : null,
        importPreview !== null
          ? h('div', { className: 'pc-recordImport', role: 'region', 'aria-label': t('records.importPreview') },
            h('div', { className: 'pc-recordImportHead' },
              h('strong', null, formatCallText(t, 'records.importFile', { name: importPreview.filename })),
              h('button', {
                type: 'button', className: 'pc-recordSearchClear', title: t('records.cancelImport'), 'aria-label': t('records.cancelImport'),
                disabled: importBusy, onClick: () => { setImportPreview(null); setImportConfirmReplace(false) },
              }, '×')),
            h('p', { className: 'pc-recordImportMeta' }, formatCallText(t, 'records.importMeta', { count: importPreview.backup.records.length, overlap: importOverlap })),
            h('p', { className: 'pc-hint' }, t('records.importPlainWarning')),
            mergePreview !== null && !mergePreview.ok
              ? h('p', { className: 'pc-recordError', role: 'alert' }, formatCallText(t, 'records.importLimit', { max: MAX_SAVED_RECORDS }))
              : null,
            summaryBusyId !== null ? h('p', { className: 'pc-hint' }, t('records.importBusy')) : null,
            importConfirmReplace
              ? h('div', { className: 'pc-recordImportConfirm' },
                h('p', null, formatCallText(t, 'records.importReplaceConfirm', { incoming: importPreview.backup.records.length, current: records.length })),
                h('div', { className: 'pc-recordImportActions' },
                  h('button', {
                    type: 'button', className: 'pc-button pc-button-danger pc-buttonSmall', disabled: importBusy || summaryBusyId !== null,
                    onClick: () => applyImport('replace'),
                  }, t('records.replaceConfirmButton')),
                  h('button', {
                    type: 'button', className: 'pc-button pc-buttonSmall', disabled: importBusy,
                    onClick: () => setImportConfirmReplace(false),
                  }, t('records.cancel'))))
              : h('div', { className: 'pc-recordImportActions' },
                h('button', {
                  type: 'button', className: 'pc-button pc-button-primary pc-buttonSmall',
                  disabled: importBusy || summaryBusyId !== null || mergePreview === null || !mergePreview.ok,
                  onClick: () => applyImport('merge'),
                }, formatCallText(t, 'records.importMergeButton', { added: mergePreview?.ok === true ? mergePreview.added : 0 })),
                h('button', {
                  type: 'button', className: 'pc-button pc-button-danger pc-buttonSmall', disabled: importBusy || summaryBusyId !== null,
                  onClick: () => setImportConfirmReplace(true),
                }, t('records.importReplaceButton')),
                h('button', {
                  type: 'button', className: 'pc-button pc-buttonSmall', disabled: importBusy,
                  onClick: () => { setImportPreview(null); setImportConfirmReplace(false) },
                }, t('records.cancel'))))
          : null,
        records.length === 0
          ? h('p', { className: 'pc-hint pc-recordsEmpty' }, t('records.empty'))
          : filteredRecords.length === 0
            ? h('div', { className: 'pc-recordNoMatches' },
              h('p', { className: 'pc-hint' }, t('records.noMatches')),
              h('button', { type: 'button', className: 'pc-button pc-buttonSmall', onClick: () => { setRecordQuery(''); setRecordNotice(null); setRecordError(null) } }, t('records.clearSearch')))
            : h('div', { className: 'pc-recordList' }, filteredRecords.map(record => renderRecordCard(record))))

      const renderKeypadGrid = (mode, onKey, firstKeyRef = null) => {
        const dialMode = mode === 'dial'
        return h('div', {
          className: `pc-keypadGrid pc-keypadGrid-${mode}`, role: 'group',
          'aria-label': t(dialMode ? 'keypad.dialGrid' : 'keypad.inputGrid'),
        }, KEYPAD_ROWS.flatMap(row => row.map(key => h('button', {
          key, type: 'button', className: `pc-keyButton${dialMode ? ' pc-keyButtonDial' : ''}`,
          ref: firstKeyRef !== null && key === '1' ? firstKeyRef : undefined,
          'aria-label': key === '*'
            ? t(dialMode ? 'keypad.starBackspace' : 'keypad.star')
            : key === '#' ? t(dialMode ? 'keypad.hashCall' : 'keypad.hash')
              : dialMode && KEYPAD_LETTERS[key] ? `${key} ${KEYPAD_LETTERS[key]}`
                : dialMode && key === '0' ? `${key} ${t('keypad.localZero')}` : key,
          onClick: () => onKey(key),
        },
        h('span', { className: 'pc-keyMain', 'aria-hidden': true }, key),
        dialMode ? h('span', { className: 'pc-keySub', 'aria-hidden': true },
          key === '*' ? t('keypad.backspaceShort')
            : key === '#' ? t('keypad.callShort')
              : KEYPAD_LETTERS[key] ?? (key === '0' ? t('keypad.localZero') : '')) : null))))
      }

      if (!state.callActive && endedDraft !== null) {
        const draftCard = renderRecordCard(endedDraft, true)
        return h('div', {
          ref: pageRef, className: 'pc-page pc-pageIdle', 'data-testid': 'persona-call-page',
          'data-layout-width': layout.narrow ? 'narrow' : 'wide',
          'data-layout-height': layout.short ? 'compact' : 'regular',
        },
          h('style', null, CALL_CSS),
          h('div', { className: 'pc-content pc-reviewContent' },
            header,
            h('div', { className: 'pc-reviewHero' },
              h('div', { className: 'pc-dialKicker' }, t('page.title')),
              h('h2', { className: 'pc-reviewTitle' }, t('records.draftTitle')),
              h('p', { className: 'pc-heroSub' }, t('records.draftHint'))),
            recordError ? h('div', { className: 'pc-recordError', role: 'alert' }, recordError) : null,
            h('div', { className: 'pc-recordList' }, draftCard)))
      }

      if (!state.callActive) {
        const service = state.service
        const checking = service.status === 'idle' || service.status === 'checking'
        const ready = service.status === 'ready' && service.credentialReady === true
        const failed = service.status === 'error'
        const credentialText = checking
          ? t('preflight.credentialLoading')
          : failed
            ? t('preflight.credentialCheckFailed')
            : ready
              ? t('preflight.credentialReady')
              : t('preflight.credentialMissing')
        const dotClass = checking ? '' : ready ? ' pc-statusDot-ok' : ' pc-statusDot-bad'
        const visibleError = profileError ?? (state.error ? describeCallError(t, state.error) : null)
        const selectedWorkbenchPersona = workbench.personas.find(item => item.id === selectedPersonaId) ?? null
        const selectedWorkbenchVoice = supportedPersonaVoice(selectedWorkbenchPersona)
        const effectiveVoice = selectedWorkbenchVoice ?? profile.voice
        const workbenchSelected = selectedWorkbenchPersona !== null
        const dialedWorkbench = dialing && dialMatch?.kind === 'workbench' ? dialMatch.persona : null
        const heroWorkbench = dialing ? dialedWorkbench : selectedWorkbenchPersona
        const heroVoice = supportedPersonaVoice(heroWorkbench) ?? profile.voice
        const voiceText = t(`voice.${heroVoice}`)
        const compactDial = layout.narrow || layout.short
        const displayName = dialing
          ? (dialMatch === null ? t('keypad.dialing') : dialMatch.kind === 'workbench' ? dialMatch.persona.name : profile.name)
          : selectedWorkbenchPersona?.name ?? profile.name
        const effectiveLookup = lookup && heroWorkbench === null
        const greetingKey = greetingKeyFor(selectedPersonaId)
        const greetingRoleName = selectedWorkbenchPersona?.name ?? profile.name
        const setGreetingLine = value => {
          setGreeting({ ...greeting, version: 2, lines: { ...greeting.lines, [greetingKey]: value } })
          setSaved(false)
        }
        const profileCard = h('section', { className: 'pc-card', 'aria-labelledby': 'pc-profile-heading' },
          h('h2', { id: 'pc-profile-heading' }, t('profile.heading')),
          workbench.available && workbench.personas.length > 0
            ? h('div', null,
              h('div', { className: 'pc-field' },
                h('label', { htmlFor: 'pc-workbench-persona' }, t('workbench.selectLabel')),
                h('select', {
                  id: 'pc-workbench-persona', className: 'pc-input', value: selectedPersonaId,
                  onChange: event => {
                    const id = event.target.value
                    setSelectedPersonaId(id)
                    writeSelectedWorkbenchPersonaId(storage, id)
                    setDialInput('')
                    setProfileError(null)
                    if (id !== '') {
                      setLookup(false)
                    }
                  },
                },
                h('option', { value: '' }, t('workbench.localOption')),
                workbench.personas.map(persona => h('option', { key: persona.id, value: persona.id }, `${persona.name} · ${t('workbench.revisionShort', { revision: persona.revision })}`))),
                h('p', { className: 'pc-hint' }, t('workbench.hint'))),
              selectedWorkbenchPersona !== null
                ? selectedWorkbenchVoice !== null
                  ? h('p', { className: 'pc-hint' }, t('workbench.voiceApplied'))
                  : h('p', { className: 'pc-hint pc-recordError' }, t('workbench.voiceFallback'))
                : null)
            : workbench.status === 'ready'
              ? h('p', { className: 'pc-hint' }, t('workbench.unavailable'))
              : null,
          h('div', { className: 'pc-field' },
            h('label', { htmlFor: 'pc-profile-name' }, t('profile.name')),
            h('input', {
              id: 'pc-profile-name', className: 'pc-input', type: 'text', maxLength: MAX_PROFILE_NAME,
              value: profile.name, placeholder: t('profile.namePlaceholder'), autoComplete: 'off',
              onChange: event => { setProfile({ ...profile, name: event.target.value }); setSaved(false) },
            })),
          h('div', { className: 'pc-field' },
            h('label', { htmlFor: 'pc-profile-instruction' }, t('profile.instruction')),
            h('textarea', {
              id: 'pc-profile-instruction', className: 'pc-input', maxLength: MAX_PROFILE_INSTRUCTION,
              value: profile.instruction, placeholder: t('profile.instructionPlaceholder'),
              onChange: event => { setProfile({ ...profile, instruction: event.target.value }); setSaved(false) },
            })),
          h('div', { className: 'pc-field' },
            h('label', { htmlFor: 'pc-profile-voice' }, t('profile.voice')),
            h('select', {
              id: 'pc-profile-voice', className: 'pc-input', value: effectiveVoice, disabled: selectedWorkbenchVoice !== null,
              onChange: event => { setProfile({ ...profile, voice: event.target.value }); setSaved(false) },
            }, VOICES.map(voice => h('option', { key: voice, value: voice }, t(`voice.${voice}`))))),
          h('div', { className: 'pc-field pc-greetingField' },
            h('label', { className: 'pc-lookup', htmlFor: 'pc-greeting-enabled' },
              h('input', {
                id: 'pc-greeting-enabled', type: 'checkbox', checked: greeting.enabled,
                onChange: event => { setGreeting({ ...greeting, enabled: event.target.checked }); setSaved(false) },
              }),
              h('span', { className: 'pc-lookupBody' },
                h('span', { className: 'pc-lookupTitle' }, t('greeting.label')),
                h('p', { className: 'pc-hint' }, t('greeting.enableHint')))),
            greeting.enabled
              ? h('div', { className: 'pc-greetingLine' },
                h('label', { htmlFor: 'pc-greeting-mode' }, t('greeting.modeLabel')),
                h('select', {
                  id: 'pc-greeting-mode', className: 'pc-input', value: greeting.mode,
                  onChange: event => { setGreeting({ ...greeting, version: 2, mode: event.target.value === 'generated' ? 'generated' : 'preset' }); setSaved(false) },
                },
                h('option', { value: 'preset' }, t('greeting.modePreset')),
                h('option', { value: 'generated' }, t('greeting.modeGenerated'))),
                greeting.mode === 'generated'
                  ? h('p', { className: 'pc-hint' }, t('greeting.generatedHint', { name: greetingRoleName }))
                  : h('div', { className: 'pc-greetingLine' },
                    h('label', { htmlFor: 'pc-greeting-line' }, t('greeting.lineForRole', { name: greetingRoleName })),
                    h('input', {
                      id: 'pc-greeting-line', className: 'pc-input', type: 'text', maxLength: MAX_GREETING_CHARS,
                      value: greeting.lines[greetingKey] ?? '', placeholder: t('greeting.defaultLine'), autoComplete: 'off',
                      onChange: event => setGreetingLine(event.target.value),
                    }),
                    h('p', { className: 'pc-hint' }, t('greeting.hint'))))
              : null),
          h('div', { className: 'pc-actions' },
            h('button', { type: 'button', className: 'pc-button', onClick: saveProfile }, t('profile.save')),
            saved ? h('span', { className: 'pc-saved', role: 'status' }, t('profile.saved')) : null),
          h('p', { className: 'pc-hint' }, t('profile.hint')))
        const preflightCard = h('section', { className: 'pc-card', 'aria-labelledby': 'pc-preflight-heading' },
          h('h2', { id: 'pc-preflight-heading' }, t('preflight.heading')),
          h('div', { className: 'pc-notice' }, h('p', null, t(effectiveLookup ? 'preflight.scopeOn' : 'preflight.scopeOff'))),
          h('label', { className: 'pc-lookup' },
            h('input', {
              type: 'checkbox', checked: effectiveLookup, disabled: heroWorkbench !== null,
              onChange: event => setLookup(event.target.checked),
            }),
            h('span', { className: 'pc-lookupBody' },
              h('span', { className: 'pc-lookupTitle' }, t('lookup.label')),
              h('p', { className: 'pc-hint' }, t('lookup.hint')),
              h('p', { className: 'pc-hint' }, t('lookup.cost')))),
          h('label', { className: 'pc-lookup' },
            h('input', {
              type: 'checkbox', checked: autoInterrupt,
              onChange: event => changeAutoInterrupt(event.target.checked),
            }),
            h('span', { className: 'pc-lookupBody' },
              h('span', { className: 'pc-lookupTitle' }, t('voiceAuto.label')),
              h('p', { className: 'pc-hint' }, t('voiceAuto.hint')))),
          h('p', { className: 'pc-hint' }, t('call.voiceNote')),
          h('p', { className: 'pc-hint' }, t('preflight.cloud')),
          h('p', { className: 'pc-hint' }, t('profile.hint')))
        const t9Found = t9Matches.length > 0
        const dialCallLabel = dialing
          ? dialMatch !== null ? formatCallText(t, 'keypad.callTarget', { name: displayName })
            : t9Found ? t('keypad.t9Choose') : t('keypad.noMatch')
          : t('start')
        const chooseT9Contact = contact => {
          setProfileError(null)
          setDialInput(contact.extension)
          setTimeout(() => callButtonRef.current?.focus?.(), 0)
        }
        const dialer = h('div', { className: 'pc-dialer' },
          h('div', { className: 'pc-dialContact' },
            renderPresence('idle', previewAvatar, displayName, 'pc-presenceDial'),
            h('div', { className: 'pc-dialContactText' },
              h('div', { className: 'pc-dialKicker' }, t('dial.whatItIs')),
              h('h2', { className: 'pc-dialName' }, displayName),
              h('div', { className: 'pc-chips' },
                h('span', { className: 'pc-chip' }, compactDial ? t(heroVoice === 'tide' ? 'voice.tideShort' : 'voice.stellaShort') : voiceText),
                heroWorkbench !== null ? h('span', { className: 'pc-chip pc-chipOn' }, t(compactDial ? 'workbench.chipShort' : 'workbench.chip', { revision: heroWorkbench.revision })) : null,
                h('span', { className: `pc-chip${effectiveLookup ? ' pc-chipOn' : ''}` }, t(compactDial
                  ? (effectiveLookup ? 'dial.lookupOnTiny' : 'dial.lookupOffTiny')
                  : (effectiveLookup ? 'dial.lookupOnShort' : 'dial.lookupOffShort')))))),
          h('div', { className: 'pc-dialerScreen', role: 'status', 'aria-live': 'polite' },
            h('div', { className: 'pc-dialerReadout' },
              h('div', { className: `pc-dialerNumber${dialInput.length === 0 ? ' pc-dialerNumberEmpty' : ''}${dialInput.length > 5 ? ' pc-dialerNumberLong' : ''}` }, dialInput || '—'),
              h('div', { className: `pc-dialerTarget${dialing && dialMatch === null && !t9Found ? ' pc-dialerTargetBad' : ''}` },
                !dialing ? t('keypad.enterExtension')
                  : dialMatch !== null ? formatCallText(t, 'keypad.resolved', { name: displayName })
                    : t9Found ? formatCallText(t, 'keypad.t9Found', { count: t9Matches.length }) : t('keypad.noMatch'))),
            h('button', {
              type: 'button', className: 'pc-dialerBackspace', disabled: !dialing,
              'aria-label': t('keypad.backspace'), title: t('keypad.backspace'),
              onClick: () => { setProfileError(null); setDialInput(current => current.slice(0, -1)) },
            }, h(CallIcon, { name: 'backspace', size: 20 }))),
          t9Found ? h('div', { className: 'pc-t9Results', role: 'group', 'aria-label': t('keypad.t9Results') },
            t9Matches.map(contact => h('button', {
              key: contact.key, type: 'button', className: 'pc-t9Result',
              'aria-label': formatCallText(t, 'keypad.t9Pick', { name: contact.name, extension: contact.extension }),
              onClick: () => chooseT9Contact(contact),
            },
            h('span', { className: 'pc-t9Avatar', 'aria-hidden': true }, Array.from(contact.name)[0] ?? '·'),
            h('span', { className: 'pc-t9Name' }, contact.name),
            h('span', { className: 'pc-t9Ext' }, formatCallText(t, 'keypad.t9Ext', { extension: contact.extension }))))) : null,
          renderKeypadGrid('dial', pressDialKey),
          h('p', { className: 'pc-dialerHelp' }, t('keypad.dialHint')),
          h('button', {
            ref: callButtonRef, type: 'button', className: 'pc-callButton', disabled: !ready || (dialing && dialMatch === null),
            onClick: placeCall, 'aria-describedby': 'pc-dialer-credential',
          }, h('span', { className: 'pc-callButtonDisc', 'aria-hidden': true },
            h('svg', { className: 'pc-callButtonDiscFill', viewBox: '0 0 74 74', focusable: false },
              h('circle', { cx: 37, cy: 37, r: 37 })),
            h('span', { className: 'pc-callButtonDiscIcon' }, h(CallIcon, { name: 'call', size: 31 }))),
          h('span', { className: 'pc-callButtonLabel' }, dialCallLabel)),
          h('div', { className: 'pc-credentialLine', id: 'pc-dialer-credential' },
            h('span', { className: `pc-statusDot${dotClass}`, 'aria-hidden': true }),
            h('span', { role: 'status' }, credentialText),
            h('button', {
              type: 'button', className: 'pc-textButton', disabled: checking,
              onClick: () => { void call.refreshService() },
            }, t('preflight.recheck'))),
          errorBanner(visibleError))

        const closeSettings = () => {
          setShowSettings(false)
          settingsButtonRef.current?.focus?.()
        }
        const contactsSection = h('section', { className: 'pc-contacts', 'aria-labelledby': 'pc-contacts-heading' },
          h('div', { className: 'pc-contactsHead' },
            h('div', null,
              h('h2', { id: 'pc-contacts-heading' }, t('contacts.heading')),
              h('p', { className: 'pc-hint' }, t('contacts.hint'))),
            h('span', { className: 'pc-badge' }, formatCallText(t, 'contacts.count', { count: contactDirectory.length }))),
          workbench.status === 'loading' ? h('p', { className: 'pc-hint' }, t('contacts.loading')) : null,
          (workbench.status === 'error' || (workbench.status === 'ready' && (workbench.available === false || workbench.personas.length === 0)))
            ? h('p', { className: 'pc-hint pc-recordError' }, t('workbench.unavailable')) : null,
          h('ul', { className: 'pc-contactList' }, contactDirectory.map(contact => {
            const isWorkbench = contact.source === 'workbench'
            const sourceText = isWorkbench
              ? contact.revision === null ? t('contacts.sourceWorkbench') : formatCallText(t, 'contacts.sourceWorkbenchRevision', { revision: contact.revision })
              : t('contacts.sourceLocal')
            const metaText = `${contact.extension === '' ? t('contacts.noExtension') : formatCallText(t, 'contacts.extension', { extension: contact.extension })} · ${sourceText}`
            const selected = isWorkbench ? contact.id === selectedPersonaId : selectedPersonaId === ''
            const fillLabel = contact.extension === ''
              ? t('contacts.noExtension')
              : formatCallText(t, 'contacts.fill', { name: contact.name, extension: contact.extension })
            const callLabel = formatCallText(t, 'contacts.callContact', { name: contact.name })
            return h('li', { key: contact.key, className: `pc-contactRow${selected ? ' pc-contactRowSelected' : ''}` },
              h('button', {
                type: 'button', className: 'pc-contactFill', disabled: contact.extension === '',
                'aria-label': fillLabel, title: fillLabel,
                onClick: () => { setProfileError(null); setDialInput(contact.extension); setIdleTab('dial') },
              },
              h('span', { className: 'pc-contactAvatar', 'aria-hidden': true }, Array.from(contact.name)[0] ?? '·'),
              h('span', { className: 'pc-contactText' },
                h('span', { className: 'pc-contactName' }, contact.name),
                h('span', { className: 'pc-contactMeta' }, metaText))),
              h('button', {
                type: 'button', className: 'pc-contactCall', disabled: !ready, 'aria-label': callLabel,
                title: ready ? callLabel : t('contacts.notReady'), onClick: () => { void startCall(contact.id) },
              }, h(CallIcon, { name: 'call', size: 18 }), h('span', null, t('contacts.call'))))
          })))

        const tabs = h('div', { className: 'pc-tabs', role: 'tablist', 'aria-label': t('page.title') },
          h('button', {
            type: 'button', role: 'tab', 'aria-selected': idleTab === 'dial',
            className: `pc-tab${idleTab === 'dial' ? ' pc-tabActive' : ''}`, onClick: () => setIdleTab('dial'),
          }, t('dial.tabDial')),
          h('button', {
            type: 'button', role: 'tab', 'aria-selected': idleTab === 'contacts',
            className: `pc-tab${idleTab === 'contacts' ? ' pc-tabActive' : ''}`, onClick: () => setIdleTab('contacts'),
          }, t('dial.tabContacts')),
          h('button', {
            type: 'button', role: 'tab', 'aria-selected': idleTab === 'records',
            className: `pc-tab${idleTab === 'records' ? ' pc-tabActive' : ''}`, onClick: () => setIdleTab('records'),
          }, formatCallText(t, 'dial.tabRecords', { count: records.length })))
        const idleNav = h('div', { className: 'pc-idleNav' },
          tabs,
          h('button', {
            ref: settingsButtonRef, type: 'button', className: `pc-settingsTrigger${showSettings ? ' pc-settingsTriggerOn' : ''}`,
            'aria-expanded': showSettings, ...(showSettings ? { 'aria-controls': 'pc-settings-sidebar' } : {}),
            onClick: () => { if (showSettings) closeSettings(); else setShowSettings(true) },
          }, h(CallIcon, { name: 'sliders', size: 17 }), t(showSettings ? 'dial.hideSettings' : 'dial.settings')))
        const sidebar = showSettings
          ? h('aside', {
            id: 'pc-settings-sidebar', ref: sidebarRef, className: 'pc-settingsSidebar',
            role: compactSettings ? 'dialog' : undefined, 'aria-modal': compactSettings ? true : undefined,
            'aria-labelledby': 'pc-settings-heading',
          },
          h('div', { className: 'pc-settingsSidebarHead' },
            h('div', null,
              h('h2', { id: 'pc-settings-heading' }, t('settings.heading')),
              h('p', { className: 'pc-hint' }, t('settings.hint'))),
            h('button', {
              ref: settingsCloseRef, type: 'button', className: 'pc-settingsClose', onClick: closeSettings,
              title: t('settings.close'), 'aria-label': t('settings.close'),
            }, h(CallIcon, { name: 'x', size: 18 }))),
          h('div', { className: 'pc-settingsSidebarBody' }, profileCard, preflightCard))
          : null
        const scrim = showSettings && compactSettings
          ? h('div', { className: 'pc-settingsScrim', 'aria-hidden': true, onClick: closeSettings })
          : null
        const body = idleTab === 'records' ? recordsSection : idleTab === 'contacts' ? contactsSection : dialer
        const modalSettings = showSettings && compactSettings
        return h('div', {
          ref: pageRef, className: `pc-page pc-pageIdle pc-idleShell${showSettings ? ' pc-settingsOpen' : ''}`,
          'data-testid': 'persona-call-page',
          'data-layout-width': layout.narrow ? 'narrow' : 'wide',
          'data-layout-height': layout.short ? 'compact' : 'regular',
        },
        h('style', null, CALL_CSS),
        h('div', {
          className: 'pc-idleScroll', inert: modalSettings ? '' : undefined,
          'aria-hidden': modalSettings ? true : undefined,
        },
        h('div', { className: 'pc-content' }, header, idleNav, body)),
        scrim,
        sidebar)
      }

      const view = callViewFor(state)
      const visual = view.visual
      const isHolding = state.holding === true
      const displayName = state.personaSource?.name || profile.name
      const voiceText = t(`voice.${profile.voice}`)
      const streaming = state.messages.some(message => message.status === 'streaming')
      const contextText = formatCallText(t, 'call.context', {
        turns: state.turns,
        more: state.droppedTurns > 0 ? formatCallText(t, 'call.contextMore', { count: state.droppedTurns }) : '',
      })
      const messageNodes = state.messages.map((message, index) => renderMessageNode(message, `call-${index}-${message.id ?? 'm'}`, displayName))
      if (state.phase === 'thinking' && !streaming) {
        messageNodes.push(h('div', { key: 'pc-typing', className: 'pc-typing', role: 'status' }, t('call.thinking')))
      }

      const holdButton = active => h('button', {
        key: 'hold-interject', type: 'button',
        className: `pc-trayButton pc-button-hold${active ? ' pc-button-holding' : ''}`,
        'aria-pressed': active,
        title: t('call.interjectHint'),
        onPointerDown: event => {
          if (typeof event.button === 'number' && event.button !== 0) return
          try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch { /* optional pointer capture */ }
          call.beginInterrupt('hold')
        },
        onPointerUp: event => {
          try { event.currentTarget.releasePointerCapture?.(event.pointerId) } catch { /* optional pointer capture */ }
          call.endInterrupt()
        },
        onPointerCancel: () => call.endInterrupt(),
        onLostPointerCapture: () => call.endInterrupt(),
        onKeyDown: event => {
          if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
            event.preventDefault()
            call.beginInterrupt('hold')
          }
        },
        onKeyUp: event => {
          if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault()
            call.endInterrupt()
          }
        },
        onBlur: () => call.endInterrupt(),
      }, t(active ? 'call.interjectActive' : 'call.interject'))

      const contextControls = view.contextActions.map(action => {
        if (action === 'finish') {
          return h('button', {
            key: 'finish', type: 'button', className: 'pc-trayButton pc-trayPrimary',
            onClick: () => isHolding ? call.endInterrupt() : call.finishSpeaking(),
          }, t('call.finish'))
        }
        if (action === 'hold') return holdButton(isHolding)
        if (action === 'stop') {
          return h('button', { key: 'stop', type: 'button', className: 'pc-trayButton', onClick: () => call.stopReply() }, t('call.stop'))
        }
        return null
      })

      const centerAction = (() => {
        if (view.center.action === 'mute') return { icon: 'pause', onClick: () => call.setMuted(true) }
        if (view.center.action === 'resume') return { icon: 'play', onClick: () => state.keypadMode ? call.setKeypadMode(false) : call.resume() }
        if (view.center.action === 'interjectTap') return { icon: 'mic', onClick: () => call.beginInterrupt('tap') }
        if (view.center.action === 'endInterrupt') return { icon: 'check', onClick: () => call.endInterrupt() }
        if (view.center.action === 'stop') return { icon: 'stop', onClick: () => call.stopReply() }
        return { icon: 'mic', onClick: null }
      })()
      const centerLabel = t(view.center.labelKey)

      const toggleCallKeypad = () => {
        if (isHolding || (state.keypadMode && view.keypadLocked)) return
        const next = !state.keypadMode
        if (!call.setKeypadMode(next)) {
          setKeypadError(t('call.keypadSwitchFailed'))
          return
        }
        if (next) {
          setShowTranscript(false)
          setKeypadError(null)
        } else {
          setQuickKeypadMode(false)
        }
      }
      const pressCallKey = key => {
        setKeypadError(null)
        setKeypadInput(current => appendKeypadInput(current, key))
      }
      const backspaceCallKey = () => {
        setKeypadError(null)
        setKeypadInput(current => backspaceKeypadInput(current))
      }
      const clearCallKeypad = () => {
        setKeypadError(null)
        setKeypadInput('')
        keypadFirstKeyRef.current?.focus?.()
      }
      const keypadCanSend = state.keypadMode && state.phase === 'paused' && !isHolding && keypadInput.length > 0
      const quickKeyReady = state.keypadMode && state.phase === 'paused' && !isHolding
      const submitQuickKey = action => {
        if (!quickKeyReady) return
        if (!call.sendQuickKey(action)) {
          setKeypadError(t('call.keypadSendFailed'))
          return
        }
        setKeypadInput('')
        setKeypadError(null)
        keypadFirstKeyRef.current?.focus?.()
      }
      const submitCallKeypad = () => {
        if (!keypadCanSend) return
        if (!call.sendKeypadInput(keypadInput)) {
          setKeypadError(t('call.keypadSendFailed'))
          return
        }
        setKeypadInput('')
        setKeypadError(null)
        keypadFirstKeyRef.current?.focus?.()
      }
      const keypadStatusKey = keypadInput.length === 0
        ? 'call.keypadEmpty'
        : state.phase !== 'paused' ? 'call.keypadWait' : 'call.keypadCost'

      const infoPanel = showCallInfo
        ? h('div', { className: 'pc-infoPanel pc-callInfo' },
          h('p', null, formatCallText(t, 'call.voice', { voice: voiceText })),
          h('p', null, t(state.autoInterrupt ? 'voiceAuto.onShort' : 'voiceAuto.offShort')),
          h('p', null, t('call.voiceNote')),
          h('p', null, t('call.interjectHint')),
          h('p', null, t('call.micNote')),
          h('p', null, t('call.contextOnly')),
          h('p', null, contextText))
        : null

      const optionsPanel = showCallOptions
        ? h('div', { className: 'pc-callOptions', id: 'pc-call-options', role: 'group', 'aria-label': t('call.options') },
          h('div', { className: 'pc-callOptionsRow' },
            view.menuMute
              ? h('button', {
                type: 'button', className: 'pc-optionButton',
                onClick: () => call.setMuted(!state.muted),
              }, t(state.muted ? 'call.resumeListening' : 'call.pauseListening'))
              : null,
            h('button', {
              type: 'button', className: 'pc-optionButton pc-optionButtonAuto',
              'aria-pressed': state.autoInterrupt, title: t(state.autoInterrupt ? 'call.autoDisableHint' : 'call.autoEnableHint'),
              onClick: () => changeAutoInterrupt(!state.autoInterrupt),
            }, t(state.autoInterrupt ? 'call.autoToggleOn' : 'call.autoToggleOff')),
            h('button', {
              type: 'button', className: 'pc-optionButton', disabled: isHolding,
              onClick: () => { setShowCallOptions(false); void handleRestart() },
            }, t('call.restart')),
            h('button', {
              type: 'button', className: 'pc-optionButton', 'aria-expanded': showCallInfo,
              onClick: () => setShowCallInfo(!showCallInfo),
            }, t('call.callInfo'))),
          infoPanel)
        : null

      const latestIndex = state.messages.length - 1
      const latest = latestIndex >= 0 ? state.messages[latestIndex] : null
      const latestKey = latest !== null ? `call-${latestIndex}-${latest.id ?? 'm'}` : ''
      const latestSources = latest?.role === 'assistant' && Array.isArray(latest.citations) ? latest.citations : []
      const caption = h('div', { className: 'pc-caption', role: 'group', 'aria-label': t('call.captionLabel') },
        latest === null
          ? h('span', { className: 'pc-captionEmpty' }, t('call.empty'))
          : [
            h('span', { key: 'author', className: 'pc-captionAuthor' }, latest.role === 'user' ? t('call.you') : displayName),
            h('span', { key: 'text', className: `pc-captionText${latest.status === 'streaming' ? ' pc-captionStreaming' : ''}${latest.status === 'interrupted' ? ' pc-captionInterrupted' : ''}` }, latest.text),
            latestSources.length > 0
              ? h('button', {
                key: 'sources', type: 'button', className: 'pc-captionSources',
                onClick: () => {
                  setShowTranscript(true)
                  setOpenSourceKeys(previous => ({ ...previous, [latestKey]: true }))
                },
              }, formatCallText(t, 'call.sourcesCount', { count: latestSources.length }))
              : null,
          ])

      const keypadPanel = state.keypadMode
        ? h('section', { className: 'pc-keypadPanel pc-keypadPanelCall', 'aria-labelledby': 'pc-call-keypad-heading' },
          h('div', { className: 'pc-keypadHead' },
            h('h3', { id: 'pc-call-keypad-heading' }, t('keypad.inputTitle')),
            h('p', { className: 'pc-keypadHint' }, t('keypad.inputHint'))),
          h('div', { className: 'pc-keypadModes', role: 'group', 'aria-label': t('keypad.modeGroup') },
            h('button', {
              type: 'button', className: 'pc-keypadMode', 'aria-pressed': !quickKeypadMode,
              onClick: () => { setQuickKeypadMode(false); setKeypadError(null) },
            }, t('keypad.modeDigits')),
            h('button', {
              type: 'button', className: 'pc-keypadMode', 'aria-pressed': quickKeypadMode,
              onClick: () => { setQuickKeypadMode(true); setKeypadError(null) },
            }, t('keypad.modeQuick'))),
          quickKeypadMode
            ? h('div', { className: 'pc-quickPad', role: 'group', 'aria-label': t('keypad.quickGroup') },
              h('p', { className: 'pc-quickConfirmHint' }, t('keypad.quickHint')),
              h('div', { className: 'pc-quickPadKeys' },
                h('button', {
                  type: 'button', className: 'pc-quickPadKey pc-quickKeyConfirm', disabled: !quickKeyReady,
                  'aria-label': formatCallText(t, 'keypad.quickConfirmAria', { key: '1' }),
                  title: t('keypad.quickConfirmHint'), onClick: () => submitQuickKey('confirm'),
                }, h('span', { className: 'pc-quickPadDigit', 'aria-hidden': true }, '1'),
                h('span', { className: 'pc-quickPadLabel' }, t('keypad.quickConfirm'))),
                h('button', {
                  type: 'button', className: 'pc-quickPadKey pc-quickKeyCancel', disabled: !quickKeyReady,
                  'aria-label': formatCallText(t, 'keypad.quickCancelAria', { key: '2' }),
                  title: t('keypad.quickCancelHint'), onClick: () => submitQuickKey('cancel'),
                }, h('span', { className: 'pc-quickPadDigit', 'aria-hidden': true }, '2'),
                h('span', { className: 'pc-quickPadLabel' }, t('keypad.quickCancel')))),
              h('p', {
                className: `pc-keypadStatus${keypadError ? ' pc-keypadStatusBad' : ''}`,
                role: keypadError ? 'alert' : 'status',
              }, keypadError ?? t(quickKeyReady ? 'keypad.quickReady' : 'keypad.quickWait')),
              h('p', { className: 'pc-quickConfirmHint' }, t('keypad.quickDesktopHint')))
            : [
              h('div', { key: 'screen', className: 'pc-keypadScreen' },
                h('span', { className: `pc-keypadValue${keypadInput.length === 0 ? ' pc-keypadValueEmpty' : ''}` },
                  keypadInput.length === 0 ? t('keypad.emptyInput') : keypadInput),
                h('span', { className: 'pc-keypadCount' }, `${keypadInput.length}/${MAX_KEYPAD_INPUT_CHARS}`)),
              h('div', { key: 'tools', className: 'pc-keypadTools' },
                h('button', {
                  type: 'button', className: 'pc-keypadTool', disabled: keypadInput.length === 0,
                  onClick: backspaceCallKey, title: t('keypad.backspace'),
                }, h(CallIcon, { name: 'backspace', size: 17 }), t('keypad.backspace')),
                h('button', {
                  type: 'button', className: 'pc-keypadTool', disabled: keypadInput.length === 0,
                  onClick: clearCallKeypad, title: t('keypad.clear'),
                }, h(CallIcon, { name: 'x', size: 16 }), t('keypad.clear'))),
              h('div', { key: 'grid' }, renderKeypadGrid('call', pressCallKey, keypadFirstKeyRef)),
              h('div', { key: 'footer', className: 'pc-keypadFooter' },
                h('button', {
                  type: 'button', className: 'pc-sendButton', disabled: !keypadCanSend, onClick: submitCallKeypad,
                }, h(CallIcon, { name: 'send', size: 18 }), t('keypad.send')),
                h('p', {
                  className: `pc-keypadStatus${keypadError ? ' pc-keypadStatusBad' : ''}`,
                  role: keypadError ? 'alert' : 'status',
                }, keypadError ?? t(keypadStatusKey))),
            ],
          h('p', { className: 'pc-keypadPrivacy' }, t('keypad.micStaysOn')),
          h('p', { className: 'pc-keypadPrivacy' }, t('keypad.spokenReply')))
        : null

      const dock = h('div', { className: 'pc-dock' },
        h('button', {
          type: 'button', className: `pc-dockButton pc-dockOption${showCallOptions ? ' pc-dockButtonOn' : ''}`,
          'aria-expanded': showCallOptions, ...(showCallOptions ? { 'aria-controls': 'pc-call-options' } : {}),
          onClick: () => setShowCallOptions(!showCallOptions),
        }, h(CallIcon, { name: 'more', size: 21 }), h('span', { className: 'pc-dockLabel' }, t('call.options'))),
        h('button', {
          type: 'button', className: `pc-dockButton pc-dockMain pc-dockMain-${view.center.action}`,
          disabled: centerAction.onClick === null, title: centerLabel,
          onClick: centerAction.onClick ?? undefined,
        }, h(CallIcon, { name: centerAction.icon, size: 25 }), h('span', { className: 'pc-dockLabel' }, centerLabel)),
        h('button', {
          type: 'button', className: 'pc-dockButton pc-dockHangup', onClick: handleHangup, title: t('call.hangup'),
        }, h(CallIcon, { name: 'hangup', size: 24 }), h('span', { className: 'pc-dockLabel' }, t('call.hangup'))))

      return h('div', {
        ref: pageRef, className: 'pc-page pc-pageCall', 'data-testid': 'persona-call-page',
        'data-layout-width': layout.narrow ? 'narrow' : 'wide',
        'data-layout-height': layout.short ? 'compact' : 'regular',
      },
      h('style', null, CALL_CSS),
      h('div', { className: `pc-callStage${showTranscript && !state.keypadMode ? ' pc-callStageOpen' : ''}${state.keypadMode ? ' pc-callStageKeypad' : ''}` },
        h('div', { className: 'pc-stageTop' },
          h('div', { className: 'pc-stageWho' },
            h('span', { className: 'pc-stageName' }, displayName),
            state.lookup ? h('span', { className: 'pc-stageTag' }, t('dial.lookupOnShort')) : null,
            !state.autoInterrupt ? h('span', { className: 'pc-stageTag pc-stageTagManual' }, t('call.autoTagOff')) : null),
          h('div', { className: 'pc-stageTools' },
            h('button', {
              type: 'button', className: `pc-captionToggle${state.keypadMode ? ' pc-captionToggleOn' : ''}`,
              'aria-pressed': state.keypadMode, disabled: isHolding || (state.keypadMode && view.keypadLocked),
              title: isHolding || (state.keypadMode && view.keypadLocked)
                ? t('call.keypadLocked')
                : t(state.keypadMode ? 'call.hideKeypad' : 'call.showKeypad'),
              onClick: toggleCallKeypad,
            }, h(CallIcon, { name: 'keypad', size: 17 }), t('call.keypad')),
            h('button', {
              type: 'button', className: `pc-captionToggle${showTranscript && !state.keypadMode ? ' pc-captionToggleOn' : ''}`,
              'aria-expanded': showTranscript && !state.keypadMode, disabled: state.keypadMode,
              ...(!state.keypadMode ? { 'aria-controls': 'pc-stage-transcript' } : {}),
              onClick: () => setShowTranscript(!showTranscript),
            }, h(CallIcon, { name: 'captions', size: 17 }), t(showTranscript && !state.keypadMode ? 'call.hideTranscript' : 'call.showTranscript')))),
        errorBanner(state.error ? describeCallError(t, state.error) : null),
        h('div', { className: 'pc-callScroll' },
          h('div', { className: 'pc-callScrollBody' },
            h('div', { className: `pc-stageHero pc-stageHero-${visual}` },
              renderPresence(visual, state.personaAvatar, displayName, 'pc-presenceStage'),
              h('div', { className: 'pc-stageState', role: 'status', 'aria-live': 'polite' }, t(view.statusKey)),
              view.hintKey ? h('div', { className: 'pc-stageHint' }, t(view.hintKey)) : null,
              state.activity ? h('div', { className: 'pc-activity', role: 'status', 'aria-live': 'polite' }, describeCallActivity(t, state.activity)) : null),
            state.keypadMode
              ? keypadPanel
              : h('div', { className: `pc-transcriptSlot${showTranscript ? ' pc-transcriptSlotOpen' : ''}` },
                showTranscript
                  ? h('div', { className: 'pc-messages pc-stageMessages', id: 'pc-stage-transcript', ref: logRef, role: 'log', 'aria-label': t('page.title') },
                    messageNodes.length === 0 ? h('div', { className: 'pc-empty' }, t('call.empty')) : messageNodes)
                  : h('div', { id: 'pc-stage-transcript' }, caption)))),
        optionsPanel,
        contextControls.some(Boolean) ? h('div', { className: 'pc-stageActions' }, contextControls) : null,
        dock,
        h('div', { className: 'pc-stageFoot' }, t('call.aiNote'))))
    }
