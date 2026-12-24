const { checkTaskTransition } = require('../src/utils/taskTransitions')
const { ROLES, TASK_STATUSES } = require('../src/utils/constants')

const rahul = { id: 'dev-rahul', role: ROLES.DEVELOPER }
const otherDev = { id: 'dev-other', role: ROLES.DEVELOPER }
const priya = { id: 'tester-priya', role: ROLES.TESTER }
const otherTester = { id: 'tester-other', role: ROLES.TESTER }
const manager = { id: 'mgr-1', role: ROLES.MANAGER }

function checkMove(currentStatus, nextStatus, actor, reason) {
  return checkTaskTransition({
    currentStatus,
    nextStatus,
    assignedDeveloperId: rahul.id,
    assignedTesterId: priya.id,
    actorId: actor.id,
    actorRole: actor.role,
    reason,
  })
}

describe('checkTaskTransition', () => {
  test('allows the four valid moves for assigned users', () => {
    expect(checkMove(TASK_STATUSES.TODO, TASK_STATUSES.IN_PROGRESS, rahul)).toEqual({
      allowed: true,
      reason: '',
    })
    expect(checkMove(TASK_STATUSES.IN_PROGRESS, TASK_STATUSES.TESTING, rahul)).toEqual({
      allowed: true,
      reason: '',
    })
    expect(checkMove(TASK_STATUSES.TESTING, TASK_STATUSES.DONE, priya)).toEqual({
      allowed: true,
      reason: '',
    })
    expect(
      checkMove(TASK_STATUSES.TESTING, TASK_STATUSES.IN_PROGRESS, priya, '  Bug found  '),
    ).toEqual({
      allowed: true,
      reason: 'Bug found',
    })
  })

  test('rejects sending back without a reason', () => {
    expect(
      checkMove(TASK_STATUSES.TESTING, TASK_STATUSES.IN_PROGRESS, priya, '   '),
    ).toMatchObject({ allowed: false, statusCode: 400 })
    expect(
      checkMove(TASK_STATUSES.TESTING, TASK_STATUSES.IN_PROGRESS, priya),
    ).toMatchObject({ allowed: false, statusCode: 400 })
  })

  test('rejects wrong user and manager with 403', () => {
    expect(
      checkMove(TASK_STATUSES.TODO, TASK_STATUSES.IN_PROGRESS, otherDev),
    ).toMatchObject({ allowed: false, statusCode: 403 })
    expect(
      checkMove(TASK_STATUSES.TESTING, TASK_STATUSES.DONE, otherTester),
    ).toMatchObject({ allowed: false, statusCode: 403 })
    expect(
      checkMove(TASK_STATUSES.TESTING, TASK_STATUSES.DONE, manager),
    ).toMatchObject({ allowed: false, statusCode: 403 })
  })

  test('rejects skipped, backward, same-status, and post-Done moves with 400', () => {
    expect(
      checkMove(TASK_STATUSES.TODO, TASK_STATUSES.TESTING, rahul),
    ).toMatchObject({ allowed: false, statusCode: 400 })
    expect(
      checkMove(TASK_STATUSES.IN_PROGRESS, TASK_STATUSES.DONE, priya),
    ).toMatchObject({ allowed: false, statusCode: 400 })
    expect(
      checkMove(TASK_STATUSES.IN_PROGRESS, TASK_STATUSES.TODO, rahul),
    ).toMatchObject({ allowed: false, statusCode: 400 })
    expect(
      checkMove(TASK_STATUSES.TODO, TASK_STATUSES.TODO, rahul),
    ).toMatchObject({ allowed: false, statusCode: 400 })
    expect(
      checkMove(TASK_STATUSES.DONE, TASK_STATUSES.IN_PROGRESS, priya, 'Reopen'),
    ).toMatchObject({ allowed: false, statusCode: 400 })
  })
})
