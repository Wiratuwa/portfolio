// The one fixed, click-through canvas of the hand story, and the few HTML bits laid over it.
import { useEffect, useRef, useState, type RefObject } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { animate } from "animejs"
import { Plane, Vector3, type Group, type Material, type Mesh, type Object3D } from "three"

import { aiTools } from "../content"
import AiIcon from "./ai-icon"
import { ContactBrain } from "./contact-brain"
import { Pages, Ping, Stack, Untangle, Wind } from "./effects/finger-effects"
import { Cluster, EMBER, Glow, INK } from "./effects/kit"
import { Morphing, NodeMap, Tiles } from "./effects/main-effects"
import Hand from "./hand/hand"
import Lights from "./hand/lights"
import type { PoseName } from "./hand/poses"
import Trail from "./hand/trail"
import { computeStage, createStage, findAnchors, type Stage } from "./stage"
import Stations from "./stations"
import { CONTACT } from "./timing"
import { measureTown, type Town } from "./town"

/** One effect per assistant, in the order of `aiTools`, played above the hand. */
const EFFECTS = [NodeMap, Tiles, Morphing, Untangle, Ping, Stack, Pages, Wind]

type Refs = {
  stageRef: RefObject<Stage>
  iconsRef: RefObject<(HTMLDivElement | null)[]>
  tipsRef: RefObject<(Object3D | null)[]>
  /** What the visitor is hovering, focusing or has just picked. */
  inputRef: RefObject<Input>
  brainRef: RefObject<ContactBrain>
  marksRef: RefObject<HTMLDivElement | null>
}

type Input = {
  station: number
  button: Element | null
  /** A station that was clicked keeps playing for a moment. */
  picked: { index: number; left: number }
}

/** Shortest way round from one angle to another. */
const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

