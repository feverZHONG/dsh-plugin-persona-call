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
