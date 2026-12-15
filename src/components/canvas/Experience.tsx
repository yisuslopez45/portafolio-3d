import { EffectComposer, Outline, Selection, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { BluePrintModel } from './BluePrintModel'
import { BookModel } from './BookModel'
import { BulletinModel } from './BulletinModel'
import { CameraRig } from './CameraRig'
import { ComputerModel } from './ComputerModel'
import { BACK_Z, DESK_MAT_HEIGHT, DESKTOP_TOP_Y, FRONT_Z } from './deskLayout'
import { DeskPhysics } from './DeskPhysics'
import { DesktopModelv2 } from './DesktopModelv2'
import { DeskMatModel } from './DeskMatModel'
import { Interactive } from './Interactive'
import { LamparaModel } from './LamparaModel'
import { LaptopModel } from './LaptopModel'
import { PeripheralModel } from './PeripheralModel'
import { RepisaModel } from './RepisaModel'
import { RoomModel } from './RoomModel'
import { ServerModel } from './ServerModel'
import { ShelfModel } from './ShelfModel'
import { SolderModel } from './SolderModel'
import { VasoModel } from './VasoModel'
import { SteamEffect } from './SteamEffect'
import { VhsModel } from './VhsModel'
import { WindowBackground } from './WindowBackground'
import { Cactus1Model } from './Cactus1Model'
import { Cactus2Model } from './Cactus2Model'
import { Books1Model } from './Books1Model'
import { Books2Model } from './Books2Model'

export function Experience() {
  return (
    <Selection>
      <color attach="background" args={['#14141c']} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[1.5, 3, 2]} intensity={2} />
      <CameraRig />
      <RoomModel />
      <WindowBackground />
      {/* <DesktopModel /> */}
      <DesktopModelv2 />
      {/* Todo lo de la cubierta del escritorio: las posiciones son relativas a ella (y=0 es la cubierta). */}
      <group position={[0, DESKTOP_TOP_Y, 0]}>
        {/* Fila trasera (pegada a la pared), de izquierda a derecha. La PC retro va al centro, frente a la cámara (x=0). */}
        <Interactive section="solder" position={[-1.1, 0, BACK_Z]}>
          <SolderModel />
        </Interactive>
        {/* Repisita con el VHS encima, a la izquierda de la PC. */}
        <ShelfModel position={[-0.6, 0, BACK_Z]} />
        <Interactive section="lofi" position={[-0.6, 0.1, BACK_Z]}>
          <VhsModel />
        </Interactive>
        {/* rotation 0 anula el giro de 45° que trae el modelo, para que la pantalla mire de frente (ocupa x de -0.23 a 0.23). */}
        <ComputerModel position={[0, 0, BACK_Z]} rotation={[0, 0, 0]} />
        {/* La pantalla de la lámpara mira hacia +z; girada hacia la izquierda para alumbrar el teclado. */}
        <Interactive section="lamp" position={[0.42, 0, BACK_Z]} rotation={[0, -0.7, 0]}>
          <LamparaModel />
        </Interactive>
        {/* Repisa acortada en X (el grupo escala encima del scale interno del modelo). */}
        <group position={[-1, 0.2, BACK_Z]} scale={[0.7, 1, 1]}>
          <RepisaModel  position={[0, 0.6, 0]} />
        </group>
        {/* Sobre la tabla de la repisa: 0.2 (grupo) + 0.6 (modelo) + 0.18 (altura de la tabla en el GLB) = 0.98.
            Fuera del grupo escalado para no aplastar los libros; escala 0.75 para caber en los ~19 cm de fondo. */}
        <Books2Model position={[-1, 0.98, BACK_Z]} scale={0.75} />

        {/* Fila delantera, de izquierda a derecha */}
        <Interactive section="about" position={[-0.90, 0, FRONT_Z]}>
          <VasoModel />
        </Interactive>
        {/* Vapor saliendo del café (la boca del vaso está a 0.177). Fuera del <Interactive> para que el borde del hover no lo marque. */}
        <SteamEffect position={[-0.9, 0.17, FRONT_Z]} />
        {/* Destornillador, multímetro y chips con físicas: al hacer click el destornillador gira sobre sí mismo y barre los chips. */}
        <DeskPhysics />
        {/* Alfombrilla bajo los periféricos (0.9 x 0.38, 4 mm de grosor). */}
        <DeskMatModel position={[0, 0, FRONT_Z]} />
        {/* Joystick + teclado + ratón (~0.51 m de ancho), centrados bajo la PC; elevados sobre la alfombrilla. */}
        <Interactive section="projects" position={[0, DESK_MAT_HEIGHT, FRONT_Z]}>
          <PeripheralModel />
        </Interactive>
        {/* Laptop a la derecha, junto a la lámpara. */}
        <LaptopModel position={[0.8, 0, 0]} />
        {/* Cactus en la esquina delantera derecha (la cubierta llega hasta x≈1.5). */}
        <Cactus2Model position={[1, 0.02, 0.28]} scale={1.5} />

      </group>

      {/* Nicho de la pared izquierda: x de -1.9 (fondo) a -1.6 (boca), z de -0.4 a 0.4, base del estante en y=1.31. */}
      <group position={[-1.75, 1.31, 0]}>

        <Interactive section="downloads" position={[0, 0, 0.15]} >
          <ServerModel  rotation={[0, Math.PI / 2, 0]} />
        </Interactive>
        <BookModel position={[0, 0, -0.15]} scale={0.85} />
      </group>


      {/* Hueco inferior del mismo nicho: base en y=0.9, 0.8 de largo (z de -0.4 a 0.4).
          Girado 90° para mirar a la habitación; en este grupo x va de izquierda (-) a derecha (+) vista desde la sala. */}
      <group position={[-1.75, 0.9, 0]} rotation={[0, Math.PI / 2, 0]}>
        <Books1Model position={[-0.21, 0, 0]} scale={1} />
        <Cactus1Model position={[0.2, 0, 0]} scale={1.5} />
      </group>


      {/* Pared frontal (z=-0.5), entre el borde derecho de la ventana (x=0.95) y la pared derecha (x≈1.57). */}
      <BluePrintModel position={[1.26, 1.39, -0.5]} scale={0.65} />

      <Interactive section="experience" position={[1.6, 1.4, 0.001]} rotation={[0, (3 * Math.PI) / 2, 0]} scale={0.7}>
        <BulletinModel />
      </Interactive>

      {/* Borde azul claro del objeto bajo el mouse (los <Interactive> hover se marcan con <Select>). */}
      <EffectComposer autoClear={false}>
        <Outline
          visibleEdgeColor={0x7dd3fc}
          hiddenEdgeColor={0x7dd3fc}
          edgeStrength={3}
          width={600}
          blur
        />
        {/* El composer desactiva el tone mapping del Canvas; se repone para que los colores no cambien. */}
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Selection>
  )
}