function Story({ stageRef, iconsRef, tipsRef, inputRef, brainRef, marksRef }: Refs) {
  const [pose, setPose] = useState<PoseName>("open")
  const [town, setTown] = useState<Town | null>(null)
  const hand = useRef<Group>(null)
  const turn = useRef<Group>(null)
  const portal = useRef<Group>(null)
  const glows = useRef<(Mesh | null)[]>([])
  const burst = useRef<Group>(null)
  const clipRef = useRef<Plane>(null)
  const clippedRef = useRef(false)
  const litRef = useRef(-1)
  const heldRef = useRef(-1)
  const sizeRef = useRef("")
  const swing = useRef({ angle: 0, speed: 0, ready: false })
  const arrivedRef = useRef(0)
  const entranceRef = useRef(0)
  const playRef = useRef(0)

  useEffect(
    () => () => document.querySelectorAll("[data-lit], [data-pointed]").forEach((el) => {
      el.removeAttribute("data-lit")
      el.removeAttribute("data-pointed")
    }),
    [],
  )

  // Runs before everything else each frame: the rest reads what it works out.
  useFrame(({ size, clock }, rawDelta) => {
    const anchors = findAnchors()
    if (!anchors) return
    const delta = Math.min(rawDelta, 0.05)
    const stage = computeStage(anchors, stageRef.current, size.height)
    const input = inputRef.current

    // The platforms only need placing again when the grid changes size.
    const grid = anchors.scene.querySelector<HTMLElement>('[data-hand="grid"]')!
    const pad = grid.querySelector<HTMLElement>('[data-hand="pad"]')
    const key = `${grid.offsetWidth}x${grid.offsetHeight}/${pad?.offsetWidth}x${pad?.offsetHeight}`
    if (key !== sizeRef.current) {
      sizeRef.current = key
      setTown(measureTown(grid, stage.size))
    }

    // A hovered or picked assistant takes over from the scroll.
    input.picked.left -= delta
    const held = input.station >= 0 ? input.station : input.picked.left > 0 ? input.picked.index : -1
    if (held !== heldRef.current) playRef.current = 0
    heldRef.current = held
    if (held >= 0 && stage.arrive === 0 && stage.appear > 0.9) {
      playRef.current += delta
      stage.powers.forEach((power) => (power.show = 0))
      stage.powers[held] = { show: Math.min(1, playRef.current * 4), t: Math.min(1, playRef.current * 0.9) }
      stage.lit = held
      stage.pose = "point"
      stage.aim = anchors.stations[held] ?? null
    }

    // Landed in Contact: the hand has a mind of its own.
    let puzzled = false
    const email = document.querySelector('[data-hand="email"]')
    if (stage.arrive >= 1) {
      // Came straight here (from the nav): a short entrance, then point.
      if (arrivedRef.current < 0.2) entranceRef.current = CONTACT.entrance
      const buttons = [...document.querySelectorAll('[data-hand="button"]')]
      const mood = brainRef.current.step(delta, buttons, input.button, email)
      stage.pose = mood.pose
      stage.aim = mood.aim
      stage.jab = mood.tap ? 1 : 0
      puzzled = mood.puzzled
      email?.setAttribute("data-pointed", "")
    } else {
      brainRef.current.reset()
      if (stage.arrive === 0) email?.removeAttribute("data-pointed")
    }
    arrivedRef.current = stage.arrive

    // Turn towards the target with a wind-up and a little overshoot.
    let target = stage.angle
    if (stage.aim) {
      const r = stage.aim.getBoundingClientRect()
      const dx = r.left + r.width / 2 - stage.x
      const up = stage.y - (r.top + r.height / 2)
      // The index finger sits left of the middle of the palm.
      target = Math.atan2(-dx, up) - Math.asin(Math.min(0.5, (0.5 * stage.size) / Math.max(1, Math.hypot(dx, up))))
    }
    const s = swing.current
    if (!s.ready) Object.assign(s, { angle: target, ready: true })
    s.speed += (turnTo(s.angle, target) * 110 - s.speed * 2 * 0.58 * Math.sqrt(110)) * delta
    s.angle += s.speed * delta

    const toWorld = (x: number, y: number) => [x - size.width / 2, size.height / 2 - y] as const
    const [x, y] = toWorld(stage.x, stage.y)
    const jab = stage.jab * Math.max(0, Math.sin(clock.elapsedTime * 7)) ** 3 * stage.size * 0.3

    let scale = stage.scale
    let spin = stage.spin
    if (entranceRef.current > 0) {
      entranceRef.current -= delta
      const t = 1 - Math.max(0, entranceRef.current) / CONTACT.entrance
      scale *= 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
      spin += t * Math.PI * 2
    }

    const group = hand.current!
    group.position.set(x - Math.sin(s.angle) * jab, y + Math.cos(s.angle) * jab, 600)
    group.rotation.z = s.angle
    group.scale.setScalar(Math.max(0.0001, stage.size * scale))
    group.visible = scale > 0.01
    turn.current!.rotation.y = spin

    // Hide whatever is still above the portal.
    const clip = (clipRef.current ??= new Plane(new Vector3(0, -1, 0), 1e6))
    if (!clippedRef.current && tipsRef.current[0]) {
      group.traverse((child) => {
        const material = (child as Mesh).material as Material | undefined
        if (material) material.clippingPlanes = [clip]
      })
      clippedRef.current = true
    }
    clip.constant = stage.clip === null ? 1e6 : size.height / 2 - stage.clip

    const ring = portal.current!
    ring.visible = stage.portal.open > 0.01
    const [px, py] = toWorld(stage.portal.x, stage.portal.y)
    ring.position.set(px, py, 0)
    ring.scale.set(stage.size * 1.9 * stage.portal.open, stage.size * 0.5 * stage.portal.open, 1)

    glows.current.forEach((glow, i) => {
      const tip = tipsRef.current[i]
      const amount = stage.glow[i]
      glow!.visible = amount > 0.01 && Boolean(tip)
      if (!glow!.visible) return
      tip!.getWorldPosition(glow!.position)
      glow!.position.z += stage.size
      glow!.scale.setScalar(stage.size * (0.13 + stage.flare * 0.1) * amount * (1 + Math.sin(clock.elapsedTime * 5 + i) * 0.12))
    })

    const flash = burst.current!
    flash.visible = stage.flare > 0.02
    flash.position.set(x, y, 0)
    flash.scale.setScalar(stage.size * (1 + stage.flare * 2.2))

    // Question marks bob beside the hand while it cannot decide.
    const marks = marksRef.current
    if (marks) {
      marks.style.visibility = puzzled ? "visible" : "hidden"
      marks.style.transform = `translate(${stage.x + stage.size * 1.4}px, ${stage.y - stage.size * 1.4}px)`
    }

    if (stage.lit !== litRef.current) {
      litRef.current = stage.lit
      anchors.stations.forEach((el, i) => el.toggleAttribute("data-lit", i === stage.lit))
    }
    if (stage.pose !== pose) setPose(stage.pose)
  }, -1)

  return (
    <>
      <group ref={portal}>
        <mesh>
          <circleGeometry args={[1, 48]} />
          <Glow color={INK} />
        </mesh>
        <mesh>
          <ringGeometry args={[0.9, 1.06, 64]} />
          <Glow />
        </mesh>
        <mesh>
          <ringGeometry args={[0.66, 0.7, 64]} />
          <Glow opacity={0.6} />
        </mesh>
      </group>
      {/* Lines radiating behind the fist at the finale. */}
      <group ref={burst}>
        {Array.from({ length: 16 }, (_, i) => (
          <group key={i} rotation-z={(i / 16) * Math.PI * 2}>
            <mesh position-y={i % 2 ? 0.9 : 0.98}>
              <planeGeometry args={[0.045, i % 2 ? 0.16 : 0.28]} />
              <Glow />
            </mesh>
          </group>
        ))}
      </group>
      {town && <Stations town={town} stageRef={stageRef} heldRef={heldRef} iconsRef={iconsRef} />}
      {/* The hand is placed in pixels, so it sits in groups of its own. */}
      <group ref={hand}>
        <group ref={turn}>
          <Hand pose={pose} tipsRef={tipsRef} />
        </group>
      </group>
      <Trail tipsRef={tipsRef} digit={1} width={12} />
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} ref={(node) => void (glows.current[i] = node)}>
          <ringGeometry args={[0.45, 1, 24]} />
          <meshBasicMaterial color={EMBER} transparent opacity={0.9} depthWrite={false} />
        </mesh>
      ))}
      {EFFECTS.map((Effect, i) => (
        <Cluster key={i} stageRef={stageRef} index={i} at={[0, 2.85]}>
          <Effect stageRef={stageRef} />
        </Cluster>
      ))}
    </>
  )
}

