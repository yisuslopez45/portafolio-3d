import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier'
import type { RapierRigidBody } from '@react-three/rapier'
import { Select } from '@react-three/postprocessing'
import { MathUtils, Quaternion, Vector3 } from 'three'
import { useFocusStore } from '@/hooks/useFocusStore'
import { BACK_Z, DESK_HALF_DEPTH, DESK_MAT_HEIGHT, DESKTOP_TOP_Y, FRONT_Z } from './deskLayout'
import { Chips1Model } from './Chips1Model'
import { EstornilladorModel } from './EstornilladorModel'
import { MultimeterModel } from './MultimeterModel'

// Chips NE555 sueltos alrededor del destornillador, a ambos lados y dentro de su radio de giro (~14 cm
// desde su centro, en x≈-0.59, z≈0.275), para que al girar los barra: [x, z, giro en Y].
const CHIPS: [number, number, number][] = [
  [-0.53, 0.3, 0.3],
  [-0.515, 0.235, -0.8],
  [-0.56, 0.36, 1.2],
  [-0.653, 0.209, 0.1],
  [-0.51, 0.19, -0.4],
]

// Giro del click: el destornillador gira sobre sí mismo a LAUNCH_SPIN rad/s y va frenando hasta pararse en
// SPIN_SECONDS (unas 3 vueltas). Se mantiene a mano en cada frame: con solo un impulso el roce lo frena en seco.
const LAUNCH_SPIN = 18
const SPIN_SECONDS = 1.5

// Reinicio: cuánto tienen que estar quietas las piezas, tiempo máximo antes de volver aunque sigan moviéndose,
// duración de la vuelta y por debajo de qué altura (del mundo) se considera que algo se cayó de la mesa.
const STILL_SECONDS = 2
const MAX_ACTIVE_SECONDS = 8
const RETURN_SECONDS = 0.8
const FALLEN_Y = DESKTOP_TOP_Y - 0.3
const STILL_SPEED = 0.02

// Tipos de cuerpo de Rapier (RigidBodyType): 0 = dinámico, 2 = cinemático por posición.
const DYNAMIC = 0
const KINEMATIC_POSITION = 2

type Pose = { position: Vector3; rotation: Quaternion }
type Phase = 'idle' | 'active' | 'returning'

const ZERO = { x: 0, y: 0, z: 0 }

