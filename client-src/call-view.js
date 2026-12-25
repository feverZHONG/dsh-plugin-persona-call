    const CALL_TURN_PHASES = ['transcribing', 'thinking', 'speaking']

    /**
     * A side-effect-free reading of the real call snapshot. It never derives a
     * microphone or audio level and only chooses what the stage should offer in
     * the phase the engine is actually in. The page maps these actions to the
     * existing engine methods; it does not add another state machine.
     */
    function callViewFor(snapshot) {
      const phase = snapshot.phase
      const holding = snapshot.holding === true
      const mode = holding ? snapshot.interjectMode : null
      const turnActive = CALL_TURN_PHASES.includes(phase)
      const keypadMode = snapshot.keypadMode === true
      let visual = ({
        starting: 'connecting', listening: 'listening', transcribing: 'thinking',
        thinking: 'thinking', speaking: 'speaking', paused: 'paused',
      }[phase] ?? 'paused')
      let statusKey = `call.status.${phase}`
      let hintKey = ''
      let center = { action: 'none', labelKey: 'call.connectingShort' }
      let contextActions = []
      let menuMute = false
      let keypadLocked = false

      if (holding) {
        visual = 'listening'
        statusKey = mode === 'tap'
          ? 'call.interjectTapActive'
          : mode === 'voice' ? 'call.interjectVoiceActive' : 'call.interjectActive'
        if (mode === 'hold') {
          center = { action: 'none', labelKey: 'call.listeningShort' }
          contextActions = ['hold']
        } else {
          center = { action: 'endInterrupt', labelKey: 'call.finish' }
        }
      } else if (keypadMode) {
        contextActions = []
        menuMute = false
        if (turnActive) {
          keypadLocked = true
          statusKey = `call.status.${phase}`
          hintKey = 'call.hint.keypadBusy'
          center = { action: 'stop', labelKey: 'call.stop' }
        } else {
          statusKey = 'call.status.keypad'
          hintKey = 'call.hint.keypadIdle'
          center = { action: 'resume', labelKey: 'call.returnToVoice' }
        }
      } else if (phase === 'starting') {
        center = { action: 'none', labelKey: 'call.connectingShort' }
        hintKey = 'call.hint.starting'
      } else if (phase === 'listening') {
        center = { action: 'mute', labelKey: 'call.pauseListening' }
        contextActions = ['finish']
        hintKey = 'call.hint.listening'
      } else if (phase === 'paused') {
        center = { action: 'resume', labelKey: 'call.resumeListening' }
        hintKey = snapshot.muted ? 'call.hint.pausedMuted' : 'call.hint.paused'
      } else if (turnActive) {
        center = { action: 'interjectTap', labelKey: 'call.interjectTap' }
        contextActions = ['hold', 'stop']
        menuMute = true
        hintKey = snapshot.muted
          ? 'call.hint.interjectMuted'
          : snapshot.autoInterrupt ? 'call.hint.autoInterrupt' : 'call.hint.manualInterrupt'
      }

      return { visual, statusKey, hintKey, center, contextActions, menuMute, keypadLocked }
    }
