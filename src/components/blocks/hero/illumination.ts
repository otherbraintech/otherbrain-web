// Geometry is in the 1536 x 1024 coordinate system of the glass artwork.
// Fade between disconnected folds and wires, instead of drawing across gaps.
const delays = [0, 3.1, 1.6, 4.3, 2.2, 5.1]
const signals = [
	'M551 148 C490 201 537 273 586 281 Q663 291 659 388 M712 260 C766 275 784 338 853 338 H975 Q999 338 1015 321 L1165 172 Q1174 161 1194 161 H1349',
	'M466 223 C437 251 444 307 488 321 C560 345 503 428 596 449 Q655 459 676 502 M711 504 C771 501 807 406 873 406 H1074 Q1091 406 1104 393 L1199 296 Q1210 285 1222 285 H1318',
	'M336 324 C358 443 465 344 491 506 M714 565 C780 567 817 475 881 475 H1204 Q1218 475 1230 462 L1252 441 Q1261 430 1275 430 H1356',
	'M388 697 C410 589 510 650 546 575 M712 619 C787 625 822 545 876 545 H1180 Q1194 545 1206 555 L1238 584 Q1246 592 1263 592 H1354',
	'M420 650 C497 622 554 733 644 617 M712 617 Q762 621 792 614 Q811 616 825 629 L905 706 Q916 716 936 718 H1006 Q1020 719 1034 729 L1106 783',
	'M950 630 H1088 Q1106 630 1118 643 L1177 701 Q1189 712 1205 712 H1302'
].map((data, index) => {
	const segments = data.split(/ (?=M)/).map(segment => {
		const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
		path.setAttribute('d', segment)
		const length = path.getTotalLength()
		return Array.from({length: Math.ceil(length / 3) + 1}, (_, i) =>
			path.getPointAtLength(Math.min(i * 3, length)))
	})
	const wire = segments[segments.length - 1]
	return {
		segments,
		delay: delays[index],
		length: segments.reduce((sum, path) => sum + path.length, 0),
		end: wire[wire.length - 1]
	}
})

function makeFlare() {
	const texture = document.createElement('canvas')
	texture.width = texture.height = 160
	const brush = texture.getContext('2d')!
	const glow = brush.createRadialGradient(80, 80, 0, 80, 80, 80)
	glow.addColorStop(0, '#fff')
	glow.addColorStop(.085, '#d4ffff')
	glow.addColorStop(.2, '#50efff99')
	glow.addColorStop(.51, '#14daff38')
	glow.addColorStop(1, '#00c8ff00')
	brush.fillStyle = glow
	brush.fillRect(0, 0, 160, 160)
	return texture
}

export function illuminate(root: HTMLElement) {
	const canvas = root.querySelector('canvas')!
	const image = root.querySelector('img')!
	const button = root.querySelector('button')!
	const context = canvas.getContext('2d')
	if (!context) return
	const ctx = context
	const light = makeFlare()
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let visible = false, paused = false
	let frame = 0, lastTime = 0, seconds = 0
	let x = 0, y = 0, intensity = 0

	function flare(point: DOMPoint, radius: number, alpha: number) {
		ctx.globalAlpha = alpha
		ctx.drawImage(light, point.x - radius, point.y - radius, radius * 2, radius * 2)
	}

	function render() {
		ctx.clearRect(0, 0, 1536, 1024)
		if (!image.naturalWidth) return
		// Multiply a moving strip light by the original reflections. This keeps
		// the highlights on the glass, even in the gaps between the branches.
		const sweep = (seconds % 7) / 7 * 2800 - 550
		const strip = ctx.createLinearGradient(sweep - 220, 450, sweep + 220, 330)
		strip.addColorStop(0, '#000')
		strip.addColorStop(.5, '#b9ffff')
		strip.addColorStop(1, '#000')
		ctx.globalAlpha = 1
		ctx.globalCompositeOperation = 'source-over'
		ctx.fillStyle = strip
		ctx.fillRect(0, 0, 1536, 1024)
		if (intensity > .01) {
			ctx.globalAlpha = intensity
			ctx.drawImage(light, x - 390, y - 390, 780, 780)
		}
		ctx.globalAlpha = 1
		ctx.globalCompositeOperation = 'multiply'
		ctx.drawImage(image, 0, 0, 1536, 1024)
		ctx.globalCompositeOperation = 'lighter'
		for (const { segments, delay, length, end } of signals) {
			let head = ((seconds + delay) % 5.8) * 120
			const distance = head - length
			for (const points of segments) {
				if (head < points.length) {
					const point = Math.floor(head)
					const intensity = Math.min(1, head / 12, (points.length - head) / 14)
					for (let j = Math.min(20, point); j > 0; j--) {
						flare(points[point - j], 32 - j, (1 - j / 20) * .44 * intensity)
					}
					flare(points[point], 78, intensity)
					break
				}
				head -= points.length
			}
			if (distance > -12 && distance < 72) {
				const pulse = (distance + 12) / 84
				const brightness = Math.sin(Math.PI * Math.sqrt(pulse))
				flare(end, 140, brightness)
				ctx.globalAlpha = brightness * .75
				ctx.strokeStyle = '#84f7ff'
				ctx.lineWidth = 2
				ctx.beginPath()
				ctx.arc(end.x, end.y, 18 + 64 * pulse, 0, 2 * Math.PI)
				ctx.stroke()
			}
		}
	}

	function tick(now: number) {
		frame = requestAnimationFrame(tick)
		const elapsed = now - lastTime
		if (elapsed < 1000 / 65) return
		lastTime = now
		seconds += Math.min(elapsed, 80) / 1000
		intensity *= Math.exp(-elapsed / 540)
		render()
	}
	function sync() {
		cancelAnimationFrame(frame)
		const running = visible && !paused && !document.hidden && !reduced.matches
		root.classList.toggle('running', running)
		button.hidden = canvas.hidden = reduced.matches
		if (running) {
			lastTime = performance.now()
			frame = requestAnimationFrame(tick)
		}
	}
	new ResizeObserver(() => {
		if (!canvas.clientWidth) return
		canvas.width = Math.min(1536, Math.round(canvas.clientWidth * devicePixelRatio))
		canvas.height = Math.round(canvas.width * 2 / 3)
		ctx.scale(canvas.width / 1536, canvas.height / 1024)
		render()
	}).observe(canvas)
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting
		sync()
	}).observe(root)
	document.addEventListener('visibilitychange', sync)
	reduced.addEventListener('change', sync)
	button.addEventListener('click', () => {
		paused = !paused
		root.classList.toggle('paused', paused)
		button.title = paused ? 'Reanudar animación' : 'Pausar animación'
		button.setAttribute('aria-label', button.title)
		sync()
	})
	function reflect(event: PointerEvent) {
		if (paused) return
		x = event.offsetX / canvas.clientWidth * 1536
		y = event.offsetY / canvas.clientHeight * 1024
		intensity = 1
	}
	canvas.addEventListener('pointerdown', reflect)
	canvas.addEventListener('pointermove', reflect)
}
