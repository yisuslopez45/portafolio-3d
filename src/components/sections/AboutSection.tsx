const ABOUT = {
  name: 'Jesus David Betancourth Lopez',
  role: 'Desarrollador Frontend · Cali, Colombia',
  bio: 'Desarrollador con 3 años de experiencia, especializado en Vue.js , con conocimientos de backend (Node.js, Express, PHP/Laravel y MySQL). Lideré una app multiplataforma con CapacitorJS publicada en Play Store y App Store, usada por más de 500 usuarios activos.',
  education: 'Ingeniería de Sistemas en la Universidad del Valle (en curso) · Tecnólogo en Sistemas de Información (graduado).',
  skills: ['Vue.js', 'React', 'TypeScript', 'Three.js', 'Node.js', 'Laravel', 'MySQL', 'Docker', 'Git'],
  linkedin: 'https://www.linkedin.com/in/devdavidlopez45',
}

export function AboutSection() {
  return (
    <>
      <h3>{ABOUT.name}</h3>
      <p>
        <small>{ABOUT.role}</small>
      </p>
      <p>{ABOUT.bio}</p>
      <p>{ABOUT.education}</p>
      <ul className="chips">
        {ABOUT.skills.map((skill) => (
          <li key={skill}>{skill}</li>
        ))}
      </ul>
      <p>
        <a href={ABOUT.linkedin} target="_blank" rel="noreferrer">
          LinkedIn
        </a>
      </p>
    </>
  )
}