const closest = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>('[data-hand="station"], [data-hand="button"]') : null

export default function StoryCanvas({ shown }: { shown: boolean }) {
  const stageRef = useRef(createStage())
  const iconsRef = useRef<(HTMLDivElement | null)[]>([])
  const tipsRef = useRef<(Object3D | null)[]>([])
  const inputRef = useRef<Input>({ station: -1, button: null, picked: { index: -1, left: 0 } })
  const brainRef = useRef(new ContactBrain())
  const marksRef = useRef<HTMLDivElement>(null)
  const copiedRef = useRef<HTMLDivElement>(null)

  // Hover, focus and clicks are read off the real page: the canvas itself never takes them.
  useEffect(() => {
    const input = inputRef.current
    const index = (el: Element) => aiTools.findIndex((tool) => tool.id === el.getAttribute("data-ai"))
    const hold = (el: HTMLElement | null) => {
      input.station = el?.dataset.hand === "station" ? index(el) : -1
      input.button = el?.dataset.hand === "button" ? el : null
    }
    const over = (e: PointerEvent) => closest(e.target) && hold(closest(e.target))
    const out = (e: PointerEvent) => {
      const el = closest(e.target)
      if (el && closest(e.relatedTarget) !== el) hold(null)
    }
    const focus = (e: FocusEvent) => {
      const el = closest(e.target)
      if (el?.matches(":focus-visible")) hold(el)
    }
    const blur = (e: FocusEvent) => closest(e.target) && hold(null)
    const click = (e: MouseEvent) => {
      const el = closest(e.target)
      if (!el) return
      if (el.dataset.hand === "station") input.picked = { index: index(el), left: 2.5 }
      else if (el.dataset.react !== "copy") brainRef.current.react("thumbsUp")
    }
    // Contact says when the address really reached the clipboard.
    const copied = () => {
      brainRef.current.react("pinch")
      const token = copiedRef.current
      const email = document.querySelector('[data-hand="email"]')?.getBoundingClientRect()
      const stage = stageRef.current
      if (!token || !email || stage.arrive < 1) return
      animate(token, {
        x: [email.left + email.width / 2, stage.x - stage.size * 1.3],
        y: [email.top + email.height / 2, stage.y - stage.size * 0.4],
        scale: [0.3, 1],
        opacity: [{ to: 1, duration: 120 }, { to: 1, duration: 1250 }, { to: 0, duration: 250 }],
        duration: 650,
        ease: "outBack",
      })
    }
    document.addEventListener("pointerover", over)
    document.addEventListener("pointerout", out)
    document.addEventListener("focusin", focus)
    document.addEventListener("focusout", blur)
    document.addEventListener("click", click)
    addEventListener("contact:copied", copied)
    return () => {
      document.removeEventListener("pointerover", over)
      document.removeEventListener("pointerout", out)
      document.removeEventListener("focusin", focus)
      document.removeEventListener("focusout", blur)
      document.removeEventListener("click", click)
      removeEventListener("contact:copied", copied)
    }
  }, [])

  return (
    <div aria-hidden="true" className={`pointer-events-none fixed inset-0 z-30 overflow-hidden text-sand ${shown ? "" : "invisible"}`}>
      <Canvas
        orthographic
        flat
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 2000], near: 1, far: 5000, zoom: 1 }}
        frameloop={shown ? "always" : "demand"}
        style={{ pointerEvents: "none" }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true
        }}
      >
        <Lights />
        <Story stageRef={stageRef} iconsRef={iconsRef} tipsRef={tipsRef} inputRef={inputRef} brainRef={brainRef} marksRef={marksRef} />
      </Canvas>
      {aiTools.map(({ id }, i) => (
        <div key={id} ref={(node) => void (iconsRef.current[i] = node)} className="invisible absolute top-0 left-0">
          <AiIcon id={id} size={48} />
        </div>
      ))}
      <div ref={marksRef} className="invisible absolute top-0 left-0 flex gap-1 text-3xl font-bold text-ember">
        <span className="-rotate-12">?</span>
        <span className="-translate-y-4">?</span>
      </div>
      <div ref={copiedRef} className="absolute top-0 left-0 opacity-0">
        <span className="pixel-corners block -translate-x-1/2 -translate-y-1/2 bg-ember px-3 py-1.5 text-sm font-bold text-ink [--px:3px]">
          Copied
        </span>
      </div>
    </div>
  )
}
