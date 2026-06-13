// Live queue shown in the left pane of the Validation Workspace.
// Edit freely — `status` drives the chip color (review | pending | blocked | processing | validated).
export const liveQueue = [
  {
    id: 'CMR-DZ-9823',
    status: 'review',
    carrier: 'Transports El Djazaïr',
    time: '14:23',
    place: 'Alger (DZ)',
    active: true,
  },
  {
    id: 'CMR-FR-4412',
    status: 'pending',
    carrier: 'Soditrans France',
    time: '14:15',
    place: 'Villepinte (FR)',
  },
  {
    id: 'CMR-ES-1092',
    status: 'blocked',
    carrier: 'Logistics Express',
    time: '13:50',
    place: 'Madrid (ES)',
  },
  {
    id: 'CMR-IT-5561',
    status: 'pending',
    carrier: 'Milano Freight',
    time: '13:30',
    place: 'Milan (IT)',
  },
]
