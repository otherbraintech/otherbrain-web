// Paths follow the traces on the 1536 × 1024 illustration. Sample them once,
// so pulses move at constant speed without measuring geometry each frame.
function sample(pathData: string) {
	const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
	path.setAttribute('d', pathData)
	const length = path.getTotalLength()
	return Array.from({ length: 241 }, (_, i) => path.getPointAtLength(i * length / 240))
}

export function animateBrain(canvas: HTMLCanvasElement, toggle: HTMLButtonElement) {
	const context = canvas.getContext('2d')
	if (!context) return
	const ctx = context
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const tracks = [
		'M936 300 H1024 Q1048 300 1069 279 L1175 177 Q1190 165 1210 165 H1310',
		'M731 269 C799 295 792 367 881 367 H1083 Q1105 367 1118 353 L1168 303 Q1180 290 1206 290 H1284',
		'M731 527 C828 515 801 434 941 434 H1181 Q1200 434 1212 423 Q1224 413 1246 413 H1328',
		'M731 570 C806 574 818 500 879 500 H1153 Q1170 500 1184 513 L1218 548 Q1230 560 1255 560 H1332',
		'M958 582 H1074 Q1092 582 1105 596 L1172 664 Q1187 678 1204 678 H1295',
		'M807 548 C864 548 879 652 933 652 H1024 Q1045 652 1058 665 L1095 704'
	].map(sample)
	const outline = sample('M704 132 C644 8 535 49 466 101 C322 112 322 237 260 290 S207 394 175 475 C126 605 307 632 342 727 S460 810 524 909 Q625 996 706 880')
	const random = Math.random
	const dust = Array.from({ length: 760 }, (_, i) => {
		const node = i % 2 === 0
		const origin = node
			? tracks[(i / 2) % tracks.length][240]
			: outline[Math.floor(random() * outline.length)]
		const angle = (node ? (origin.y - 437) / 440 : Math.atan2(origin.y - 510, origin.x - 602))
			+ (random() - .5) * (node ? 2.1 : 1.45)
		const distance = 80 + random() * (node ? 300 : 150)
		return {
			origin, phase: random(), speed: .14 + random() * .27,
			x: Math.cos(angle) * distance, y: Math.sin(angle) * distance,
			radius: .9 + random() ** 2 * 3.2, sway: random() * 36
		}
	})

	// Reuse one soft light texture for the moving pulse and its trail.
	const light = document.createElement('canvas')
	light.width = light.height = 96
	const brush = light.getContext('2d')!
	const gradient = brush.createRadialGradient(48, 48, 0, 48, 48, 48)
	gradient.addColorStop(0, '#fff')
	gradient.addColorStop(.12, '#d8ffff')
	gradient.addColorStop(.28, '#57faffb0')
	gradient.addColorStop(1, '#29c5d700')
	brush.fillStyle = gradient
	brush.fillRect(0, 0, 96, 96)

	let pointerX = 0, pointerY = 0, energy = 0
	let time = 0, last = 0, frame = 0
	let paused = false, visible = false
	function draw() {
		ctx.clearRect(-192, -128, 1920, 1280)
		ctx.fillStyle = '#64efff'
		for (const p of dust) {
			const age = (time * p.speed + p.phase) % 1
			const wave = age * Math.PI
			const drift = p.sway * Math.sin(wave) * Math.sin(time * 1.6 + p.phase * 23)
			let x = p.origin.x + p.x * age + drift
			let y = p.origin.y + p.y * age + drift * .6
			if (energy > .01) {
				const dx = x - pointerX, dy = y - pointerY
				const push = energy * Math.max(0, 1 - (dx * dx + dy * dy) / 32000)
				x += dx * push
				y += dy * push
			}
			ctx.globalAlpha = Math.sin(wave) * (.6 + .37 * Math.sin(time * 3 + p.phase * 31))
			ctx.beginPath()
			ctx.arc(x, y, p.radius * (1 - age * .45), 0, Math.PI * 2)
			ctx.fill()
		}
		tracks.forEach((track, i) => {
			const progress = ((time / 4.8 + i * .618) % 1) * 2.4
			if (progress > 1.27) return
			for (let j = 12; j >= 0; j--) {
				const t = progress - j / 105
				if (t < 0 || t > 1) continue
				const point = track[Math.round(t * 240)]
				const r = j === 0 ? 53 : 26 - j
				ctx.globalAlpha = (1 - j / 13) * .95
				ctx.drawImage(light, point.x - r, point.y - r, r * 2, r * 2)
			}
			if (progress > .94) {
				const end = track[240]
				const pulse = (progress - .94) / .33
				const size = 42 + pulse * 100
				ctx.globalAlpha = Math.sin(pulse * Math.PI) * .9
				ctx.drawImage(light, end.x - size, end.y - size, size * 2, size * 2)
			}
		})
	}

	function tick(now: number) {
		frame = requestAnimationFrame(tick)
		if (now - last < 1000 / 32) return
		const dt = Math.min((now - last) / 1000, .07)
		time += dt
		last = now
		energy *= Math.exp(-3.5 * dt)
		draw()
	}
	function update() {
		cancelAnimationFrame(frame)
		toggle.hidden = reduced.matches
		canvas.hidden = reduced.matches
		if (visible && !paused && !document.hidden && !reduced.matches) {
			last = performance.now()
			frame = requestAnimationFrame(tick)
		}
	}
	// Canvas has an extra 12.5% margin on each side for escaping particles.
	new ResizeObserver(() => {
		if (!canvas.clientWidth) return
		canvas.width = Math.min(1920, canvas.clientWidth * Math.min(devicePixelRatio, 2))
		canvas.height = Math.round(canvas.width * 2 / 3)
		ctx.scale(canvas.width / 1920, canvas.height / 1280)
		ctx.translate(192, 128)
		draw()
	}).observe(canvas)
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting
		update()
	}).observe(canvas.parentElement!)
	document.addEventListener('visibilitychange', update)
	reduced.addEventListener('change', update)
	toggle.addEventListener('click', () => {
		paused = !paused
		toggle.dataset.paused = String(paused)
		toggle.setAttribute('aria-label', paused ? 'Reanudar animación' : 'Pausar animación')
		toggle.setAttribute('aria-pressed', String(paused))
		update()
	})
	canvas.addEventListener('pointermove', event => {
		if (event.pointerType !== 'mouse' || paused) return
		pointerX = event.offsetX / canvas.clientWidth * 1920 - 192
		pointerY = event.offsetY / canvas.clientHeight * 1280 - 128
		energy = 1
	})
}
