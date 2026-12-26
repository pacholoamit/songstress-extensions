import { songstress } from 'songstress/server'

// Any member may run this one: nothing in the manifest says otherwise.
songstress.commands.register('admins-any', () => (
  { value: 'It ran for you, as for any member' }))

// The manifest says "admin": true, so nobody else's press gets here: there
// is nothing left to check.
songstress.commands.register('admins-only', () => {
  const said = 'It ran: you are an admin of this server'
  // Code gets the value. A press of its button in Manage, under
  // Playground's settings, shows the toast.
  return { value: said, action: { type: 'toast', message: said } }
})
