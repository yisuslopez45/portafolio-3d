const EXPERIENCE = [
  {
    role: 'Desarrollador Frontend / Backend',
    company: 'IPS Domiciliaria S.A.S',
    period: 'Ene 2023 — Actualidad',
    description:
      'Apps web con Vue.js a partir de diseños de Figma, APIs con Laravel y despliegue de apps móviles en Play Store y App Store con funciones nativas y formularios offline.',
  },
  {
    role: 'Desarrollador Full Stack',
    company: 'Hewtec S.A.S',
    period: 'Feb 2022 — Ene 2023',
    description: 'Interfaces en React con gráficas interactivas para la toma de decisiones y APIs con Express (Node.js).',
  },
]

export function ExperienceSection() {
  return (
    <ul className="cards">
      {EXPERIENCE.map((job) => (
        <li key={job.role + job.period}>
          <strong>{job.role}</strong> · {job.company}
          <small>{job.period}</small>
          <p>{job.description}</p>
        </li>
      ))}
    </ul>
  )
}
