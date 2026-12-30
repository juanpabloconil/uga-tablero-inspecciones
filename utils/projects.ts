import { ProjectConfig, User } from '../types';

/**
 * Proyectos que puede ver un usuario: los administradores ven todos y el resto,
 * solo donde es miembro. firestore.rules aplica el mismo criterio en la base.
 */
export const getVisibleProjects = (user: User, projects: ProjectConfig[]): ProjectConfig[] =>
  user.role === 'OWNER' ? projects : projects.filter(p => p.members?.includes(user.id));
