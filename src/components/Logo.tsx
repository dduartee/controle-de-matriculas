import { curso } from '../atual.ts';

export function Logo() {
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden dangerouslySetInnerHTML={{ __html: curso.logo }} />
  );
}
