/** App personal: solo se puede crear la primera cuenta. */
export function signupAllowed(existingUsers: number): boolean {
  return existingUsers === 0;
}