// Destornillador, multímetro y chips con físicas. Va dentro del grupo de la cubierta (y=0 es su superficie).
// Al hacer click el destornillador gira sobre sí mismo y barre los chips; cuando todo se queda quieto, vuelve a su sitio.
export function DeskPhysics() {
  // 0 = destornillador, 1 = multímetro, 2.. = chips.
  const bodies = useRef<(RapierRigidBody | null)[]>([])
  // Pose inicial de cada cuerpo (en el mundo); se toma en el primer click, con todo ya asentado en la mesa.
  const home = useRef<Pose[] | null>(null)
  const phase = useRef<Phase>('idle')
  const elapsed = useRef(0)
  const stillFor = useRef(0)
  // Pose de cada cuerpo al empezar la vuelta, para interpolar desde ahí.
  const returnFrom = useRef<Pose[]>([])
  // Sentido del giro del último click (1 o -1).
  const spinDirection = useRef(1)
  const [hovered, setHovered] = useState(false)
  const locked = useFocusStore((s) => s.active !== null)

  useEffect(() => {
    if (!hovered || locked) return
    document.body.style.cursor = 'pointer'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered, locked])

  const readPose = (body: RapierRigidBody): Pose => {
    const t = body.translation()
    const r = body.rotation()
    return { position: new Vector3(t.x, t.y, t.z), rotation: new Quaternion(r.x, r.y, r.z, r.w) }
  }

  const launch = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    const screwdriver = bodies.current[0]
    if (!screwdriver || useFocusStore.getState().active || phase.current === 'returning') return
    if (phase.current === 'idle' && !home.current) {
      home.current = bodies.current.map((b) => (b ? readPose(b) : { position: new Vector3(), rotation: new Quaternion() }))
    }

    spinDirection.current = Math.random() < 0.5 ? -1 : 1

    phase.current = 'active'
    elapsed.current = 0
    stillFor.current = 0
  }

  useFrame((_, delta) => {
    if (phase.current === 'idle' || !home.current) return
    const list = bodies.current
    elapsed.current += delta

    if (phase.current === 'active') {
      const screwdriver = list[0]
      if (screwdriver && elapsed.current < SPIN_SECONDS) {
        // Gira en su sitio: sin desplazarse en horizontal (los golpes con los chips no lo mueven).
        const spin = spinDirection.current * LAUNCH_SPIN * (1 - elapsed.current / SPIN_SECONDS)
        screwdriver.setAngvel({ x: 0, y: spin, z: 0 }, true)
        screwdriver.setLinvel({ x: 0, y: screwdriver.linvel().y, z: 0 }, true)
        stillFor.current = 0
        return
      }
      const fallen = list.some((b) => b && b.translation().y < FALLEN_Y)
      const still = list.every((b) => {
        if (!b || b.isSleeping()) return true
        const v = b.linvel()
        const w = b.angvel()
        return Math.hypot(v.x, v.y, v.z) < STILL_SPEED && Math.hypot(w.x, w.y, w.z) < STILL_SPEED * 10
      })
      stillFor.current = still ? stillFor.current + delta : 0
      if (fallen || stillFor.current > STILL_SECONDS || elapsed.current > MAX_ACTIVE_SECONDS) {
        phase.current = 'returning'
        elapsed.current = 0
        returnFrom.current = list.map((b) => (b ? readPose(b) : home.current![0]))
        list.forEach((b) => b?.setBodyType(KINEMATIC_POSITION, true))
      }
      return
    }

    // Vuelta suave a la pose inicial como cuerpos cinemáticos; al terminar vuelven a ser dinámicos y quietos.
    const k = MathUtils.smoothstep(Math.min(elapsed.current / RETURN_SECONDS, 1), 0, 1)
    const p = new Vector3()
    const q = new Quaternion()
    list.forEach((b, i) => {
      if (!b) return
      const from = returnFrom.current[i]
      const to = home.current![i]
      b.setNextKinematicTranslation(p.lerpVectors(from.position, to.position, k))
      b.setNextKinematicRotation(q.slerpQuaternions(from.rotation, to.rotation, k))
    })
    if (k >= 1) {
      list.forEach((b) => {
        if (!b) return
        b.setBodyType(DYNAMIC, true)
        b.setLinvel(ZERO, false)
        b.setAngvel(ZERO, false)
        b.sleep()
      })
      phase.current = 'idle'
    }
  })

  return (
    <Physics gravity={[0, -9.81, 0]}>
      {/* Colliders fijos e invisibles: cubierta, alfombrilla, repisita del VHS, pared trasera y suelo de la habitación. */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[1.5, 0.05, DESK_HALF_DEPTH]} position={[0, -0.05, 0]} />
        <CuboidCollider args={[0.45, DESK_MAT_HEIGHT / 2, 0.19]} position={[0, DESK_MAT_HEIGHT / 2, FRONT_Z]} />
        <CuboidCollider args={[0.166, 0.0615, 0.123]} position={[-0.6, 0.0615, BACK_Z]} />
        <CuboidCollider args={[1.5, 0.5, 0.05]} position={[0, 0.5, -DESK_HALF_DEPTH - 0.05]} />
        <CuboidCollider args={[3, 0.05, 3]} position={[0, -DESKTOP_TOP_Y - 0.05, 0]} />
      </RigidBody>

      {/* Destornillador: el collider es el casco convexo del modelo (con su escala). */}
      <RigidBody
        ref={(b) => {
          bodies.current[0] = b
        }}
        colliders="hull"
        ccd
        position={[-0.57, 0, 0.27]}
        rotation={[0, 1.2, 0]}
        // Solo gira en Y: tumbado sobre la mesa, sin ladearse (si se inclina, la punta roza y lo frena).
        enabledRotations={[false, true, false]}
        friction={0.15}
        linearDamping={0.6}
        angularDamping={0.3}
      >
        <group
          onClick={launch}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => setHovered(false)}
        >
          <Select enabled={hovered && !locked}>
            <EstornilladorModel scale={1.3} />
          </Select>
        </group>
      </RigidBody>

      {/* Multímetro: más pesado que los chips, se desplaza poco si lo golpean. */}
      <RigidBody
        ref={(b) => {
          bodies.current[1] = b
        }}
        colliders={false}
        position={[-1, 0, 0.3]}
        rotation={[0, 0.5, 0]}
      >
        <CuboidCollider args={[0.043, 0.017, 0.09]} position={[0, 0.017, 0]} density={3000} />
        <MultimeterModel scale={1.1} />
      </RigidBody>

      {/* Chips: caja explícita (con colliders automáticos se duplicaría por la malla del contorno). */}
      {CHIPS.map(([x, z, rotY], i) => (
        <RigidBody
          key={`${x},${z}`}
          ref={(b) => {
            bodies.current[i + 2] = b
          }}
          colliders={false}
          ccd
          position={[x, 0, z]}
          rotation={[0, rotY, 0]}
          linearDamping={0.3}
          angularDamping={0.5}
        >
          <CuboidCollider args={[0.012, 0.0075, 0.015]} position={[0, 0.0075, 0]} friction={0.3} />
          <Chips1Model scale={3} />
        </RigidBody>
      ))}
    </Physics>
  )
}
