// #region example
import { SURFACE_CAPS, Table, UI_CAPS } from 'songstress/ui'
import { CALLS, PACKAGE, STORE } from './numbers'

// Every limit, by group: two of them read from the SDK's own constants.
export const GROUPS = {
  calls: { title: 'Calls', limits: CALLS },
  tree: { title: 'Trees', limits: UI_CAPS },
  state: { title: 'State', limits: SURFACE_CAPS },
  store: { title: 'Store', limits: STORE },
  package: { title: 'Package', limits: PACKAGE },
}
export type Group = keyof typeof GROUPS

export const Limits = ({ group }: { group: Group }) => (
  <Table
    columns={[
      { id: 'limit', title: 'Limit' },
      { id: 'most', title: 'At most' },
    ]}
    rows={Object.entries(GROUPS[group].limits).map(([limit, most]) => ({
      id: limit,
      cells: [limit, String(most)],
    }))}
  />
)
// #endregion
