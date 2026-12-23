const ROLES = {
  MANAGER: 'manager',
  DEVELOPER: 'developer',
  TESTER: 'tester',
}

const ALL_ROLES = Object.values(ROLES)
const REGISTERABLE_ROLES = [ROLES.DEVELOPER, ROLES.TESTER]

module.exports = { ROLES, ALL_ROLES, REGISTERABLE_ROLES }
