import type { CollectionEntry } from 'astro:content';

/**
 * Tecnologías transversales que no siempre figuran en el frontmatter de cada proyecto
 * pero forman parte del flujo habitual de desarrollo.
 */
const BASE_TECHNOLOGIES = {
  frontend: [] as string[],
  backend: ['SQL'],
  herramientas: ['Git / GitHub'],
};

/**
 * Devuelve un listado único de tecnologías ordenado por frecuencia de aparición
 * en los proyectos del portafolio (desempatando alfabéticamente).
 */
export function getTopTechnologies(proyectos: CollectionEntry<'proyectos'>[]): string[] {
  const counts = new Map<string, number>();

  for (const p of proyectos) {
    const { frontend = [], backend = [], herramientas = [] } = p.data.tecnologias;
    for (const tech of [...frontend, ...backend, ...herramientas]) {
      counts.set(tech, (counts.get(tech) ?? 0) + 1);
    }
  }

  for (const tech of [...BASE_TECHNOLOGIES.frontend, ...BASE_TECHNOLOGIES.backend, ...BASE_TECHNOLOGIES.herramientas]) {
    if (!counts.has(tech)) {
      counts.set(tech, 1);
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
    .map(([tech]) => tech);
}

/**
 * Agrupa las tecnologías por categoría (frontend, backend, herramientas),
 * ordenadas por frecuencia de uso dentro de cada categoría.
 */
export function getTechnologiesByCategory(proyectos: CollectionEntry<'proyectos'>[]) {
  const sortCategory = (
    extractor: (p: CollectionEntry<'proyectos'>) => string[],
    extras: string[]
  ): string[] => {
    const counts = new Map<string, number>();
    for (const p of proyectos) {
      for (const tech of extractor(p)) {
        counts.set(tech, (counts.get(tech) ?? 0) + 1);
      }
    }
    for (const tech of extras) {
      if (!counts.has(tech)) {
        counts.set(tech, 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
      .map(([tech]) => tech);
  };

  return {
    frontend: sortCategory((p) => p.data.tecnologias.frontend, BASE_TECHNOLOGIES.frontend),
    backend: sortCategory((p) => p.data.tecnologias.backend, BASE_TECHNOLOGIES.backend),
    herramientas: sortCategory((p) => p.data.tecnologias.herramientas, BASE_TECHNOLOGIES.herramientas),
  };
}
