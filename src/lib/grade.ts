/** Color e intensidad de una pendiente (para HUD, rutas y perfiles). */
export function gradeColor(grade: number): string {
  if (grade >= 10) return '#ef4444';
  if (grade >= 6) return '#f97316';
  if (grade >= 3) return '#eab308';
  if (grade > 0.6) return '#a3e635';
  if (grade >= -1) return '#22d3ee';
  return '#38bdf8';
}

export function gradeLabel(grade: number): string {
  if (grade >= 10) return 'Muro';
  if (grade >= 6) return 'Puerto';
  if (grade >= 3) return 'Subida';
  if (grade > 0.6) return 'Repecho';
  if (grade >= -1) return 'Llano';
  return 'Descenso';
}

export function formatGrade(grade: number): string {
  return `${grade > 0 ? '+' : ''}${grade.toFixed(1)}%`;
}
